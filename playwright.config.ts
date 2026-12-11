import { defineConfig, devices } from '@playwright/test'

const APP_URL = process.env.E2E_APP_URL ?? 'http://localhost:5173'
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1'

/**
 * Black-box browser tests (ARCH-033). The suite signs in against the real
 * frontend and backend, so both are started here unless they are already
 * running locally. Credentials come from `backend/.env` and `e2e/.env`.
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: './e2e/playwright-report', open: 'never' }],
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
  webServer: [
    {
      command: 'yarn --cwd backend start',
      url: `${API_URL}/health`,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'yarn --cwd frontend dev --host 127.0.0.1 --port 5173',
      url: APP_URL,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
})
