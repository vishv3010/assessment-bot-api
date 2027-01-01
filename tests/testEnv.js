// The tests erase data, so they never use your normal database.
// They use a second one with the same address and "_test" added to the name.
require('dotenv').config({ quiet: true });

const getTestDatabaseUrl = () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is missing. Add it to your .env file first.');
  const url = new URL(process.env.DATABASE_URL);
  if (!url.pathname.endsWith('_test')) url.pathname += '_test';
  return url.toString();
};

const applyTestEnv = () => {
  process.env.DATABASE_URL = getTestDatabaseUrl();
  process.env.JWT_SECRET = 'jwt-secret-for-tests-only';
  process.env.WEBHOOK_SECRET = 'webhook-secret-for-tests-only';
};

module.exports = { applyTestEnv };
