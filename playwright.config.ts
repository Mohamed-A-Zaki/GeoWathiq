import { defineConfig, devices, type Project } from '@playwright/test';

const APP_URL = process.env.E2E_APP_URL ?? 'http://localhost:5173';
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1';
const NO_WEBSERVER = process.env.E2E_NO_WEBSERVER === '1';

/**
 * Black-box browser tests (ARCH-033, TDR-020, TDR-023). The suite signs in
 * against the real frontend and backend. By default only the Chromium project
 * runs so routine task checks stay fast; checkpoint runs select the full
 * cross-browser matrix with `E2E_PROJECTS=all` (or `yarn test:e2e:all`).
 *
 * Base URL, API URL, browser selection, and server startup are controlled by
 * environment variables documented in `e2e/README.md`.
 */
/**
 * The live-model Playwright suite runs only through `test:e2e:assistant:live`
 * (ARCH-064) and is excluded from every default project.
 */
const LIVE_ASSISTANT_SPEC = /assistant-live\.spec\.ts/;
const RESPONSIVE_SPEC = /responsive\.spec\.ts/;

const desktopProjects: Project[] = [
  {
    name: 'chromium',
    use: { ...devices['Desktop Chrome'] },
    testIgnore: [RESPONSIVE_SPEC, LIVE_ASSISTANT_SPEC],
  },
  {
    name: 'chrome',
    use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    testIgnore: [RESPONSIVE_SPEC, LIVE_ASSISTANT_SPEC],
  },
  {
    name: 'edge',
    use: { ...devices['Desktop Edge'], channel: 'msedge' },
    testIgnore: [RESPONSIVE_SPEC, LIVE_ASSISTANT_SPEC],
  },
  {
    name: 'firefox',
    use: { ...devices['Desktop Firefox'] },
    testIgnore: [RESPONSIVE_SPEC, LIVE_ASSISTANT_SPEC],
  },
  {
    name: 'webkit',
    use: { ...devices['Desktop Safari'] },
    testIgnore: [RESPONSIVE_SPEC, LIVE_ASSISTANT_SPEC],
  },
];

const mobileProjects: Project[] = [
  {
    name: 'mobile-chromium-375',
    use: {
      ...devices['Desktop Chrome'],
      viewport: { width: 375, height: 812 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    },
    testMatch: RESPONSIVE_SPEC,
    testIgnore: LIVE_ASSISTANT_SPEC,
  },
];

const allProjects: Project[] = [...desktopProjects, ...mobileProjects];
const requested = (process.env.E2E_PROJECTS ?? 'chromium')
  .split(',')
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);
const projects =
  requested.includes('all') || requested.includes('*')
    ? allProjects
    : allProjects.filter(
        (project) =>
          project.name !== undefined && requested.includes(project.name),
      );

if (projects.length === 0) {
  throw new Error(
    `No Playwright project matched E2E_PROJECTS=${process.env.E2E_PROJECTS}. ` +
      `Known projects: ${allProjects.map((project) => project.name).join(', ')}`,
  );
}

const webServer = NO_WEBSERVER
  ? undefined
  : [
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
    ];

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  reporter: [
    ['list'],
    ['html', { outputFolder: './e2e/playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: APP_URL,
    trace: 'on-first-retry',
  },
  projects,
  webServer,
});
