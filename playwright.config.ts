import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 60_000,

  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/json/results.json' }],
    ['html', { open: 'never', outputFolder: 'test-results/html-report' }],
    ['./lib/reporters/test-context-reporter.ts'],
  ],

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    viewport: { width: 1280, height: 720 },
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    video: 'on',
    trace: 'retain-on-failure',
    ignoreHTTPSErrors: true,
  },

  expect: {
    timeout: 10_000,
  },

  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user.json',
        launchOptions: {
          args: ['--disable-gpu', '--disable-software-rasterizer', '--disable-dev-shm-usage'],
        },
      },
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        storageState: 'playwright/.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'edge',
      use: {
        ...devices['Desktop Edge'],
        storageState: 'playwright/.auth/user.json',
        channel: 'msedge',
      },
      dependencies: ['setup'],
    },
  ],

  outputDir: 'test-results/artifacts',
});
