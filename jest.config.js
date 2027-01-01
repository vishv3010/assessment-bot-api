module.exports = {
  testEnvironment: 'node',
  globalSetup: './tests/globalSetup.js', // once: create and migrate the test database
  setupFiles: ['./tests/env.js'], // before each test file: point the app at the test database
  setupFilesAfterEnv: ['./tests/afterEach.js'],
};
