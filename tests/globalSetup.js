const { execSync } = require('child_process');
const { applyTestEnv } = require('./testEnv');

module.exports = async () => {
  applyTestEnv();
  // Creates the test database if it doesn't exist yet, then runs all migrations on it
  execSync('npx prisma migrate deploy', { stdio: 'pipe', env: process.env });
};
