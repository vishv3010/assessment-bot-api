const { api, chat, createWorld, prisma } = require('./helpers');
const { parseAnswer } = require('../src/services/chatService');

let world;
beforeEach(async () => { world = await createWorld(); });

const PHONE = '+910000000001';
const reply = async (text, phone = PHONE) => (await chat(phone, text)).body.data.reply;

test('parseAnswer understands letters and numbers, and nothing else', () => {
  expect(['A', ' b ', 'c)', '4'].map(parseAnswer)).toEqual([0, 1, 2, 3]);
  expect(['E', '5', 'hello', 'AB'].map(parseAnswer)).toEqual([null, null, null, null]);
});

test('needs the right secret and a valid body', async () => {
  expect((await chat(PHONE, 'Hi', 'wrong')).status).toBe(401);
  expect((await chat('123', 'Hi')).status).toBe(400);
});

test('a full quiz: start, wrong input, answers, score, and only one attempt', async () => {
  expect(await reply('Hi')).toContain('Q1/2');
  expect(await reply('banana')).toContain('Please reply with A, B, C or D');
  expect(await reply('B')).toMatch(/Correct![\s\S]*Q2\/2/);
  expect(await reply('D')).toContain('Your score: 1/2');
  expect(await reply('Hi')).toContain('no quizzes');

  const attempt = await prisma.attempt.findFirst({ include: { answers: true } });
  expect(attempt.score).toBe(1);
  expect(attempt.finishedAt).not.toBeNull();
  expect(attempt.answers.map((a) => a.isCorrect).sort()).toEqual([false, true]);
});

test('the correct answer is never sent to the student', async () => {
  const start = await chat(PHONE, 'Hi');
  const wrong = await chat(PHONE, 'A');
  expect(JSON.stringify([start.body, wrong.body])).not.toContain('correctIndex');
  expect(wrong.body.data.reply.split('Q2/2')[0]).not.toContain('3/4');
});

test('the same answer sent 3 times at once is saved once', async () => {
  await reply('Hi');
  await Promise.all([chat(PHONE, 'B'), chat(PHONE, 'B'), chat(PHONE, 'B')]);
  const firstQuestion = (await prisma.question.findFirst({ orderBy: { id: 'asc' } })).id;
  expect(await prisma.answer.count({ where: { questionId: firstQuestion } })).toBe(1);
});

test('unregistered number and past due date', async () => {
  expect(await reply('Hi', '+919999999999')).toContain('not registered');
  await prisma.assignment.updateMany({ data: { dueDate: new Date(Date.now() - 1000) } });
  expect(await reply('Hi')).toContain('no quizzes');
});

test('reports show the average, top students, weak topics and who is missing', async () => {
  // Student 1 scores 2/2, student 2 scores 1/2 (wrong on "Comparing"), student 3 never starts
  for (const text of ['Hi', 'B', 'A']) await reply(text);
  for (const text of ['Hi', 'B', 'C']) await reply(text, '+910000000002');

  const url = `/api/reports/classes/${world.klass.id}`;
  const report = (await api('get', url, world.teacherToken)).body.data;
  expect(report.classAverage).toBe(75);
  expect(report.topStudents.map((s) => s.averageScore)).toEqual([100, 50]);
  expect(report.assignments[0].notAttempted.map((s) => s.name)).toEqual(['Student 3']);

  const topics = (await api('get', `${url}/topics`, world.teacherToken)).body.data;
  expect(topics.weakTopics).toEqual(['Comparing']);
  expect(topics.topics.map((t) => [t.topic, t.averageScore])).toEqual([['Comparing', 50], ['Adding', 100]]);

  expect((await api('get', url, world.otherToken)).status).toBe(404);
  expect((await api('get', `${url}/topics`, world.otherToken)).status).toBe(404);
  expect((await api('get', url)).status).toBe(401);
  expect((await api('get', `${url}?assignmentId=999`, world.teacherToken)).status).toBe(404);
});
