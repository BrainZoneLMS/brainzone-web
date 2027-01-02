import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.js',
  globalTeardown: './e2e/global-teardown.js',

  // Chạy tuần tự trên 1 worker để tránh xung đột dữ liệu thật trên DB/RabbitMQ
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,

  timeout: 90_000,
  expect: {
    timeout: 10_000,
  },

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  },

  projects: [
    {
      name: 'api-ka',
      testMatch: 'api/**/*.spec.js',
      use: {
        baseURL: process.env.GATEWAY_URL || 'http://localhost:8080',
      },
    },
    {
      name: 'web-ka',
      testMatch: '*.spec.js',
      testIgnore: ['api/**/*.spec.js', '15-*.spec.js', '16-*.spec.js', '17-*.spec.js'],
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'web-p0',
      testMatch: ['09-*.spec.js', '10-*.spec.js'],
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'web-full',
      testMatch: '*.spec.js',
      testIgnore: 'api/**/*.spec.js',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
