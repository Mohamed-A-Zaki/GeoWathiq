#!/usr/bin/env node
/**
 * TASK-035 global visual parity capture.
 *
 * Captures the approved HTML prototype
 * (SDD/product-design/prototype/geo-wathiq-v2-prototype.html) and the running
 * local application for the eight screens in Arabic and English at desktop
 * (>980px), compact (<=980px), and mobile (<=640px) widths, including the
 * System Admin / Viewer variants where the content differs.
 *
 * Usage (from the repository root, with the local stack already running):
 *
 *   node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env \
 *     e2e/visual/capture-visual-parity.mjs
 *
 * Optional environment variables:
 *   E2E_APP_URL          Application base URL (default http://localhost:5173)
 *   VISUAL_SITE          all | prototype | app (default all)
 *   VISUAL_FILTER        Substring filter on the cell key (default empty)
 *   VISUAL_OUTPUT_DIR    Evidence directory (default docs/testing/evidence/visual-parity)
 *
 * Credentials are read from E2E_ADMIN_USERNAME / E2E_ADMIN_PASSWORD and
 * E2E_VIEWER_USERNAME / E2E_VIEWER_PASSWORD (or e2e/.env). They are never
 * logged or written to the manifest.
 */
import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const PROTOTYPE_REL = 'SDD/product-design/prototype/geo-wathiq-v2-prototype.html';
const PROTOTYPE_PATH = path.join(REPO_ROOT, PROTOTYPE_REL);
const PROTOTYPE_URL = pathToFileURL(PROTOTYPE_PATH).href;
const OUTPUT_DIR = path.resolve(
  REPO_ROOT,
  process.env.VISUAL_OUTPUT_DIR ?? 'docs/testing/evidence/visual-parity',
);
const APP_URL = process.env.E2E_APP_URL ?? 'http://localhost:5173';
const SITE = (process.env.VISUAL_SITE ?? 'all').toLowerCase();
const FILTER = process.env.VISUAL_FILTER ?? '';

const LOCALES = ['ar', 'en'];

const VIEWPORTS = [
  { id: 'desktop', width: 1440, height: 900, isMobile: false },
  { id: 'compact', width: 900, height: 900, isMobile: false },
  { id: 'mobile', width: 390, height: 844, isMobile: true },
];

/**
 * Matrix cells. `screen` is one of the eight screen names from TASK-035;
 * `role` is the signed-in role for the application (`guest` for Sign in);
 * `variant` distinguishes role-specific states of the same screen.
 */
const CELLS = [
  {
    key: 'sign-in',
    screen: 'Sign in',
    role: 'guest',
    route: '/login',
    proto: { screen: 'login', role: 'admin', authed: false },
  },
  {
    key: 'dashboard-admin',
    screen: 'Dashboard home',
    variant: 'System Admin',
    role: 'system_admin',
    route: '/',
    proto: { screen: 'dashboard', role: 'admin', authed: true },
  },
  {
    key: 'dashboard-viewer',
    screen: 'Dashboard home',
    variant: 'Viewer',
    role: 'viewer',
    route: '/',
    proto: { screen: 'dashboard', role: 'viewer', authed: true },
  },
  {
    key: 'asset-registry-admin',
    screen: 'Asset registry list',
    variant: 'System Admin',
    role: 'system_admin',
    route: '/assets',
    proto: { screen: 'assets', role: 'admin', authed: true },
  },
  {
    key: 'asset-registry-viewer',
    screen: 'Asset registry list',
    variant: 'Viewer',
    role: 'viewer',
    route: '/assets',
    proto: { screen: 'assets', role: 'viewer', authed: true },
  },
  {
    key: 'asset-form',
    screen: 'Asset form',
    variant: 'Add new asset (System Admin)',
    role: 'system_admin',
    route: '/assets/new',
    proto: { screen: 'asset-form', role: 'admin', authed: true },
  },
  {
    key: 'interactive-map-admin',
    screen: 'Interactive map',
    variant: 'System Admin',
    role: 'system_admin',
    route: '/map',
    proto: { screen: 'map', role: 'admin', authed: true },
  },
  {
    key: 'interactive-map-viewer',
    screen: 'Interactive map',
    variant: 'Viewer',
    role: 'viewer',
    route: '/map',
    proto: { screen: 'map', role: 'viewer', authed: true },
  },
  {
    key: 'categories',
    screen: 'Categories',
    variant: 'System Admin',
    role: 'system_admin',
    route: '/categories',
    proto: { screen: 'categories', role: 'admin', authed: true },
  },
  {
    key: 'accounts',
    screen: 'Accounts',
    variant: 'System Admin',
    role: 'system_admin',
    route: '/accounts',
    proto: { screen: 'accounts', role: 'admin', authed: true },
  },
  {
    key: 'not-authorized',
    screen: 'Not-authorized',
    variant: 'Viewer visiting an admin-only route',
    role: 'viewer',
    route: '/accounts',
    proto: { screen: 'unauthorized', role: 'viewer', authed: true },
  },
];

