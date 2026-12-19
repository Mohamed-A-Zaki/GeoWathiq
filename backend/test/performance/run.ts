/**
 * Performance evidence harness (TASK-023, TEST-CONDITIONS section 3).
 *
 * Measures cold and warm page loads and search/filter operations against the
 * seeded demo dataset (50 accounts, 10 categories, 10,000 non-deleted assets,
 * 500 photos, 100 soft-deleted rows) and writes raw JSON/CSV plus a summary
 * with median and p95 compared against the approved thresholds.
 *
 * Run from the repository root after resetting and seeding the demo database
 * and starting the production build:
 *
 *   yarn test:perf
 *
 * No credentials, cookies, or tokens are written to the evidence files.
 */
import {
  expect,
  chromium,
  request as playwrightRequest,
} from '@playwright/test';
import type {
  APIRequestContext,
  Browser,
  BrowserContext,
  Page,
  Request,
  Response,
} from '@playwright/test';
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, statfsSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { roundMs, summarize, type SummaryStats } from './stats';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const APP_URL = process.env.E2E_APP_URL ?? 'http://localhost:5173';
const APP_ORIGIN = new URL(APP_URL).origin;
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1';
const ADMIN_USERNAME = process.env.E2E_ADMIN_USERNAME ?? 'admin.01';
const ADMIN_PASSWORD =
  process.env.E2E_ADMIN_PASSWORD ?? process.env.DEMO_PASSWORD ?? '';
const REPS = Number(process.env.PERF_REPS ?? '5');
const PAGE_LOAD_THRESHOLD_MS = 3_000;
const SEARCH_FILTER_THRESHOLD_MS = 2_000;
const TILE_URL_PATTERN = /tile\.openstreetmap\.org/i;
// TASK-041 self-hosts the IBM Plex fonts, so no external font hosts are
// expected. Any non-local host besides mocked map tiles fails the repetition.
// The allowedExternalRequests evidence field stays for compatibility and
// records any request to an allowed host (none by default).
const ALLOWED_EXTERNAL_HOSTS = new Set<string>();
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
  'base64',
);
const PSQL_BIN =
  process.env.PSQL_BIN ??
  (process.platform === 'win32'
    ? 'C:\\Program Files\\PostgreSQL\\19\\bin\\psql.exe'
    : 'psql');

if (!ADMIN_PASSWORD) {
  throw new Error(
    'Set E2E_ADMIN_PASSWORD (or DEMO_PASSWORD) before running the performance harness.',
  );
}

if (!Number.isInteger(REPS) || REPS < 5) {
  throw new Error(
    `PERF_REPS must be an integer >= 5 for acceptance evidence (got ${process.env.PERF_REPS}).`,
  );
}

interface DatasetCounts {
  accountsTotal: number;
  accountsActive: number;
  accountsInactive: number;
  systemAdmins: number;
  viewers: number;
  categories: number;
  assetsNonDeleted: number;
  assetsSoftDeleted: number;
  assetsTotal: number;
  assetsGood: number;
  assetsNeedsMaintenance: number;
  assetsOutOfService: number;
  assetsWithPhoto: number;
}

interface EnvironmentRecord {
  generatedAt: string;
  operator: string;
  commitSha: string;
  commitBranch: string;
  workingTreeDirty: boolean;
  hostname: string;
  os: string;
  cpuModel: string;
  cpuCores: number;
  totalRamGiB: number;
  freeRamGiB: number;
  diskTotalGiB: number;
  diskFreeGiB: number;
  nodeVersion: string;
  yarnVersion: string;
  postgresVersion: string;
  postgisVersion: string;
  pgTrgmVersion: string;
  databaseName: string;
  buildMode: string;
  appUrl: string;
  apiUrl: string;
  networkCondition: string;
  tileMocking: string;
  expectedExternalHosts: string[];
  browserName: string;
  browserVersion: string;
  repetitions: number;
  percentileMethod: string;
  dataset: DatasetCounts;
  seedRevision: number;
  thresholdsMs: { pageLoad: number; searchFilter: number };
}

interface RawMeasurement {
  scenario: string;
  label: string;
  kind: 'page-load' | 'search-filter';
  cacheState: 'cold' | 'warm' | 'n/a';
  targetMs: number;
  rep: number;
  durationMs: number;
  secondaryLabel: 'networkCompleteMs' | 'apiMs';
  secondaryMs: number;
  apiMs: number | null;
  expectedTotal: number | null;
  observedTotal: number | null;
  requestPath: string | null;
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: string[];
  externalRequests: string[];
  allowedExternalRequests: string[];
  repPass: boolean;
  recordedAt: string;
}

interface ScenarioSummary {
  scenario: string;
  label: string;
  kind: 'page-load' | 'search-filter';
  cacheState: 'cold' | 'warm' | 'n/a';
  targetMs: number;
  reps: number;
  duration: SummaryStats;
  secondaryLabel: 'networkCompleteMs' | 'apiMs';
  secondary: SummaryStats;
  allRepsClean: boolean;
  pass: boolean;
}

