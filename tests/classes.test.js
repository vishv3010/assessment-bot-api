const { api, createWorld } = require('./helpers');

let world;
beforeAll(async () => { world = await createWorld(); });

test('create and list classes', async () => {
  expect((await api('post', '/api/classes', world.teacherToken).send({ name: '7B', grade: 7 })).status).toBe(201);
  expect((await api('post', '/api/classes', world.teacherToken).send({ name: '7B', grade: 20 })).status).toBe(400);
  const list = await api('get', '/api/classes', world.teacherToken);
  expect(list.body.data).toHaveLength(2);
  expect(list.body.data.find((c) => c.name === '6A')._count.students).toBe(3);
});

test('add students: own class only, valid and unique phone numbers', async () => {
  const add = (token, phone) =>
    api('post', `/api/classes/${world.klass.id}/students`, token).send({ students: [{ name: 'Student Nine', phone }] });
  expect((await add(world.otherToken, '+910000000009')).status).toBe(404);
  expect((await add(world.teacherToken, '98765')).status).toBe(400);
  expect((await add(world.teacherToken, '+910000000009')).status).toBe(201);
  expect((await add(world.teacherToken, '+910000000009')).status).toBe(409);
});

test('assignments follow every rule', async () => {
  const klass = (await api('post', '/api/classes', world.teacherToken).send({ name: '8C', grade: 8 })).body.data;
  const good = { quizId: world.quiz.id, classId: klass.id, dueDate: new Date(Date.now() + 86400000).toISOString() };
  const assign = (data, token = world.teacherToken) => api('post', '/api/assignments', token).send(data);

  expect((await assign({ ...good, dueDate: '2020-01-01T00:00:00Z' })).status).toBe(400);
  expect((await assign({ ...good, quizId: world.draft.id })).status).toBe(400);
  expect((await assign({ ...good, classId: 999 })).status).toBe(404);
  expect((await assign(good, world.otherToken)).status).toBe(404);
  expect((await assign(good)).status).toBe(201);
  expect((await assign(good)).status).toBe(409);
});
