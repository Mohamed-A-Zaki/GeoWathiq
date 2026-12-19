# End-to-end tests

Playwright black-box tests ([TDR-020](../SDD/tdrs/TDR-020-testing-strategy.md),
[TDR-023](../SDD/tdrs/TDR-023-quality-matrix-test-execution.md),
[ARCH-033](../SDD/ARCHITECTURE.md#arch-033)). The suite runs against the real
frontend and backend on the demo/trial dataset (50 accounts, 10 categories,
10,000 active assets plus soft-deleted assets) and covers sign-in and guard
flows, the dashboard, the asset list with relevance search and filters, asset
create/edit/delete, categories, accounts, the map, axe-core accessibility
scans in Arabic and English, and the manual accessibility checklist (keyboard,
focus return, error announcements, 200% zoom, 320 px reflow, contrast, RTL).

## Required local services

- PostgreSQL with PostGIS running locally (TDR-008).
- The database migrated, seeded with the demo/system setup, then the demo
  dataset seeded:
  - `yarn --cwd backend migration:run`
  - `yarn --cwd backend seed:setup`
  - `yarn --cwd backend seed:demo`
- By default Playwright starts both apps with `yarn --cwd backend start` and
  `yarn --cwd frontend dev` and reuses already running local instances.
- For checkpoint runs, start the production build yourself and set
  `E2E_NO_WEBSERVER=1`. The backend runs `node dist/main` with
  `DATABASE_URL`; the production frontend must be built with
  `VITE_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png` and
  `VITE_TILE_ATTRIBUTION='&copy; OpenStreetMap contributors'` and served with
  `node e2e/serve-dist.mjs` (static files + `/api` proxy to port 3000; see
  `E2E_DIST_DIR`, `E2E_APP_PORT`, `E2E_API_TARGET` in that script).

## Credentials

The runner loads `backend/.env` and then `e2e/.env` (see `e2e/.env.example`).
No credentials are committed; keep real values in the untracked `e2e/.env`.

- `E2E_ADMIN_USERNAME` / `E2E_ADMIN_PASSWORD` — the seeded System Admin.
- `E2E_VIEWER_USERNAME` / `E2E_VIEWER_PASSWORD` — the seeded read-only Viewer.
- Optional overrides: `E2E_APP_URL` (default `http://localhost:5173`),
  `E2E_API_URL` (default `http://localhost:3000/api/v1`).

Never write passwords, cookies, or tokens into test evidence under
`docs/testing/evidence/`; evidence records only environment metadata, counts,
and measured results.

## Browser projects

`playwright.config.ts` defines desktop projects `chromium`, `chrome`, `edge`,
`firefox`, and `webkit`, plus `mobile-chromium-375` (375×812 touch) which runs
only `responsive.spec.ts`. `E2E_PROJECTS` selects projects:

```bash
yarn test:e2e                               # chromium (default)
E2E_PROJECTS=all yarn test:e2e              # full checkpoint matrix
E2E_PROJECTS=firefox,webkit yarn test:e2e
E2E_PROJECTS=mobile-chromium-375 yarn test:e2e
```

Install browser binaries once per machine:

```bash
yarn playwright install chromium firefox webkit
```

Chrome and Edge use the locally installed branded browsers (`channel: 'chrome'`
and `channel: 'msedge'`). Record any browser that is unavailable as `not run`
with its reason in the evidence rather than skipping silently.

## Accessibility reports and checkpoints

- `e2e/accessibility.spec.ts` runs axe-core in Arabic and English on the
  primary screens and fails on serious or critical violations.
- `e2e/a11y-manual.spec.ts` codifies the manual checklist items that can be
  automated in Chromium.
- Set `E2E_A11Y_REPORT=<dir>` to write per-screen axe result JSON files for
  evidence. Sanitized evidence is stored under `docs/testing/evidence/`.

## Performance harness

`yarn test:perf` runs the production-stack performance scenarios defined in
`backend/test/performance/run.ts` (see
[TEST-CONDITIONS](../SDD/engineering-plan/TEST-CONDITIONS.md)) and writes
`environment.json`, `raw.json`, `raw.csv`, and `summary.md` under
`docs/testing/evidence/<date>/performance/`. `yarn test:perf:selftest` checks
the percentile helper.

## Shared support

`e2e/support/` holds the helpers every spec uses:

- `useEnglish(page)` / `useArabic(page)` pin the locale for a test.
- `signIn`, `signInAsAdmin`, `signOut`, and `signInAsViewer` drive the real
  login and account UI.
- `api(page)` calls the backend with the browser session cookie and the
  required `Origin` header; `createAsset` sends multipart photos and location.
- `uniqueName`/`uniqueUsername` keep each run's data distinct.
- `createCleanup()` tracks temporary IDs and deletes them in `finally`
  (assets, then categories, then users).
- `e2e/support/a11y.ts` wraps axe-core scans for the accessibility specs.

## Running

From the repository root:

```bash
yarn test:e2e                 # default Chromium project
yarn test:e2e:ui              # interactive UI mode
E2E_NO_WEBSERVER=1 yarn test:e2e   # against an already running stack
```

Artifacts go to `e2e/test-results/` and `e2e/playwright-report/`, both ignored
by `e2e/.gitignore`.
