import { defineConfig } from '@playwright/test';

/** End-to-end tests run on a production build in the installed Chrome. They use recorded replies, so they need no model quota. */
const base = process.env.BASE_URL ?? 'http://localhost:3200';
export default defineConfig({
  testDir: 'tests/e2e', timeout: 45_000, workers: 2, fullyParallel: true, reporter: 'list', outputDir: 'test-results',
  use: { baseURL: base, channel: 'chrome', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, launchOptions: { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'] } },
  ...(process.env.BASE_URL ? {} : { webServer: { command: 'npx next start -p 3200', url: base, reuseExistingServer: true, timeout: 60_000 } }),
});
