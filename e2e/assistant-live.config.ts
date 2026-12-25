import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const ROOT = path.resolve(__dirname, '..');
const APP_URL = process.env.E2E_APP_URL ?? 'http://localhost:5173';
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1';
const NO_WEBSERVER = process.env.E2E_NO_WEBSERVER === '1';

/**
 * Live-model assistant Playwright flows (ARCH-064, TDR-033). This config is
 * used only by `yarn test:e2e:assistant:live`; it runs
 * `e2e/assistant-live.spec.ts` against the real frontend, backend, and
 * configured free model. It does not mock assistant endpoints and does not
 * skip when the model or credentials are unavailable: the suite fails with a
 * clear message instead.
 *
 * Like the default config, it starts both apps unless `E2E_NO_WEBSERVER=1` is
 * set and reuses already running local instances outside CI.
 */
const webServer = NO_WEBSERVER
  ? undefined
  : [
      {
        command: 'yarn --cwd backend start',
        cwd: ROOT,
        url: `${API_URL}/health`,
        timeout: 120_000,
        reuseExistingServer: !process.env.CI,
      },
      {
        command: 'yarn --cwd frontend dev --host 127.0.0.1 --port 5173',
        cwd: ROOT,
        url: APP_URL,
        timeout: 120_000,
        reuseExistingServer: !process.env.CI,
      },
    ];

export default defineConfig({
  testDir: '.',
  testMatch: /assistant-live\.spec\.ts/,
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 240_000,
  expect: {
    timeout: 120_000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: './playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: APP_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer,
});
