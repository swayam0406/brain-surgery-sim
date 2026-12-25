import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 90000,
  expect: { timeout: 20000 },
  outputDir: 'shots/results',
  use: {
    ...(!process.env.PLAYWRIGHT_CHROMIUM ? { channel: 'chrome' } : {}),
    baseURL: 'http://127.0.0.1:4181',
    viewport: { width: 1120, height: 760 },
    launchOptions: {
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4181 --strictPort',
    url: 'http://127.0.0.1:4181',
    timeout: 30000,
    reuseExistingServer: !process.env.CI,
  },
});


