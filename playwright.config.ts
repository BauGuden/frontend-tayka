import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  expect: { timeout: 12_000 },
  use: { baseURL: 'http://localhost:3002', channel: process.env.TAYKA_TEST_BROWSER },
  webServer: {
    command: 'node node_modules/next/dist/bin/next dev --turbopack --port 3002',
    url: 'http://localhost:3002',
    env: { TAYKA_TEST_DIST_DIR: '.next-playwright' },
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'móvil', use: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true } },
  ],
});
