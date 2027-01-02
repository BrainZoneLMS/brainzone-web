import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load E2E environment variables (.env.e2e if present)
dotenv.config({ path: path.resolve(__dirname, '.env.e2e') });

export const STUDENT_AUTH_FILE = path.resolve(__dirname, 'e2e/.auth/student.json');

// Chỉ chạy global-setup.js của KA khi chạy project của KA (tránh đụng user_roles DB khi chỉ chạy bộ của Thanh)
const runningOnlyThanh =
  process.argv.some((arg) => arg.includes('thanh')) &&
  !process.argv.some(
    (arg) =>
      arg.includes('api-ka') ||
      arg.includes('web-ka') ||
      arg.includes('web-p0') ||
      arg.includes('web-full') ||
      arg.includes('ka-')
  );

export default defineConfig({
  testDir: './e2e',
  ...(runningOnlyThanh
    ? {}
    : {
        globalSetup: './e2e/global-setup.js',
        globalTeardown: './e2e/global-teardown.js',
      }),

  // Chạy tuần tự trên 1 worker để tránh xung đột dữ liệu thật trên DB/RabbitMQ
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,

  timeout: 90_000,
  expect: {
    timeout: 15_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.02,
      animations: 'disabled',
    },
  },
  snapshotPathTemplate: '{testDir}/__snapshots__/{projectName}/{testFileName}/{arg}{ext}',

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],

  use: {
    baseURL: process.env.E2E_BASE_URL || process.env.BASE_URL || 'http://localhost:5173',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  },

  projects: [
    // =========================================================================
    // 1. Bộ E2E của KA (Course, Community, Admin Moderation)
    // =========================================================================
    {
      name: 'api-ka',
      testMatch: 'api/**/*.spec.js',
      use: {
        baseURL: process.env.GATEWAY_URL || 'http://localhost:8080',
      },
    },
    {
      name: 'ka-web',
      testMatch: [
        '01-*.spec.js',
        '02-*.spec.js',
        '03-*.spec.js',
        '04-*.spec.js',
        '05-*.spec.js',
        '06-*.spec.js',
        '07-*.spec.js',
        '09-*.spec.js',
        '10-*.spec.js',
        '19-*.spec.js',
        '20-*.spec.js',
        '21-*.spec.js',
      ],
      testIgnore: [
        'api/**/*.spec.js',
        'repeatable/**/*.spec.js',
        'fresh/**/*.spec.js',
      ],
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'ka-mobile-web',
      testMatch: ['22-ka-mobile-responsive.spec.js'],
      use: {
        ...devices['Pixel 7'],
        channel: 'chrome',
      },
    },
    {
      name: 'ka-visual',
      testMatch: ['23-ka-visual-regression.spec.js'],
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'ka-firefox',
      testMatch: ['01-*.spec.js', '10-*.spec.js', '19-*.spec.js'],
      testIgnore: [
        'api/**/*.spec.js',
        'repeatable/**/*.spec.js',
        'fresh/**/*.spec.js',
      ],
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'ka-webkit',
      testMatch: ['01-*.spec.js', '10-*.spec.js', '19-*.spec.js'],
      testIgnore: [
        'api/**/*.spec.js',
        'repeatable/**/*.spec.js',
        'fresh/**/*.spec.js',
      ],
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'web-ka',
      testMatch: '*.spec.js',
      testIgnore: [
        'api/**/*.spec.js',
        '15-*.spec.js',
        '16-*.spec.js',
        '17-*.spec.js',
        '22-*.spec.js',
        '23-*.spec.js',
        'repeatable/**/*.spec.js',
        'fresh/**/*.spec.js',
        'auth.setup.js',
      ],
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
      testIgnore: [
        'api/**/*.spec.js',
        '22-*.spec.js',
        '23-*.spec.js',
        'repeatable/**/*.spec.js',
        'fresh/**/*.spec.js',
        'auth.setup.js',
      ],
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
    },

    // =========================================================================
    // 2. Bộ E2E của Thanh (Enrollment, Progress, Assessment, Certificate)
    // =========================================================================
    {
      name: 'setup-thanh',
      testMatch: /auth\.setup\.js/,
    },
    {
      name: 'thanh-e2e',
      testMatch: /repeatable\/.*\.spec\.js/,
      dependencies: ['setup-thanh'],
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        storageState: STUDENT_AUTH_FILE,
        screenshot: 'on',
        video: 'on',
        trace: 'on',
      },
    },
    {
      name: 'thanh-fresh',
      testMatch: /fresh\/.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        screenshot: 'on',
        video: 'on',
        trace: 'on',
      },
    },
  ],
});
