import { defineConfig, devices } from '@playwright/test';

const publicUrl = process.env.PREVIEW_URL;
const localUrl = 'http://127.0.0.1:4173/';

export default defineConfig({
  testDir: './tests/ui',
  outputDir: publicUrl ? 'test-results/public' : 'test-results/local',
  timeout: 60_000,
  expect: { timeout: 12_000 },
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: publicUrl || localUrl,
    locale: 'zh-TW',
    actionTimeout: 12_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chrome', use: { ...devices['Pixel 5'], channel: 'chrome', browserName: 'chromium' } },
    { name: 'webkit', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
  ],
  webServer: publicUrl ? undefined : {
    command: 'vite --host 127.0.0.1 --port 4173 --strictPort',
    url: localUrl,
    reuseExistingServer: false,
  },
});