function parseEnvFile(contents) {
  const values = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
}

async function loadLocalEnv() {
  for (const relative of ['backend/.env', 'e2e/.env']) {
    const file = path.join(REPO_ROOT, relative);
    if (!existsSync(file)) continue;
    const parsed = parseEnvFile(await readFile(file, 'utf8'));
    for (const [key, value] of Object.entries(parsed)) {
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
}

function requireCredential(name, fallbackEnv) {
  const value =
    process.env[name] ??
    (fallbackEnv ? process.env[fallbackEnv] : undefined);
  if (!value) {
    throw new Error(
      `Missing ${name}${fallbackEnv ? ` (or ${fallbackEnv})` : ''}. Set it in e2e/.env or the shell.`,
    );
  }
  return value;
}

function credentials() {
  return {
    system_admin: {
      username: process.env.E2E_ADMIN_USERNAME ?? 'admin.01',
      password: requireCredential('E2E_ADMIN_PASSWORD', 'DEMO_PASSWORD'),
    },
    viewer: {
      username: process.env.E2E_VIEWER_USERNAME ?? 'viewer.01',
      password: requireCredential('E2E_VIEWER_PASSWORD', 'DEMO_PASSWORD'),
    },
  };
}

function selectedCells() {
  return CELLS.filter((cell) =>
    Object.keys(cell)
      .length >= 0 && `${cell.key} ${cell.screen} ${cell.variant ?? ''}`.toLowerCase().includes(FILTER.toLowerCase()),
  );
}

function screenshotRelative(site, cell, locale, viewportId) {
  return path
    .join('screenshots', site, cell.key, locale, `${viewportId}.png`)
    .split(path.sep)
    .join('/');
}

async function settleFonts(page) {
  await page
    .evaluate(async () => {
      try {
        await document.fonts.ready;
      } catch {
        // Font loading state is best-effort for the capture.
      }
    })
    .catch(() => {});
}

async function capturePrototype(browser, manifest, cells) {
  for (const viewport of VIEWPORTS) {
    for (const locale of LOCALES) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        isMobile: viewport.isMobile,
        hasTouch: viewport.isMobile,
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(String(error)));

      for (const cell of cells) {
        if (FILTER && !matchesCell(cell)) continue;
        pageErrors.length = 0;
        await page.goto(PROTOTYPE_URL, { waitUntil: 'load' });
        await page.evaluate(
          ({ cellProto, lang }) => {
            // Prototype top-level bindings are reachable as globals here.
            const state = window;
            state.__visualSet = true;
            S.authed = cellProto.authed;
            S.role = cellProto.role;
            S.screen = cellProto.screen;
            S.assetDraft = null;
            S.editingAssetId = null;
            S.selectedMapAsset = null;
            S.demoError = false;
            S.loading = false;
            S.modal = null;
            S.catDraft = null;
            S.accDraft = null;
            S.resetDraft = null;
            S.catPage = 1;
            S.accPage = 1;
            S.assetPage = 1;
            document.documentElement.lang = lang;
            document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
            S.lang = lang;
            if (cellProto.screen === 'asset-form') {
              // openAssetForm sets the draft and renders the add form.
              openAssetForm(null);
            } else if (cellProto.screen === 'login') {
              render();
            } else {
              render();
            }
            document.querySelector('.main')?.scrollTo(0, 0);
          },
          { cellProto: cell.proto, lang: locale },
        );
        await settleFonts(page);
        await page.waitForTimeout(250);

        const rel = screenshotRelative('prototype', cell, locale, viewport.id);
        await mkdir(path.dirname(path.join(OUTPUT_DIR, rel)), {
          recursive: true,
        });
        await page.screenshot({
          path: path.join(OUTPUT_DIR, rel),
          animations: 'disabled',
          caret: 'hide',
        });

        manifest.entries.push({
          cell: cell.key,
          screen: cell.screen,
          variant: cell.variant ?? cell.role,
          role: cell.role,
          locale,
          viewport: viewport.id,
          width: viewport.width,
          height: viewport.height,
          site: 'prototype',
          route: `${PROTOTYPE_REL}#screen=${cell.proto.screen}&role=${cell.proto.role}&lang=${locale}`,
          screenshot: rel,
          prototypeReference: PROTOTYPE_REL,
          capturedAt: new Date().toISOString(),
          errors: [...pageErrors],
        });
      }
      await context.close();
    }
  }
}

