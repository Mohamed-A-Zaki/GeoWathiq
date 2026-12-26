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

## Assistant suites

The AI assistant has two Playwright suites ([TDR-043](../SDD/tdrs/TDR-043-assistant-live-model-testing-groq-direct.md),
[ARCH-062](../SDD/ARCHITECTURE.md#arch-062), [ARCH-064](../SDD/ARCHITECTURE.md#arch-064)):

- `e2e/assistant.spec.ts` — deterministic UI mechanics. It signs in with the
  existing helpers, intercepts the assistant REST/SSE endpoints with controlled
  responses (no real model calls), and runs in the default `yarn test:e2e`
  run. It covers sidebar placement and active state in Arabic and English, the
  new-chat empty state, composer keyboard behavior, streaming/typing/disabled
  states and incremental deltas, inline error and manual Retry with no
  auto-retry, all pending-action card statuses and single-shot Confirm/Cancel,
  conversation rename/delete dialogs and URL sync, memory dialog view/clear,
  invalid/foreign `?chat=` and assistant-unavailable states, the 375 px mobile
  list Sheet without horizontal overflow, and axe/keyboard checks.
- `e2e/assistant-live.spec.ts` — real live-model browser flows against the real
  frontend, backend, database, and Groq Cloud model. It never mocks
  assistant endpoints. It covers Arabic and English replies, grounded
  data answers, write proposals with no change until Confirm, confirmed
  execution with the actual result, Cancel leaving data unchanged, Viewer
  refusal and reads, shared memory remember/recall/dialog/clear keeping chats,
  and reload persistence via `?chat=`.

Run the live suite only through its dedicated script and config:

```bash
yarn test:e2e:assistant:live
```

`e2e/assistant-live.config.ts` runs only `e2e/assistant-live.spec.ts` on
Chromium. The default `playwright.config.ts` excludes `assistant-live.spec.ts`
from every project (desktop and mobile), so the default e2e run and CI never
call the live model.

The [live test guide](../backend/test/assistant-live/README.md) covers the dedicated
database, demo seed, cleanup and both opt-in commands. They are excluded from
default tests. Run them sequentially and set `ASSISTANT_LIVE_INTERVAL_MS=42000`
in the test shell to space out turns on a constrained account. Record failures
without secrets. Missing or blank credentials make the assistant unavailable.
Groq uses `https://api.groq.com/openai/v1` directly, with no fallback. Old
OpenCode variables are ignored and no executable or bridge is needed.
See [TDR-040](../SDD/tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md),
[TDR-043](../SDD/tdrs/TDR-043-assistant-live-model-testing-groq-direct.md) and
[ARCH-075](../SDD/ARCHITECTURE.md#arch-075).

Live prerequisites:

- `GROQ_API_KEY` (and optionally `ASSISTANT_MODEL`) configured in
  `backend/.env`, with the backend restarted so it uses them.
- Network access and available Groq quota for `openai/gpt-oss-120b`. Use a dedicated test database and never put the key in frontend variables.
- The local stack running (or let the config start it) and the database
  seeded with the demo/system setup, including `E2E_ADMIN_*` credentials.
- Dedicated non-production data only. The suite creates temporary users and
  uniquely prefixed assets/categories per run and cleans up conversations,
  memory, assets, categories, and users in `afterAll`; never point it at
  production-like data.

The live suite fails instead of skipping (`test.skip` is not used) when
`GROQ_API_KEY`/model configuration is missing or when the model is
unavailable, quota is exhausted, or authentication fails. The failure message
states the prerequisite or model problem.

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
yarn test:e2e:assistant:live  # live-model assistant flows (separate config)
E2E_NO_WEBSERVER=1 yarn test:e2e   # against an already running stack
```

Artifacts go to `e2e/test-results/` and `e2e/playwright-report/`, both ignored
by `e2e/.gitignore`.