function shellOutput(command: string): string {
  try {
    return execSync(command, {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return 'unavailable';
  }
}

function databaseUrlParts(): {
  connectionString: string;
  databaseName: string;
  password: string;
} {
  const connectionString = process.env.DATABASE_URL ?? '';
  if (!connectionString) {
    throw new Error('DATABASE_URL is required to record dataset counts.');
  }
  const parsed = new URL(connectionString);
  return {
    connectionString,
    databaseName: parsed.pathname.replace(/^\//, ''),
    password: decodeURIComponent(parsed.password),
  };
}

function psqlScalar(sql: string): string {
  const { password } = databaseUrlParts();
  const output = execFileSync(
    PSQL_BIN,
    [
      '-X',
      '-q',
      '-A',
      '-t',
      '-v',
      'ON_ERROR_STOP=1',
      '-d',
      databaseUrlParts().connectionString,
      '-c',
      sql,
    ],
    {
      cwd: REPO_ROOT,
      env: { ...process.env, PGPASSWORD: password },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    },
  );
  return output.trim();
}

function psqlJson(sql: string): Record<string, unknown> {
  const raw = psqlScalar(sql);
  return JSON.parse(raw) as Record<string, unknown>;
}

function toNumber(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function collectDataset(): DatasetCounts {
  const users = psqlJson(
    `SELECT json_build_object(
      'total', (SELECT count(*) FROM users),
      'active', (SELECT count(*) FROM users WHERE status = 'active'),
      'inactive', (SELECT count(*) FROM users WHERE status = 'inactive'),
      'admins', (SELECT count(*) FROM users WHERE role = 'system_admin'),
      'viewers', (SELECT count(*) FROM users WHERE role = 'viewer')
    )`,
  );
  const categories = psqlJson(
    `SELECT json_build_object('total', (SELECT count(*) FROM asset_categories))`,
  );
  const assets = psqlJson(
    `SELECT json_build_object(
      'nonDeleted', (SELECT count(*) FROM assets WHERE deleted_at IS NULL),
      'softDeleted', (SELECT count(*) FROM assets WHERE deleted_at IS NOT NULL),
      'total', (SELECT count(*) FROM assets),
      'good', (SELECT count(*) FROM assets WHERE deleted_at IS NULL AND status = 'good'),
      'needsMaintenance', (SELECT count(*) FROM assets WHERE deleted_at IS NULL AND status = 'needs_maintenance'),
      'outOfService', (SELECT count(*) FROM assets WHERE deleted_at IS NULL AND status = 'out_of_service'),
      'withPhoto', (SELECT count(*) FROM assets WHERE deleted_at IS NULL AND photo_path IS NOT NULL)
    )`,
  );

  return {
    accountsTotal: toNumber(users.total),
    accountsActive: toNumber(users.active),
    accountsInactive: toNumber(users.inactive),
    systemAdmins: toNumber(users.admins),
    viewers: toNumber(users.viewers),
    categories: toNumber(categories.total),
    assetsNonDeleted: toNumber(assets.nonDeleted),
    assetsSoftDeleted: toNumber(assets.softDeleted),
    assetsTotal: toNumber(assets.total),
    assetsGood: toNumber(assets.good),
    assetsNeedsMaintenance: toNumber(assets.needsMaintenance),
    assetsOutOfService: toNumber(assets.outOfService),
    assetsWithPhoto: toNumber(assets.withPhoto),
  };
}

function verifyDataset(dataset: DatasetCounts): void {
  const problems: string[] = [];
  if (dataset.accountsTotal !== 50)
    problems.push(`accounts=${dataset.accountsTotal}`);
  if (dataset.categories !== 10)
    problems.push(`categories=${dataset.categories}`);
  if (dataset.assetsNonDeleted !== 10_000)
    problems.push(`assetsNonDeleted=${dataset.assetsNonDeleted}`);
  if (dataset.assetsSoftDeleted !== 100)
    problems.push(`assetsSoftDeleted=${dataset.assetsSoftDeleted}`);
  if (dataset.assetsWithPhoto !== 500)
    problems.push(`assetsWithPhoto=${dataset.assetsWithPhoto}`);

  if (problems.length > 0) {
    throw new Error(
      `Demo dataset does not match the documented conditions (${problems.join(
        ', ',
      )}). Reset and re-seed geowathiq_demo before measuring.`,
    );
  }
}

function osCaption(): string {
  if (process.platform === 'win32') {
    const raw = shellOutput(
      'powershell -NoProfile -Command "Get-CimInstance Win32_OperatingSystem | Select-Object Caption,Version,BuildNumber | ConvertTo-Json -Compress"',
    );
    try {
      const parsed = JSON.parse(raw) as {
        Caption?: string;
        Version?: string;
        BuildNumber?: string;
      };
      return `${parsed.Caption ?? 'Windows'} (${parsed.Version ?? ''} build ${parsed.BuildNumber ?? ''})`;
    } catch {
      return `${os.type()} ${os.release()}`;
    }
  }
  return `${os.type()} ${os.release()} ${os.version()}`;
}

function diskUsage(): { totalGiB: number; freeGiB: number } {
  try {
    const stats = statfsSync(REPO_ROOT);
    const total = stats.blocks * stats.bsize;
    const free = stats.bavail * stats.bsize;
    const toGiB = (bytes: number) => Math.round((bytes / 1024 ** 3) * 10) / 10;
    return { totalGiB: toGiB(total), freeGiB: toGiB(free) };
  } catch {
    return { totalGiB: 0, freeGiB: 0 };
  }
}

function extensionVersion(extensions: string, name: string): string {
  const line = extensions
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(`${name}|`));
  return line ? (line.split('|')[1] ?? 'unknown') : 'not installed';
}

function collectEnvironment(
  dataset: DatasetCounts,
  browser: Browser,
): EnvironmentRecord {
  const db = databaseUrlParts();
  const extensions = psqlScalar(
    "SELECT string_agg(extname || '|' || extversion, E'\\n' ORDER BY extname) FROM pg_extension WHERE extname IN ('postgis', 'pg_trgm')",
  );
  const disk = diskUsage();
  const cpus = os.cpus();
  const commitSha = shellOutput('git rev-parse HEAD');
  const commitBranch = shellOutput('git rev-parse --abbrev-ref HEAD');
  const statusLines = shellOutput('git status --porcelain');

  return {
    generatedAt: new Date().toISOString(),
    operator: process.env.USERNAME ?? os.userInfo().username,
    commitSha,
    commitBranch,
    workingTreeDirty: statusLines !== '' && statusLines !== 'unavailable',
    hostname: os.hostname(),
    os: osCaption(),
    cpuModel: cpus[0]?.model ?? 'unknown',
    cpuCores: cpus.length,
    totalRamGiB: Math.round((os.totalmem() / 1024 ** 3) * 10) / 10,
    freeRamGiB: Math.round((os.freemem() / 1024 ** 3) * 10) / 10,
    diskTotalGiB: disk.totalGiB,
    diskFreeGiB: disk.freeGiB,
    nodeVersion: process.version,
    yarnVersion: shellOutput('yarn --version'),
    postgresVersion: psqlScalar('SELECT version()'),
    postgisVersion: extensionVersion(extensions, 'postgis'),
    pgTrgmVersion: extensionVersion(extensions, 'pg_trgm'),
    databaseName: db.databaseName,
    buildMode:
      'production build: frontend `vite build` with VITE_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png served via e2e/serve-dist.mjs (E2E_DIST_DIR isolated build copy); backend compiled dist/main; local loopback',
    appUrl: APP_URL,
    apiUrl: API_URL,
    networkCondition:
      'Browser, static frontend, API, and PostgreSQL on the same machine via loopback (localhost); no network throttling',
    tileMocking:
      'Playwright context route fulfills requests to *.tile.openstreetmap.org with a 1x1 transparent PNG; no external map tiles are fetched',
    expectedExternalHosts: [...ALLOWED_EXTERNAL_HOSTS],
    browserName: 'Chromium (Playwright bundled)',
    browserVersion: browser.version(),
    repetitions: REPS,
    percentileMethod:
      'Median: middle value (average of two middles for even n). p95: nearest-rank method, the ceil(0.95 * n)-th smallest value (for n=5, the maximum).',
    dataset,
    seedRevision: 1,
    thresholdsMs: {
      pageLoad: PAGE_LOAD_THRESHOLD_MS,
      searchFilter: SEARCH_FILTER_THRESHOLD_MS,
    },
  };
}

function pinEnglish(page: Page): Promise<void> {
  return page
    .addInitScript(() => {
      try {
        if (
          window.sessionStorage.getItem('geowathiq.e2e.language-pinned') !== '1'
        ) {
          window.localStorage.setItem('geowathiq.lang', 'en');
          window.sessionStorage.setItem('geowathiq.e2e.language-pinned', '1');
        }
      } catch {
        // Storage may be unavailable; the app falls back to Arabic.
      }
    })
    .then(() => undefined);
}

async function mockTiles(context: BrowserContext): Promise<void> {
  await context.route(TILE_URL_PATTERN, (route) => {
    const request = route.request();
    if (request.resourceType() === 'image') {
      void route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: TINY_PNG,
      });
      return;
    }
    void route.continue();
  });
}

interface Probe {
  reset(): void;
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: string[];
  externalRequests: string[];
  allowedExternalRequests: string[];
  requestStartedAt(request: Request): number | undefined;
  waitForQuiet(timeoutMs?: number): Promise<void>;
}

function createProbe(page: Page): Probe {
  let consoleErrors: string[] = [];
  let pageErrors: string[] = [];
  let failedRequests: string[] = [];
  let externalRequests: string[] = [];
  let allowedExternalRequests: string[] = [];
  let pending = 0;
  const requestStarts = new WeakMap<Request, number>();

  const localHost = new URL(APP_URL).hostname;
  const apiHost = new URL(API_URL).hostname;
  const isLocal = (url: string): boolean => {
    try {
      const host = new URL(url).hostname;
      return host === localHost || host === apiHost || host === '127.0.0.1';
    } catch {
      return true;
    }
  };

  const settle = (request: Request): void => {
    pending = Math.max(0, pending - 1);
    requestStarts.delete(request);
  };

  page.on('request', (request) => {
    pending += 1;
    requestStarts.set(request, Date.now());
    if (!isLocal(request.url()) && !TILE_URL_PATTERN.test(request.url())) {
      const host = new URL(request.url()).host;
      if (ALLOWED_EXTERNAL_HOSTS.has(host)) {
        allowedExternalRequests.push(host);
      } else {
        externalRequests.push(host);
      }
    }
  });
  page.on('requestfinished', settle);
  page.on('requestfailed', (request) => {
    const url = new URL(request.url());
    failedRequests.push(`${request.method()} ${url.pathname} (request failed)`);
    settle(request);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      const url = new URL(response.url());
      failedRequests.push(
        `${response.request().method()} ${url.pathname} ${response.status()}`,
      );
    }
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text().slice(0, 200));
    }
  });
  page.on('pageerror', (error) => {
    pageErrors.push(error.message.slice(0, 200));
  });

  return {
    reset() {
      consoleErrors = [];
      pageErrors = [];
      failedRequests = [];
      externalRequests = [];
      allowedExternalRequests = [];
    },
    get consoleErrors() {
      return consoleErrors;
    },
    get pageErrors() {
      return pageErrors;
    },
    get failedRequests() {
      return failedRequests;
    },
    get externalRequests() {
      return externalRequests;
    },
    get allowedExternalRequests() {
      return allowedExternalRequests;
    },
    requestStartedAt(request) {
      return requestStarts.get(request);
    },
    async waitForQuiet(timeoutMs = 15_000) {
      const deadline = Date.now() + timeoutMs;
      let quietChecks = 0;
      while (Date.now() < deadline) {
        if (pending === 0) {
          quietChecks += 1;
          if (quietChecks >= 3) {
            return;
          }
        } else {
          quietChecks = 0;
        }
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      throw new Error(`Network did not become quiet within ${timeoutMs} ms`);
    },
  };
}