function matchesCell(cell) {
  if (!FILTER) return true;
  return `${cell.key} ${cell.screen} ${cell.variant ?? ''}`
    .toLowerCase()
    .includes(FILTER.toLowerCase());
}

async function pinLanguage(page, locale) {
  await page.addInitScript(
    ({ key, value }) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Storage can be blocked; the app falls back to its default language.
      }
    },
    { key: 'geowathiq.lang', value: locale },
  );
}

async function signIn(page, creds) {
  await page.goto(new URL('/login', APP_URL).toString(), {
    waitUntil: 'load',
  });
  await page.locator('input[autocomplete="username"]').waitFor({ timeout: 20000 });
  await page.locator('input[autocomplete="username"]').fill(creds.username);
  await page.locator('input[autocomplete="current-password"]').fill(creds.password);
  await page.locator('form button[type="submit"]').click();
  await page
    .waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30000 })
    .catch(() => {});
  await page.getByRole('banner').waitFor({ timeout: 30000 });
}

async function waitForAppScreen(page, cell) {
  const route = cell.route;
  if (cell.key === 'sign-in') {
    await page.locator('input[autocomplete="username"]').waitFor({ timeout: 20000 });
    return;
  }
  if (cell.key === 'not-authorized') {
    await page.locator('main h1').first().waitFor({ timeout: 20000 });
    return;
  }
  if (cell.screen === 'Dashboard home') {
    await page.locator('main h1').first().waitFor({ timeout: 20000 });
    await page
      .waitForLoadState('networkidle', { timeout: 12000 })
      .catch(() => {});
    return;
  }
  if (cell.screen === 'Asset registry list' || cell.screen === 'Categories' || cell.screen === 'Accounts') {
    const table = page.locator('main table').first();
    await table.waitFor({ timeout: 25000 });
    await page.locator('main table tbody tr').first().waitFor({ timeout: 25000 });
    return;
  }
  if (cell.screen === 'Asset form') {
    await page.locator('main h1').first().waitFor({ timeout: 20000 });
    await page
      .waitForLoadState('networkidle', { timeout: 12000 })
      .catch(() => {});
    return;
  }
  if (cell.screen === 'Interactive map') {
    await page.locator('main h1').first().waitFor({ timeout: 20000 });
    await page
      .locator('.geo-map-cluster, .geo-map-marker, .leaflet-marker-icon')
      .first()
      .waitFor({ timeout: 25000 })
      .catch(() => {});
    await page
      .waitForLoadState('networkidle', { timeout: 12000 })
      .catch(() => {});
    return;
  }
  await page.locator('main').first().waitFor({ timeout: 20000 });
}

