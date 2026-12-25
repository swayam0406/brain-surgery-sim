import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 90000,
  expect: { timeout: 20000 },
  outputDir: 'shots/results',
  use: {
    ...(!process.env.PLAYWRIGHT_CHROMIUM ? { channel: 'chrome' } : {}),
    baseURL: process.env.SIM_TEST_URL,
    viewport: { width: 1120, height: 760 },
    launchOptions: {
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
});