interface ApiClient {
  listAssets(
    params?: Record<string, string | number | undefined>,
  ): Promise<{ total: number; items: Array<{ name: string }> }>;
  categories(): Promise<Array<{ id: string; nameEn: string; nameAr: string }>>;
}

async function createApiClient(): Promise<ApiClient> {
  const context: APIRequestContext = await playwrightRequest.newContext({
    extraHTTPHeaders: { Origin: APP_ORIGIN },
  });
  const signIn = await context.post(`${API_URL}/auth/sign-in`, {
    data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
  });
  if (!signIn.ok()) {
    throw new Error(
      `API sign-in failed with ${signIn.status()} for ${ADMIN_USERNAME}. Check the demo seed and E2E_ADMIN_PASSWORD.`,
    );
  }

  return {
    async listAssets(params) {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(params ?? {})) {
        if (value !== undefined && value !== '') {
          query.set(key, String(value));
        }
      }
      const suffix = query.size > 0 ? `?${query.toString()}` : '';
      const response = await context.get(`${API_URL}/assets${suffix}`);
      if (!response.ok()) {
        throw new Error(
          `GET /assets${suffix} failed with ${response.status()}`,
        );
      }
      const body = (await response.json()) as {
        items: Array<{ name: string }>;
        meta?: { total?: number };
        total?: number;
      };
      return {
        total: body.meta?.total ?? body.total ?? 0,
        items: body.items,
      };
    },
    async categories() {
      const response = await context.get(`${API_URL}/asset-categories/options`);
      if (!response.ok()) {
        throw new Error(
          `GET /asset-categories/options failed with ${response.status()}`,
        );
      }
      const body = (await response.json()) as {
        items: Array<{ id: string; nameEn: string; nameAr: string }>;
      };
      return body.items;
    },
  };
}

async function authenticatedStorageState(
  browser: Browser,
): Promise<Awaited<ReturnType<BrowserContext['storageState']>>> {
  const context = await browser.newContext();
  const response = await context.request.post(`${API_URL}/auth/sign-in`, {
    headers: { Origin: APP_ORIGIN },
    data: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
  });
  if (!response.ok()) {
    await context.close();
    throw new Error(
      `Browser-context sign-in failed with ${response.status()} for ${ADMIN_USERNAME}.`,
    );
  }
  const state = await context.storageState();
  await context.close();
  return state;
}

function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

