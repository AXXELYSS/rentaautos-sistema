import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results/demo',
  fullyParallel: true,
  reporter: [['list'], ['json', { outputFile: 'test-results/demo-results.json' }]],
  use: {
    baseURL: 'http://127.0.0.1:3101',
    channel: process.env.CI ? undefined : 'msedge',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm start -- --mode demo --port 3101 --strictPort',
    url: 'http://127.0.0.1:3101',
    reuseExistingServer: false,
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
  ],
});
