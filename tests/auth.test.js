const jwt = require('jsonwebtoken');
const { api, createWorld, PASSWORD } = require('./helpers');

let world;
beforeAll(async () => { world = await createWorld(); });

const newTeacher = { name: 'New Teacher', email: 'new@example.com', password: 'Teach@2026' };

describe('login', () => {
  test('the right password returns a token that works, and never the hash', async () => {
    const res = await api('post', '/api/auth/login').send({ email: 'teacher@example.com', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');

    const me = await api('get', '/api/auth/me', res.body.data.token);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe('teacher@example.com');
  });

  test('a wrong password and an unknown email give the same 401', async () => {
    const wrong = await api('post', '/api/auth/login').send({ email: 'teacher@example.com', password: 'nope' });
    const unknown = await api('post', '/api/auth/login').send({ email: 'ghost@example.com', password: 'nope' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  test('the 6th try within 15 minutes is blocked with 429', async () => {
    const statuses = [];
    for (let i = 0; i < 3; i += 1) { // 3 tries were already used above
      const res = await api('post', '/api/auth/login').send({ email: 'teacher@example.com', password: 'nope' });
      statuses.push(res.status);
    }
    expect(statuses).toEqual([401, 401, 429]);
  });
});

describe('tokens', () => {
  test('no token, a fake token and an expired token all get 401', async () => {
    const expired = jwt.sign({ userId: 1, role: 'TEACHER' }, process.env.JWT_SECRET, { expiresIn: -10 });
    const forged = jwt.sign({ userId: 1, role: 'ADMIN' }, 'not-the-real-secret');
    expect((await api('get', '/api/auth/me')).status).toBe(401);
    expect((await api('get', '/api/auth/me', forged)).status).toBe(401);
    expect((await api('get', '/api/auth/me', expired)).status).toBe(401);
  });
});

describe('register', () => {
  test('only an admin can create a teacher', async () => {
    expect((await api('post', '/api/auth/register').send(newTeacher)).status).toBe(401);
    expect((await api('post', '/api/auth/register', world.teacherToken).send(newTeacher)).status).toBe(403);

    const res = await api('post', '/api/auth/register', world.adminToken).send({ ...newTeacher, role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('TEACHER'); // the caller cannot choose the role
  });

  test('duplicate email is 409, unknown school is 404, bad input is 400', async () => {
    const register = (data) => api('post', '/api/auth/register', world.adminToken).send(data);
    expect((await register(newTeacher)).status).toBe(409);
    expect((await register({ ...newTeacher, email: 'x@example.com', schoolId: 999 })).status).toBe(404);
    expect((await register({ name: 'X', email: 'bad', password: '123' })).status).toBe(400);
  });
});

describe('schools', () => {
  test('an admin can create and list schools, a teacher cannot', async () => {
    const school = { name: 'Green Valley', district: 'North' };
    expect((await api('post', '/api/schools', world.teacherToken).send(school)).status).toBe(403);
    expect((await api('post', '/api/schools', world.adminToken).send({})).status).toBe(400);
    expect((await api('post', '/api/schools', world.adminToken).send(school)).status).toBe(201);
    expect((await api('get', '/api/schools', world.adminToken)).body.data).toHaveLength(2);
  });
});
