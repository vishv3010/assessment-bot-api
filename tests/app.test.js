const { api } = require('./helpers');
const openapi = require('../src/docs/openapi');

test('GET /health reports the server and database', async () => {
  const res = await api('get', '/health');
  expect(res.status).toBe(200);
  expect(res.body.data).toEqual({ status: 'running', database: 'connected' });
  expect(res.headers['x-content-type-options']).toBe('nosniff'); // set by Helmet
});

test('an unknown URL gets a JSON 404', async () => {
  const res = await api('get', '/api/banana');
  expect(res.status).toBe(404);
  expect(res.body).toEqual({ success: false, error: 'Route not found' });
});

test('broken JSON gets a 400, not a crash', async () => {
  const res = await api('post', '/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
  expect(res.status).toBe(400);
  expect(res.body.success).toBe(false);
});

test('the Swagger page loads and describes the API', async () => {
  const res = await api('get', '/api/docs/');
  expect(res.status).toBe(200);
  expect(res.text).toContain('swagger-ui');
  expect(Object.keys(openapi.paths)).toHaveLength(14);
});
