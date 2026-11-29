import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/office',
  outputDir: 'test-results/office',
  reporter: [['list'], ['json', { outputFile: 'test-results/office-results.json' }]],
  workers: 2,
  use: {
    ...devices['Desktop Edge'],
    channel: 'msedge',
    baseURL: 'http://127.0.0.1:3102',
    viewport: { width: 1440, height: 960 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm start -- --port 3102 --strictPort',
    url: 'http://127.0.0.1:3102',
    reuseExistingServer: false,
  },
});
