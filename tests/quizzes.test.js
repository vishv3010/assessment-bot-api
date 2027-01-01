const { api, createWorld } = require('./helpers');

let world;
beforeEach(async () => { world = await createWorld(); });

const question = { text: 'What do plants need?', options: ['Sun', 'Sand', 'Salt', 'Ice'], correctIndex: 0, topic: 'Plants' };

test('a teacher sees only their own quizzes', async () => {
  expect((await api('get', '/api/quizzes')).status).toBe(401);
  expect((await api('get', '/api/quizzes', world.adminToken)).status).toBe(403);
  expect((await api('get', '/api/quizzes', world.teacherToken)).body.data).toHaveLength(2);
  expect((await api('get', '/api/quizzes', world.otherToken)).body.data).toHaveLength(0);
});

test('another teacher gets 404 for view, edit, delete and add question', async () => {
  const url = `/api/quizzes/${world.draft.id}`;
  expect((await api('get', url, world.otherToken)).status).toBe(404);
  expect((await api('patch', url, world.otherToken).send({ title: 'Stolen' })).status).toBe(404);
  expect((await api('delete', url, world.otherToken)).status).toBe(404);
  expect((await api('post', `${url}/questions`, world.otherToken).send(question)).status).toBe(404);
});

test('view one quiz, with 400 for a bad id and 404 for a missing one', async () => {
  const res = await api('get', `/api/quizzes/${world.quiz.id}`, world.teacherToken);
  expect(res.status).toBe(200);
  expect(res.body.data.questions).toHaveLength(2);
  expect((await api('get', '/api/quizzes/abc', world.teacherToken)).status).toBe(400);
  expect((await api('get', '/api/quizzes/999', world.teacherToken)).status).toBe(404);
});

test('create a quiz: starts as a draft and ignores a teacherId in the body', async () => {
  const res = await api('post', '/api/quizzes', world.teacherToken)
    .send({ title: 'Simple Machines', subject: 'Science', teacherId: 99 });
  expect(res.status).toBe(201);
  expect(res.body.data).toMatchObject({ status: 'DRAFT', teacherId: world.teacher.id });
  expect((await api('post', '/api/quizzes', world.teacherToken).send({})).status).toBe(400);
});

test('a quiz can be published only after it has a question', async () => {
  const url = `/api/quizzes/${world.draft.id}`;
  const publish = () => api('patch', url, world.teacherToken).send({ status: 'PUBLISHED' });
  const add = (data) => api('post', `${url}/questions`, world.teacherToken).send(data);

  expect((await publish()).status).toBe(400);
  expect((await add({ ...question, options: ['Sun', 'Sand'] })).status).toBe(400);
  expect((await add({ ...question, correctIndex: 4 })).status).toBe(400);
  expect((await add(question)).status).toBe(201);
  expect((await publish()).body.data.status).toBe('PUBLISHED');
  expect((await add(question)).status).toBe(400); // no new questions after publishing
});

test('only drafts can be deleted, and an assigned quiz cannot go back to draft', async () => {
  const published = `/api/quizzes/${world.quiz.id}`;
  expect((await api('delete', published, world.teacherToken)).status).toBe(400);
  expect((await api('patch', published, world.teacherToken).send({ status: 'DRAFT' })).status).toBe(400);
  expect((await api('delete', `/api/quizzes/${world.draft.id}`, world.teacherToken)).status).toBe(200);
});
