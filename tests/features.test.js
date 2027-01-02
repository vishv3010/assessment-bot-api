const { api } = require('./helpers');

test('the features page loads', async () => {
  const page = await api('get', '/features/');
  expect(page.status).toBe(200);
  expect(page.text).toContain('What protects the backend');
});

test('the 6th request within 10 seconds is blocked', async () => {
  const statuses = [];
  for (let i = 0; i < 6; i += 1) statuses.push((await api('get', '/features/limited')).status);
  expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
});