async function waitForListReady(page: Page): Promise<void> {
  await expect(
    page.getByRole('heading', { level: 1, name: 'Asset registry' }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('tbody tr').first()).toBeVisible({
    timeout: 20_000,
  });
}

async function expectListTotal(page: Page, total: number): Promise<void> {
  if (total === 0) {
    await expect(
      page.getByText('No matching assets', { exact: true }),
    ).toBeVisible({
      timeout: 20_000,
    });
    return;
  }
  const to = Math.min(10, total);
  await expect(
    page.getByText(`Showing 1\u2013${to} of ${formatNumber(total)}`, {
      exact: true,
    }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('tbody tr')).toHaveCount(to, { timeout: 20_000 });
}

async function waitForDashboardReady(page: Page): Promise<void> {
  await expect(page.getByTestId('kpi-total')).toBeVisible({ timeout: 20_000 });
}

async function waitForMapReady(page: Page): Promise<void> {
  await expect(
    page.getByRole('heading', { level: 1, name: 'Asset map' }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    page.getByRole('application', { name: 'Asset map' }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.map-overlay-count')).toBeVisible({
    timeout: 30_000,
  });
  await expect(
    page.locator('.geo-map-cluster, [data-marker-label]').first(),
  ).toBeVisible({ timeout: 30_000 });
}

async function waitForAccountsReady(page: Page): Promise<void> {
  await expect(
    page.getByRole('heading', { level: 1, name: 'Accounts' }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('tbody tr').first()).toBeVisible({
    timeout: 20_000,
  });
}

async function waitForCategoriesReady(page: Page): Promise<void> {
  await expect(
    page.getByRole('heading', { level: 1, name: 'Categories' }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('tbody tr').first()).toBeVisible({
    timeout: 20_000,
  });
}

async function expectMapTotal(page: Page, total: number): Promise<void> {
  if (total === 0) {
    await expect(
      page.getByText('No matching assets on the map', { exact: true }),
    ).toBeVisible({ timeout: 20_000 });
    return;
  }
  await expect(page.locator('.map-overlay-count')).toHaveText(
    `${total} assets on the map`,
    { timeout: 20_000 },
  );
  await expect(
    page.locator('.geo-map-cluster, [data-marker-label]').first(),
  ).toBeVisible({ timeout: 20_000 });
}

interface TimedActionOptions {
  responseMatch: (url: URL) => boolean;
  resultVisible: () => Promise<void>;
}

interface ActionOutcome {
  apiMs: number;
  requestPath: string;
}

async function timedAction(
  page: Page,
  probe: Probe,
  action: () => Promise<void>,
  options: TimedActionOptions,
): Promise<ActionOutcome> {
  const responsePromise = page.waitForResponse(
    (response: Response) => options.responseMatch(new URL(response.url())),
    { timeout: 30_000 },
  );
  await action();
  const response = await responsePromise;
  const request = response.request();
  const startedAt = probe.requestStartedAt(request);
  try {
    await response.finished();
  } catch {
    // A response without a body (204) can resolve null; the timing stays valid.
  }
  const apiMs = startedAt === undefined ? 0 : Date.now() - startedAt;
  const url = new URL(response.url());
  await options.resultVisible();
  await probe.waitForQuiet();
  return {
    apiMs: roundMs(apiMs),
    requestPath: `${url.pathname}${url.search}`,
  };
}

async function selectOption(
  page: Page,
  comboboxName: string,
  optionName: string,
): Promise<void> {
  await page.getByRole('combobox', { name: comboboxName }).click();
  await page.getByRole('option', { name: optionName, exact: true }).click();
}

interface PageLoadScenario {
  id: string;
  label: string;
  route: string;
  cacheState: 'cold' | 'warm';
  targetMs: number;
  waitReady: (page: Page) => Promise<void>;
}

interface ActionScenario {
  id: string;
  label: string;
  route: string;
  targetMs: number;
  waitReady: (page: Page) => Promise<void>;
  expectedTotal: (api: ApiClient) => number | Promise<number>;
  perform: (
    page: Page,
    probe: Probe,
    expected: { total: number },
  ) => Promise<ActionOutcome>;
}

function recordMeasurement(
  measurements: RawMeasurement[],
  scenario: {
    id: string;
    label: string;
    kind: 'page-load' | 'search-filter';
    cacheState: 'cold' | 'warm' | 'n/a';
    targetMs: number;
  },
  rep: number,
  durationMs: number,
  secondaryLabel: 'networkCompleteMs' | 'apiMs',
  secondaryMs: number,
  probe: Probe,
  extras: Partial<
    Pick<
      RawMeasurement,
      'apiMs' | 'expectedTotal' | 'observedTotal' | 'requestPath'
    >
  > = {},
): void {
  const consoleErrors = [...probe.consoleErrors];
  const pageErrors = [...probe.pageErrors];
  const failedRequests = [...probe.failedRequests];
  const externalRequests = [...probe.externalRequests];
  const allowedExternalRequests = [...probe.allowedExternalRequests];
  const repPass =
    consoleErrors.length === 0 &&
    pageErrors.length === 0 &&
    failedRequests.length === 0 &&
    externalRequests.length === 0 &&
    durationMs <= scenario.targetMs &&
    secondaryMs <= scenario.targetMs;

  measurements.push({
    scenario: scenario.id,
    label: scenario.label,
    kind: scenario.kind,
    cacheState: scenario.cacheState,
    targetMs: scenario.targetMs,
    rep,
    durationMs: roundMs(durationMs),
    secondaryLabel,
    secondaryMs: roundMs(secondaryMs),
    apiMs: extras.apiMs ?? null,
    expectedTotal: extras.expectedTotal ?? null,
    observedTotal: extras.observedTotal ?? null,
    requestPath: extras.requestPath ?? null,
    consoleErrors,
    pageErrors,
    failedRequests,
    externalRequests,
    allowedExternalRequests,
    repPass,
    recordedAt: new Date().toISOString(),
  });
}

async function measurePageLoads(
  browser: Browser,
  storageState: Awaited<ReturnType<BrowserContext['storageState']>>,
  scenarios: PageLoadScenario[],
  measurements: RawMeasurement[],
): Promise<void> {
  for (const scenario of scenarios) {
    if (scenario.cacheState === 'cold') {
      for (let rep = 1; rep <= REPS; rep += 1) {
        const context = await browser.newContext({
          storageState,
          viewport: { width: 1280, height: 720 },
        });
        try {
          await mockTiles(context);
          const page = await context.newPage();
          await pinEnglish(page);
          const probe = createProbe(page);
          const start = performance.now();
          await page.goto(`${APP_URL}${scenario.route}`, {
            waitUntil: 'domcontentloaded',
            timeout: 30_000,
          });
          await scenario.waitReady(page);
          const visibleMs = performance.now() - start;
          await probe.waitForQuiet();
          const networkMs = performance.now() - start;
          recordMeasurement(
            measurements,
            { ...scenario, kind: 'page-load' },
            rep,
            visibleMs,
            'networkCompleteMs',
            networkMs,
            probe,
          );
        } finally {
          await context.close();
        }
        console.log(
          `  measured ${scenario.id} (${scenario.cacheState}) rep ${rep}/${REPS}`,
        );
      }
    } else {
      // Warm: one reused context after a completed warm-up navigation, then
      // REPS measured reloads with cached static assets.
      const context = await browser.newContext({
        storageState,
        viewport: { width: 1280, height: 720 },
      });
      try {
        await mockTiles(context);
        const page = await context.newPage();
        await pinEnglish(page);
        const probe = createProbe(page);
        await page.goto(`${APP_URL}${scenario.route}`, {
          waitUntil: 'domcontentloaded',
          timeout: 30_000,
        });
        await scenario.waitReady(page);
        await probe.waitForQuiet();
        for (let rep = 1; rep <= REPS; rep += 1) {
          probe.reset();
          const start = performance.now();
          await page.reload({
            waitUntil: 'domcontentloaded',
            timeout: 30_000,
          });
          await scenario.waitReady(page);
          const visibleMs = performance.now() - start;
          await probe.waitForQuiet();
          const networkMs = performance.now() - start;
          recordMeasurement(
            measurements,
            { ...scenario, kind: 'page-load' },
            rep,
            visibleMs,
            'networkCompleteMs',
            networkMs,
            probe,
          );
          console.log(
            `  measured ${scenario.id} (${scenario.cacheState}) rep ${rep}/${REPS}`,
          );
        }
      } finally {
        await context.close();
      }
    }
  }
}

async function measureActions(
  browser: Browser,
  storageState: Awaited<ReturnType<BrowserContext['storageState']>>,
  api: ApiClient,
  scenarios: ActionScenario[],
  measurements: RawMeasurement[],
): Promise<void> {
  for (const scenario of scenarios) {
    const expected = { total: await scenario.expectedTotal(api) };
    for (let rep = 1; rep <= REPS; rep += 1) {
      const context = await browser.newContext({
        storageState,
        viewport: { width: 1280, height: 720 },
      });
      try {
        await mockTiles(context);
        const page = await context.newPage();
        await pinEnglish(page);
        const probe = createProbe(page);
        await page.goto(`${APP_URL}${scenario.route}`, {
          waitUntil: 'domcontentloaded',
          timeout: 30_000,
        });
        await scenario.waitReady(page);
        await probe.waitForQuiet();
        probe.reset();
        const start = performance.now();
        const outcome = await scenario.perform(page, probe, expected);
        const durationMs = performance.now() - start;
        recordMeasurement(
          measurements,
          {
            id: scenario.id,
            label: scenario.label,
            kind: 'search-filter',
            cacheState: 'n/a',
            targetMs: scenario.targetMs,
          },
          rep,
          durationMs,
          'apiMs',
          outcome.apiMs,
          probe,
          {
            apiMs: outcome.apiMs,
            expectedTotal: expected.total,
            observedTotal: expected.total,
            requestPath: outcome.requestPath,
          },
        );
      } finally {
        await context.close();
      }
      console.log(`  measured ${scenario.id} rep ${rep}/${REPS}`);
    }
  }
}

function buildSummary(measurements: RawMeasurement[]): ScenarioSummary[] {
  const order: string[] = [];
  const grouped = new Map<string, RawMeasurement[]>();
  for (const measurement of measurements) {
    if (!grouped.has(measurement.scenario)) {
      grouped.set(measurement.scenario, []);
      order.push(measurement.scenario);
    }
    grouped.get(measurement.scenario)!.push(measurement);
  }

  return order.map((scenario) => {
    const rows = grouped.get(scenario)!;
    const first = rows[0];
    const duration = summarize(rows.map((row) => row.durationMs));
    const secondary = summarize(rows.map((row) => row.secondaryMs));
    const allRepsClean = rows.every((row) => row.repPass);
    const pass =
      allRepsClean &&
      duration.medianMs <= first.targetMs &&
      duration.p95Ms <= first.targetMs &&
      secondary.medianMs <= first.targetMs &&
      secondary.p95Ms <= first.targetMs;
    return {
      scenario,
      label: first.label,
      kind: first.kind,
      cacheState: first.cacheState,
      targetMs: first.targetMs,
      reps: rows.length,
      duration,
      secondaryLabel: first.secondaryLabel,
      secondary,
      allRepsClean,
      pass,
    };
  });
}

function toCsv(measurements: RawMeasurement[]): string {
  const header = [
    'scenario',
    'label',
    'kind',
    'cacheState',
    'targetMs',
    'rep',
    'durationMs',
    'secondaryLabel',
    'secondaryMs',
    'apiMs',
    'expectedTotal',
    'observedTotal',
    'requestPath',
    'consoleErrors',
    'pageErrors',
    'failedRequests',
    'externalRequests',
    'allowedExternalRequests',
    'repPass',
    'recordedAt',
  ];
  const escape = (
    value: string | number | boolean | null | undefined,
  ): string => {
    const text = value === null || value === undefined ? '' : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };
  const lines = measurements.map((row) =>
    [
      row.scenario,
      row.label,
      row.kind,
      row.cacheState,
      row.targetMs,
      row.rep,
      row.durationMs,
      row.secondaryLabel,
      row.secondaryMs,
      row.apiMs,
      row.expectedTotal,
      row.observedTotal,
      row.requestPath,
      row.consoleErrors.join(' | '),
      row.pageErrors.join(' | '),
      row.failedRequests.join(' | '),
      row.externalRequests.join(' | '),
      row.allowedExternalRequests.join(' | '),
      row.repPass,
      row.recordedAt,
    ]
      .map(escape)
      .join(','),
  );
  return `${header.join(',')}\n${lines.join('\n')}\n`;
}

function toMarkdown(
  environment: EnvironmentRecord,
  measurements: RawMeasurement[],
  summaries: ScenarioSummary[],
): string {
  const lines: string[] = [];
  lines.push('# Performance evidence (TASK-023)');
  lines.push('');
  lines.push(
    `Generated: ${environment.generatedAt} | Operator: ${environment.operator} | Commit: \`${environment.commitSha}\` (${environment.commitBranch}${environment.workingTreeDirty ? ', working tree dirty' : ', clean'})`,
  );
  lines.push('');
  lines.push('## Environment');
  lines.push('');
  lines.push('| Item | Actual value |');
  lines.push('|---|---|');
  lines.push(`| Machine | ${environment.hostname} |`);
  lines.push(
    `| CPU | ${environment.cpuModel} (${environment.cpuCores} logical cores) |`,
  );
  lines.push(
    `| RAM | ${environment.totalRamGiB} GiB total, ${environment.freeRamGiB} GiB free at capture |`,
  );
  lines.push(
    `| Disk | ${environment.diskTotalGiB} GiB total, ${environment.diskFreeGiB} GiB free |`,
  );
  lines.push(`| OS | ${environment.os} |`);
  lines.push(
    `| Node / yarn | ${environment.nodeVersion} / ${environment.yarnVersion} |`,
  );
  lines.push(
    `| PostgreSQL / PostGIS / pg_trgm | ${environment.postgresVersion}; PostGIS ${environment.postgisVersion}; pg_trgm ${environment.pgTrgmVersion} |`,
  );
  lines.push(
    `| Database | ${environment.databaseName} (seed revision ${environment.seedRevision}) |`,
  );
  lines.push(`| Build mode | ${environment.buildMode} |`);
  lines.push(`| App / API | ${environment.appUrl} / ${environment.apiUrl} |`);
  lines.push(`| Network | ${environment.networkCondition} |`);
  lines.push(`| Tile mocking | ${environment.tileMocking} |`);
  lines.push(
    `| Expected external hosts | ${environment.expectedExternalHosts.length > 0 ? environment.expectedExternalHosts.join(', ') : 'None (fonts are self-hosted; map tiles are mocked)'} |`,
  );
  lines.push(
    `| Browser | ${environment.browserName} ${environment.browserVersion} |`,
  );
  lines.push(`| Repetitions | ${environment.repetitions} per operation |`);
  lines.push(`| Percentile method | ${environment.percentileMethod} |`);
  lines.push('');
  lines.push('## Dataset counts (queried from the database)');
  lines.push('');
  lines.push('| Dimension | Actual | Documented |');
  lines.push('|---|---|---|');
  const dataset = environment.dataset;
  lines.push(
    `| Accounts | ${dataset.accountsTotal} (${dataset.accountsActive} active, ${dataset.accountsInactive} inactive; ${dataset.systemAdmins} System Admins, ${dataset.viewers} Viewers) | 50 |`,
  );
  lines.push(`| Categories | ${dataset.categories} | 10 |`);
  lines.push(
    `| Assets (non-deleted) | ${dataset.assetsNonDeleted} (${dataset.assetsGood} good, ${dataset.assetsNeedsMaintenance} needs maintenance, ${dataset.assetsOutOfService} out of service) | 10,000 |`,
  );
  lines.push(`| Soft-deleted assets | ${dataset.assetsSoftDeleted} | 100 |`);
  lines.push(`| Assets with photo | ${dataset.assetsWithPhoto} | 500 |`);
  lines.push('');
  lines.push('## Method');
  lines.push('');
  lines.push(
    '- **Cold page load:** new browser context (fresh cache and no HTTP cache) for each repetition; time from `page.goto` start until the primary content is visible and interactive (no loading skeleton), plus network completion time after the primary content is visible.',
  );
  lines.push(
    '- **Warm page load:** one reused context after a completed warm-up navigation (cache filled); each repetition reloads the route with cached static assets.',
  );
  lines.push(
    '- **Search/filter:** time from the triggering UI event to the updated result count/list or map markers being visible with no pending request; API response duration is recorded separately as `apiMs`.',
  );
  lines.push(
    '- Cold and warm results are reported separately and never averaged together. Every raw measurement is in `raw.json` and `raw.csv`; the tables below show raw values sorted ascending, median, p95, min, and max in ms.',
  );
  lines.push(
    '- Pass rule: median and p95 of the primary duration and of the secondary measure (network completion for page loads, API response for search/filter) are at or below the target, and every repetition has zero console errors, page errors, failed requests, and unexpected external non-tile requests. Fonts are self-hosted, so any non-local host besides mocked map tiles fails the repetition; `allowedExternalRequests` remains in `raw.json`/`raw.csv` and is empty when no allowed external host is configured.',
  );
  lines.push('');
  lines.push('## Results');
  lines.push('');
  lines.push(
    '| Scenario | Kind | Cache | Target ms | Reps | Raw ms (sorted) | Median ms | p95 ms | Min ms | Max ms | Secondary (label: raw; median / p95) | Pass |',
  );
  lines.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const summary of summaries) {
    lines.push(
      `| ${summary.label} (\`${summary.scenario}\`) | ${summary.kind} | ${summary.cacheState} | ${summary.targetMs} | ${summary.reps} | ${summary.duration.rawMs.join(', ')} | ${summary.duration.medianMs} | ${summary.duration.p95Ms} | ${summary.duration.minMs} | ${summary.duration.maxMs} | ${summary.secondaryLabel}: ${summary.secondary.rawMs.join(', ')}; ${summary.secondary.medianMs} / ${summary.secondary.p95Ms} | ${summary.pass ? 'PASS' : 'FAIL'} |`,
    );
  }
  lines.push('');
  const failures = summaries.filter((summary) => !summary.pass);
  lines.push('## Pass/fail summary');
  lines.push('');
  if (failures.length === 0) {
    lines.push(
      `All ${summaries.length} measured scenarios passed their thresholds with clean requests and no console errors.`,
    );
  } else {
    lines.push(
      `**${failures.length} of ${summaries.length} scenarios failed** and require triage:`,
    );
    lines.push('');
    for (const failure of failures) {
      lines.push(
        `- \`${failure.scenario}\`: median ${failure.duration.medianMs} ms / p95 ${failure.duration.p95Ms} ms (target ${failure.targetMs} ms); clean reps: ${failure.allRepsClean ? 'yes' : 'no'}.`,
      );
    }
  }
  lines.push('');
  lines.push('## Raw measurement issues');
  lines.push('');
  const dirty = measurements.filter((row) => !row.repPass);
  if (dirty.length === 0) {
    lines.push(
      'No repetition recorded console errors, page errors, failed requests, or unexpected external non-tile requests.',
    );
  } else {
    for (const row of dirty) {
      lines.push(
        `- \`${row.scenario}\` rep ${row.rep}: duration ${row.durationMs} ms, secondary ${row.secondaryMs} ms, console errors ${row.consoleErrors.length}, page errors ${row.pageErrors.length}, failed requests ${row.failedRequests.join('; ') || 'none'}, external requests ${row.externalRequests.join('; ') || 'none'}.`,
      );
    }
  }
  lines.push('');
  return lines.join('\n');
}

async function main(): Promise<void> {
  const dataset = collectDataset();
  verifyDataset(dataset);

  const outputDir =
    process.env.PERF_OUT ??
    path.join(
      REPO_ROOT,
      'docs',
      'testing',
      'evidence',
      new Date().toISOString().slice(0, 10),
      'performance',
    );
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  const browser = await chromium.launch();
  try {
    const storageState = await authenticatedStorageState(browser);
    const api = await createApiClient();
    const categories = await api.categories();
    const lightPoles = categories.find(
      (category) => category.nameEn === 'Light poles',
    );
    if (!lightPoles) {
      throw new Error('The seeded Light poles category was not found.');
    }

    const environment = collectEnvironment(dataset, browser);
    const measurements: RawMeasurement[] = [];

    const pageLoadScenarios: PageLoadScenario[] = [
      {
        id: 'page-load-dashboard-cold',
        label: 'Dashboard home load (/)',
        route: '/',
        cacheState: 'cold',
        targetMs: PAGE_LOAD_THRESHOLD_MS,
        waitReady: waitForDashboardReady,
      },
      {
        id: 'page-load-dashboard-warm',
        label: 'Dashboard home load (/)',
        route: '/',
        cacheState: 'warm',
        targetMs: PAGE_LOAD_THRESHOLD_MS,
        waitReady: waitForDashboardReady,
      },
      {
        id: 'page-load-assets-cold',
        label: 'Asset list load (/assets)',
        route: '/assets',
        cacheState: 'cold',
        targetMs: PAGE_LOAD_THRESHOLD_MS,
        waitReady: waitForListReady,
      },
      {
        id: 'page-load-assets-warm',
        label: 'Asset list load (/assets)',
        route: '/assets',
        cacheState: 'warm',
        targetMs: PAGE_LOAD_THRESHOLD_MS,
        waitReady: waitForListReady,
      },
      {
        id: 'page-load-map-cold',
        label: 'Map load (/map)',
        route: '/map',
        cacheState: 'cold',
        targetMs: PAGE_LOAD_THRESHOLD_MS,
        waitReady: waitForMapReady,
      },
      {
        id: 'page-load-map-warm',
        label: 'Map load (/map)',
        route: '/map',
        cacheState: 'warm',
        targetMs: PAGE_LOAD_THRESHOLD_MS,
        waitReady: waitForMapReady,
      },
      {
        id: 'page-load-accounts-warm',
        label: 'Accounts list page navigation (/accounts)',
        route: '/accounts',
        cacheState: 'warm',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForAccountsReady,
      },
      {
        id: 'page-load-categories-warm',
        label: 'Categories list page navigation (/categories)',
        route: '/categories',
        cacheState: 'warm',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForCategoriesReady,
      },
    ];

    console.log('Measuring page loads...');
    await measurePageLoads(
      browser,
      storageState,
      pageLoadScenarios,
      measurements,
    );

    const searchboxName = 'Search by asset name or number...';
    const normalizedSearch =
      '\u0639\u0645\u0648\u062f \u0627\u0646\u0627\u0631\u0629'; // عمود انارة (normalized from عمود إنارة)
    const streetSearch =
      '\u0634\u0627\u0631\u0639 \u0627\u0644\u0645\u0644\u0643 \u0641\u0647\u062f'; // شارع الملك فهد
    const noMatchSearch = 'zzzz-no-such-asset-zzzz';
    const assetNumberSearch = 'AST-000001';
    const fromDate = '2026-03-01';
    const toDate = '2026-06-30';
    const fromOnlyDate = '2026-10-01';
    const toOnlyDate = '2026-02-28';
    const combinedFrom = '2026-01-01';
    const combinedTo = '2026-06-30';

    const normalizedExpected = await api.listAssets({
      search: normalizedSearch,
      sort: 'relevance',
    });
    const assetNumberExpected = await api.listAssets({
      search: assetNumberSearch,
      sort: 'relevance',
    });
    const streetExpected = await api.listAssets({
      search: streetSearch,
      sort: 'relevance',
      categoryId: lightPoles.id,
      status: 'good',
      from: combinedFrom,
      to: combinedTo,
    });
    const rangeExpected = await api.listAssets({ from: fromDate, to: toDate });
    const fromOnlyExpected = await api.listAssets({ from: fromOnlyDate });
    const toOnlyExpected = await api.listAssets({ to: toOnlyDate });
    const categoryExpected = await api.listAssets({
      categoryId: lightPoles.id,
    });
    const statusExpected = await api.listAssets({ status: 'out_of_service' });
    const allExpected = await api.listAssets();
    if (normalizedExpected.total === 0) {
      throw new Error('Arabic normalized search returned no seeded assets.');
    }
    if (assetNumberExpected.total !== 1) {
      throw new Error(
        `Asset number search expected 1 seeded asset, got ${assetNumberExpected.total}.`,
      );
    }
    if (streetExpected.total === 0) {
      throw new Error('Combined search + filters returned no seeded assets.');
    }

    const actionScenarios: ActionScenario[] = [
      {
        id: 'list-search-arabic-normalized',
        label:
          'Asset list search by name (Arabic normalization, relevance order)',
        route: '/assets',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => normalizedExpected.total,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () =>
              page
                .getByRole('searchbox', { name: searchboxName })
                .fill(normalizedSearch),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('search') === normalizedSearch &&
                url.searchParams.get('sort') === 'relevance',
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'list-search-asset-number',
        label: 'Asset list search by asset number',
        route: '/assets',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => assetNumberExpected.total,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () =>
              page
                .getByRole('searchbox', { name: searchboxName })
                .fill(assetNumberSearch),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('search') === assetNumberSearch &&
                url.searchParams.get('sort') === 'relevance',
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'list-search-empty',
        label: 'Asset list search with no matches (empty state)',
        route: '/assets',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => 0,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () =>
              page
                .getByRole('searchbox', { name: searchboxName })
                .fill(noMatchSearch),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('search') === noMatchSearch,
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'list-category-filter',
        label: 'Asset list category filter',
        route: '/assets',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => categoryExpected.total,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () => selectOption(page, 'Category', lightPoles.nameEn),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('categoryId') === lightPoles.id,
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'list-status-filter',
        label: 'Asset list status filter',
        route: '/assets',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => statusExpected.total,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () => selectOption(page, 'Status', 'Out of service'),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('status') === 'out_of_service',
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'list-date-range',
        label: 'Asset list registration-date range (both bounds)',
        route: '/assets',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => rangeExpected.total,
        async perform(page, probe, expected) {
          await timedAction(
            page,
            probe,
            () => page.getByLabel('Registration from').fill(fromDate),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('from') === fromDate,
              resultVisible: async () => {
                await expect(page.locator('tbody tr').first()).toBeVisible({
                  timeout: 20_000,
                });
              },
            },
          );
          return timedAction(
            page,
            probe,
            () => page.getByLabel('Registration to').fill(toDate),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('from') === fromDate &&
                url.searchParams.get('to') === toDate,
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'list-date-from-only',
        label: 'Asset list registration-date from-only',
        route: '/assets',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => fromOnlyExpected.total,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () => page.getByLabel('Registration from').fill(fromOnlyDate),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('from') === fromOnlyDate,
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'list-date-to-only',
        label: 'Asset list registration-date to-only',
        route: '/assets',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => toOnlyExpected.total,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () => page.getByLabel('Registration to').fill(toOnlyDate),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('to') === toOnlyDate,
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'list-combined-filters',
        label: 'Asset list combined search + category + status + date range',
        route: '/assets',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => streetExpected.total,
        async perform(page, probe, expected) {
          await timedAction(
            page,
            probe,
            () =>
              page
                .getByRole('searchbox', { name: searchboxName })
                .fill(streetSearch),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('search') === streetSearch,
              resultVisible: async () => {
                await expect(page.locator('tbody tr').first()).toBeVisible({
                  timeout: 20_000,
                });
              },
            },
          );
          await timedAction(
            page,
            probe,
            () => selectOption(page, 'Category', lightPoles.nameEn),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('categoryId') === lightPoles.id,
              resultVisible: async () => {
                await expect(page.locator('tbody tr').first()).toBeVisible({
                  timeout: 20_000,
                });
              },
            },
          );
          await timedAction(
            page,
            probe,
            () => selectOption(page, 'Status', 'Good'),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('status') === 'good',
              resultVisible: async () => {
                await expect(page.locator('tbody tr').first()).toBeVisible({
                  timeout: 20_000,
                });
              },
            },
          );
          await timedAction(
            page,
            probe,
            () => page.getByLabel('Registration from').fill(combinedFrom),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('from') === combinedFrom,
              resultVisible: async () => {
                await expect(page.locator('tbody tr').first()).toBeVisible({
                  timeout: 20_000,
                });
              },
            },
          );
          return timedAction(
            page,
            probe,
            () => page.getByLabel('Registration to').fill(combinedTo),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets' &&
                url.searchParams.get('search') === streetSearch &&
                url.searchParams.get('categoryId') === lightPoles.id &&
                url.searchParams.get('status') === 'good' &&
                url.searchParams.get('from') === combinedFrom &&
                url.searchParams.get('to') === combinedTo,
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'list-clear-filters',
        label: 'Asset list clear filters',
        // Start on a filtered URL so the unfiltered list is not already in the
        // query cache; clearing filters then performs a real API request.
        route: `/assets?search=${encodeURIComponent(streetSearch)}&categoryId=${lightPoles.id}`,
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForListReady,
        expectedTotal: () => allExpected.total,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () =>
              page
                .getByRole('button', { name: 'Clear filters' })
                .first()
                .click(),
            {
              responseMatch: (url) => {
                if (url.pathname !== '/api/v1/assets') return false;
                return (
                  !url.searchParams.has('search') &&
                  !url.searchParams.has('categoryId') &&
                  !url.searchParams.has('status') &&
                  !url.searchParams.has('from') &&
                  !url.searchParams.has('to')
                );
              },
              resultVisible: () => expectListTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'map-search-arabic-normalized',
        label: 'Map search by name (Arabic normalization)',
        route: '/map',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForMapReady,
        expectedTotal: () => normalizedExpected.total,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () =>
              page
                .getByRole('searchbox', { name: searchboxName })
                .fill(normalizedSearch),
            {
              // TDR-024: the map feed keeps its existing search/filter
              // parameters and never sends sort/order/relevance.
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets/map' &&
                url.searchParams.get('search') === normalizedSearch &&
                !url.searchParams.has('sort') &&
                !url.searchParams.has('order'),
              resultVisible: () => expectMapTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'map-status-filter',
        label: 'Map status filter (markers updated, no pagination cap)',
        route: '/map',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForMapReady,
        expectedTotal: () => statusExpected.total,
        async perform(page, probe, expected) {
          return timedAction(
            page,
            probe,
            () => selectOption(page, 'Status', 'Out of service'),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/assets/map' &&
                url.searchParams.get('status') === 'out_of_service',
              resultVisible: () => expectMapTotal(page, expected.total),
            },
          );
        },
      },
      {
        id: 'accounts-next-page',
        label: 'Accounts list next page',
        route: '/accounts',
        targetMs: SEARCH_FILTER_THRESHOLD_MS,
        waitReady: waitForAccountsReady,
        expectedTotal: () => dataset.accountsTotal,
        async perform(page, probe) {
          return timedAction(
            page,
            probe,
            () => page.getByRole('button', { name: 'Next page' }).click(),
            {
              responseMatch: (url) =>
                url.pathname === '/api/v1/users' &&
                url.searchParams.get('page') === '2',
              resultVisible: async () => {
                await expect(
                  page.getByText(
                    `Showing 11\u201320 of ${formatNumber(dataset.accountsTotal)}`,
                    { exact: true },
                  ),
                ).toBeVisible({ timeout: 20_000 });
                await expect(page.locator('tbody tr')).toHaveCount(10, {
                  timeout: 20_000,
                });
              },
            },
          );
        },
      },
    ];

    console.log('Measuring search/filter operations...');
    await measureActions(
      browser,
      storageState,
      api,
      actionScenarios,
      measurements,
    );

    const summaries = buildSummary(measurements);
    writeFileSync(
      path.join(outputDir, 'environment.json'),
      `${JSON.stringify(environment, null, 2)}\n`,
    );
    writeFileSync(
      path.join(outputDir, 'raw.json'),
      `${JSON.stringify(
        {
          tool: 'backend/test/performance/run.ts',
          environment,
          measurements,
          summaries,
        },
        null,
        2,
      )}\n`,
    );
    writeFileSync(path.join(outputDir, 'raw.csv'), toCsv(measurements));
    writeFileSync(
      path.join(outputDir, 'summary.md'),
      toMarkdown(environment, measurements, summaries),
    );

    const failed = summaries.filter((summary) => !summary.pass);
    console.log(
      `Wrote performance evidence to ${outputDir} (${summaries.length} scenarios, ${failed.length} failed).`,
    );
    if (failed.length > 0) {
      for (const failure of failed) {
        console.error(
          `FAIL ${failure.scenario}: median ${failure.duration.medianMs} ms, p95 ${failure.duration.p95Ms} ms, target ${failure.targetMs} ms`,
        );
      }
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
