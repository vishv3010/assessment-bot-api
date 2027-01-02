const { api, createWorld } = require('./helpers');

beforeAll(createWorld);

const say = (from, text) => api('post', '/demo/message').send({ from, text });

test('the demo page loads without any secret in it', async () => {
  const page = await api('get', '/demo/');
  const script = await api('get', '/demo/chat.js');
  expect(page.status).toBe(200);
  expect(page.text).toContain('Quiz Bot');
  expect(script.status).toBe(200);
  expect(page.text + script.text).not.toContain('webhook-secret');
});

test('the split-screen page shows both pages', async () => {
  const page = await api('get', '/show/');
  expect(page.status).toBe(200);
  expect(page.text).toContain('/demo/?embed');
  expect(page.text).toContain('/teacher/?embed');
});

test('a sample student can play, and nobody else can', async () => {
  const start = await say('+910000000001', 'Hi');
  expect(start.body.data.reply).toContain('Q1/2');
  expect((await say('+910000000001', 'B')).body.data.reply).toContain('Correct!');

  expect((await say('+910000000004', 'Hi')).status).toBe(400);
  expect((await say('+910000000001', '')).status).toBe(400);
});

test('the page is off on a live server unless DEMO_PAGE is true', async () => {
  const request = require('supertest');
  const before = process.env.NODE_ENV;
  const statusWith = async (demoPage) => {
    process.env.DEMO_PAGE = demoPage;
    let app;
    jest.isolateModules(() => { app = require('../src/app'); });
    return (await request(app).get('/demo/')).status;
  };
  process.env.NODE_ENV = 'production';
  expect(await statusWith('')).toBe(404);
  expect(await statusWith('true')).toBe(200);
  process.env.NODE_ENV = before;
  delete process.env.DEMO_PAGE;
});
