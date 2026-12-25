import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
const isCI = process.env.CI === 'true' || process.env.CI === '1';

export default defineConfig({
  testDir: './tests',
  testIgnore: ['**/unit/**'],
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI
    ? [
        ['blob'],
        ['json', { outputFile: 'test-results/playwright-report.json' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
        ['list']
      ]
    : [
        ['html', { open: 'never' }],
        ['json', { outputFile: 'test-results/playwright-report.json' }],
        ['list']
      ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000
  },
  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/
    },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: '.auth/user.json'
      },
      dependencies: ['setup'],
      testMatch: /tests\/(e2e|a11y)\/.*\.spec\.ts/
    },
    {
      name: 'api',
      use: {
        baseURL
      },
      testMatch: /tests\/api\/.*\.spec\.ts/
    }
  ],
  webServer: {
    command: 'node sut/server.mjs',
    url: `${baseURL}/api/health`,
    reuseExistingServer: !isCI,
    timeout: 20_000
  }
});
