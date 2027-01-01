const { api } = require('./helpers');

test('the teacher page loads, but its data still needs a login', async () => {
  const page = await api('get', '/teacher/');
  expect(page.status).toBe(200);
  expect(page.text).toContain('Class report');
  expect((await api('get', '/teacher/report.js')).status).toBe(200);
  expect((await api('get', '/api/reports/classes/1')).status).toBe(401);
});