async function captureApp(browser, manifest, cells, creds) {
  const appUrl = new URL(APP_URL);

  async function captureCell(page, cell, locale, viewport, extraWaitMs, pageErrors) {
    const url = new URL(cell.route, appUrl).toString();
    await page.goto(url, { waitUntil: 'load' });
    await waitForAppScreen(page, cell);
    await settleFonts(page);
    await page.waitForTimeout(extraWaitMs);

    const rel = screenshotRelative('app', cell, locale, viewport.id);
    await mkdir(path.dirname(path.join(OUTPUT_DIR, rel)), {
      recursive: true,
    });
    await page.screenshot({
      path: path.join(OUTPUT_DIR, rel),
      animations: 'disabled',
      caret: 'hide',
    });

    manifest.entries.push({
      cell: cell.key,
      screen: cell.screen,
      variant: cell.variant ?? cell.role,
      role: cell.role,
      locale,
      viewport: viewport.id,
      width: viewport.width,
      height: viewport.height,
      site: 'app',
      route: cell.route,
      screenshot: rel,
      prototypeReference: PROTOTYPE_REL,
      capturedAt: new Date().toISOString(),
      errors: [...pageErrors],
    });
  }

  for (const viewport of VIEWPORTS) {
    for (const locale of LOCALES) {
      const rolesToCapture = new Set(
        cells.filter((cell) => matchesCell(cell)).map((cell) => cell.role),
      );

      for (const role of rolesToCapture) {
        const context = await browser.newContext({
          viewport: { width: viewport.width, height: viewport.height },
          isMobile: viewport.isMobile,
          hasTouch: viewport.isMobile,
          deviceScaleFactor: 1,
          baseURL: APP_URL,
        });
        const page = await context.newPage();
        const pageErrors = [];
        await pinLanguage(page, locale);

        async function reloadPageErrors() {
          pageErrors.length = 0;
        }
        page.on('pageerror', (error) => pageErrors.push(String(error)));

        if (role === 'guest') {
          const cell = cells.find((item) => item.key === 'sign-in');
          if (cell) {
            await reloadPageErrors();
            await captureCell(page, cell, locale, viewport, 500, pageErrors);
          }
        } else {
          await signIn(page, creds[role]);
          const roleCells = cells.filter(
            (cell) => cell.role === role && matchesCell(cell),
          );
          for (const cell of roleCells) {
            await reloadPageErrors();
            const extraWaitMs =
              cell.screen === 'Interactive map' || cell.screen === 'Asset form'
                ? 1500
                : 500;
            await captureCell(page, cell, locale, viewport, extraWaitMs, pageErrors);
          }
        }

        await context.close();
      }
    }
  }
}

async function main() {
  await loadLocalEnv();
  const cells = selectedCells();
  if (cells.length === 0) {
    throw new Error(`No matrix cells match VISUAL_FILTER=${FILTER}`);
  }
  const creds = credentials();
  await mkdir(OUTPUT_DIR, { recursive: true });

  const manifest = {
    task: 'TASK-035',
    description:
      'Global visual parity capture for the eight approved screens under DS-040',
    generatedAt: new Date().toISOString(),
    environment: {
      node: process.version,
      platform: `${process.platform} ${process.arch}`,
      appUrl: APP_URL,
      prototype: PROTOTYPE_REL,
      locales: LOCALES,
      viewports: VIEWPORTS.map(({ id, width, height }) => ({
        id,
        width,
        height,
        breakpoint:
          id === 'desktop'
            ? '>980px'
            : id === 'compact'
              ? '<=980px'
              : '<=640px',
      })),
      dataset:
        'Seeded demo dataset from backend/src/database/seeds/README.md (50 accounts, 10 categories, 10,000 active assets, 100 soft-deleted assets, 500 assets with photo)',
      note: 'Credentials read from e2e/.env or environment; never written to evidence.',
    },
    cells: cells.map((cell) => ({
      key: cell.key,
      screen: cell.screen,
      variant: cell.variant ?? cell.role,
      role: cell.role,
      appRoute: cell.route,
      prototypeState: cell.proto,
    })),
    entries: [],
  };

  const browser = await chromium.launch();
  try {
    if (SITE === 'all' || SITE === 'prototype') {
      await capturePrototype(browser, manifest, cells);
    }
    if (SITE === 'all' || SITE === 'app') {
      await captureApp(browser, manifest, cells, creds);
    }
  } finally {
    await browser.close();
  }

  const manifestPath = path.join(OUTPUT_DIR, 'capture-manifest.json');
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    `Captured ${manifest.entries.length} screenshots into ${path.relative(REPO_ROOT, OUTPUT_DIR)}`,
  );
  console.log(`Manifest: ${path.relative(REPO_ROOT, manifestPath)}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
