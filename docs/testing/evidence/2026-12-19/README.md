# Test checkpoint evidence — 2026-12-19

Checkpoint run for [TASK-023](../../../SDD/tasks/TASK-023-test-harness-and-measurement.md)
(wave boundary / pre-delivery checkpoint, [TDR-023](../../../SDD/tdrs/TDR-023-quality-matrix-test-execution.md))
on the documented trial dataset (50 accounts, 10 categories, 10,000 active assets,
100 soft-deleted assets, 500 assets with photo).

All values in this folder are copied from actual runs or written by the harness.
No passwords, cookies, session tokens, JWTs, or secret environment values are stored.

## Environment

| Item | Value |
|---|---|
| Date | 2026-12-19 (UTC for timestamps; local machine date 2026-12-19) |
| Commit | `3da227cf3750fbe83e665197d248264b55001f75` on `baseline/v2`, working tree dirty (uncommitted task and visual-parity changes) |
| OS | Microsoft Windows 11 Pro 10.0.26300 build 26300 |
| Machine | DESKTOP-J6V68CM — 13th Gen Intel Core i7-13620H (16 logical cores), 15.7 GiB RAM |
| Node / yarn | v26.15.0 / 1.22.22 |
| PostgreSQL / PostGIS / pg_trgm | 19.0 / 3.7.0 / 1.6 |
| Database | `geowathiq` (seed revision 1), reset and reseeded before the checkpoint |
| Build mode | Production: frontend `vite build` with `VITE_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png` and `VITE_TILE_ATTRIBUTION='&copy; OpenStreetMap contributors'`, served by `e2e/serve-dist.mjs` from the isolated dist copy; backend `node dist/main` |
| App / API | `http://localhost:5173` / `http://localhost:3000/api/v1`, loopback only |
| Playwright | 1.66.0 |

### Browser matrix versions

| Project | Browser / engine | Version | Viewport / mode |
|---|---|---|---|
| `chromium` | Playwright bundled Chromium | 160.0.8195.19 | 1280×720 desktop |
| `chrome` | Installed Google Chrome (`channel: 'chrome'`) | 159.0.8154.60 | 1280×720 desktop |
| `edge` | Installed Microsoft Edge (`channel: 'msedge'`) | 159.0.4402.72 | 1280×720 desktop |
| `firefox` | Playwright bundled Firefox | 162.0 | 1280×720 desktop |
| `webkit` | Playwright bundled WebKit (Safari engine mapping) | 27.2 | 1280×720 desktop |
| `mobile-chromium-375` | Playwright bundled Chromium, touch/mobile | 160.0.8195.19 | 375×812, DPR 2, `responsive.spec.ts` only |

No browser was `not run`: Chrome, Edge, Firefox, WebKit, and Chromium were all
installed and executed.

## Results summary

| Check | Result | Evidence |
|---|---|---|
| Cross-browser E2E matrix (`E2E_PROJECTS=all`, production stack) | 86/86 passed (4.8m) across 6 projects, exit 0 | run summary below |
| axe-core accessibility scans (5 desktop projects × 8 screens × en/ar = 80 scans) | 80/80 scans, 0 violations, 0 serious/critical (axe-core 4.14.1) | `accessibility/axe-*.json` |
| Manual accessibility checklist (automated in `e2e/a11y-manual.spec.ts`) | Passed on all 5 desktop projects | run log / table below |
| Performance harness (`yarn test:perf`, 21 scenarios × 5 reps) | 21/21 PASS, 0 console errors, 0 failed requests, 0 unexpected external requests | `performance/summary.md`, `raw.json`, `raw.csv`, `environment.json` |
| Frontend unit suite | 74 files, 599 tests passed | TASK-041/042 records |
| Backend typecheck / lint / format check | Passed | TASK-041 record |

## Cross-browser E2E matrix

Command (from the repository root, with the production stack already running):

```powershell
$env:E2E_NO_WEBSERVER='1'
$env:E2E_PROJECTS='all'
$env:E2E_A11Y_REPORT='C:\Users\Lenovo\AppData\Local\Temp\opencode\axe-2026-12-19-final2'
node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env ./node_modules/@playwright/test/cli.js test --reporter=line
```

Result: `86 passed (4.8m)`, exit code 0, no retries. Per project: 17 tests each
for `chromium`, `chrome`, `edge`, `firefox`, and `webkit` (15 functional/a11y
specs + 2 axe scan tests) plus 1 `responsive.spec.ts` test for
`mobile-chromium-375`. The matrix covers both roles, Arabic/English and
RTL/LTR flows, relevance-ordered list search and column-sort override, all
CRUD flows, the map, the manual accessibility checklist, and the axe scans.

### Triage note for an intermediate matrix run

One intermediate post-fix matrix run on 2026-12-19 passed 85/86 tests and
failed `[firefox] e2e/auth.spec.ts:18` with a 90 s timeout while Playwright
waited for the sign-in submit button to become "visible, enabled and stable"
after the invalid-credentials attempt; no assertion failed and the page was
otherwise rendered normally. An immediate targeted rerun of `auth.spec.ts` in
Firefox passed 3/3 in 29.9 s, and the full matrix rerun recorded above passed
86/86. The failure was not reproduced and is recorded as a transient Firefox
actionability stall in the test runner rather than a reproducible product
defect; it was not hidden or marked passed in the intermediate run.

## Accessibility

### axe-core scans

`e2e/accessibility.spec.ts` ran in every desktop project (`chromium`, `chrome`,
`edge`, `firefox`, `webkit`) for both `en` and `ar` locales on 8 screens:
login, dashboard, assets list, asset form, map, categories, accounts, and
not-authorized. Each project produced 16 scans; all 80 scans recorded 0
violations and 0 serious/critical violations. Reports:
`accessibility/axe-chromium.json`, `axe-chrome.json`, `axe-edge.json`,
`axe-firefox.json`, `axe-webkit.json` (generated 2026-12-19 16:52–16:56 UTC
from the final post-fix matrix run).

### Manual accessibility checklist

`e2e/a11y-manual.spec.ts` codifies the checklist items that can be automated
and passed on all five desktop projects in the matrix:

| Checklist item | What was checked | Result |
|---|---|---|
| Keyboard-only flow | Tab from the sign-in screen through username, password, submit; sign-in succeeds using only the keyboard; every focused control has `:focus-visible` with a visible outline or box-shadow | Pass |
| Skip link | First shell keyboard stop is the "Skip to main content" link; activating it moves focus to `#main-content` (WebKit focuses the link directly because Safari's default Tab skips links) | Pass |
| Error announcements | Invalid sign-in shows a visible `role="alert"` region in `main` containing the failure title and message | Pass |
| Dialog focus management | Opening "Add category" moves focus inside `role="dialog"`; pressing Escape closes it and returns focus to the trigger | Pass |
| 200% zoom equivalent | 640×360 CSS viewport on login, dashboard, assets, categories, accounts, and map: headings visible, map controls inside the viewport, no horizontal overflow (`scrollWidth - innerWidth ≤ 1`) | Pass |
| 320 px reflow | 320×640 CSS viewport on the same six screens: no horizontal overflow and map zoom control inside the viewport | Pass |
| Contrast | Covered by axe `color-contrast` rule on all 80 scans; 0 violations (the not-authorized 403 color fix from TASK-040 is included) | Pass |
| RTL logical order | Arabic `dir="rtl"` places the sidebar to the right of `main`; switching to English sets `dir="ltr"` and places the sidebar to the left | Pass |

## Performance

Raw evidence is in `performance/`:
`environment.json`, `raw.json`, `raw.csv`, `summary.md`.

### Method

- Dataset: `geowathiq`, reset with `TRUNCATE TABLE assets, asset_categories, users RESTART IDENTITY CASCADE`, sequence restarted, then `yarn --cwd backend seed:demo`. Verified counts: 50 users, 10 categories, 10,000 non-deleted assets (6,000 good, 2,500 needs maintenance, 1,500 out of service), 100 soft-deleted assets, 500 assets with a photo.
- Cold page load: a new browser context with empty cache for each repetition.
- Warm page load: one reused context after a warm-up navigation; each repetition reloads with cached static assets. Cold and warm results are reported separately and never averaged.
- Search/filter: time from the triggering UI action to the updated list/count or map markers with no pending request; the API response duration is recorded separately as `apiMs`.
- Every scenario ran 5 repetitions in Playwright Chromium 160.0.8195.19 against the production stack. Map tiles were fulfilled with a 1×1 transparent PNG via Playwright routing; no external map tiles were fetched.
- Percentile method: median (middle value, average of two middles for even n); p95 by nearest rank (for n=5, the maximum).
- Pass rule: median and p95 of the primary duration and of the secondary measure (`networkCompleteMs` for page loads, `apiMs` for search/filter) are at or below the target, and every repetition has zero console errors, page errors, failed requests, and unexpected external requests. With fonts self-hosted (TASK-041), no external hosts are allowed besides the mocked tiles.

### Final results (`performance/summary.md`)

All 21 scenarios PASS. Key rows:

| Scenario | Target ms | Raw ms (sorted) | Median ms | p95 ms | Secondary | Pass |
|---|---|---|---|---|---|---|
| Dashboard load cold (`page-load-dashboard-cold`) | 3000 | 268.26, 285.93, 296.57, 297.06, 303.12 | 296.57 | 303.12 | networkCompleteMs 357.42 / 374.03 | PASS |
| Dashboard load warm (`page-load-dashboard-warm`) | 3000 | 157.82, 160.95, 174.24, 189.25, 190.55 | 174.24 | 190.55 | networkCompleteMs 233.34 / 251.17 | PASS |
| Asset list load cold (`page-load-assets-cold`) | 3000 | 297.11, 297.14, 303.67, 305.94, 384.65 | 303.67 | 384.65 | networkCompleteMs 366.7 / 452.91 | PASS |
| Asset list load warm (`page-load-assets-warm`) | 3000 | 182.29, 187.02, 190.33, 200.33, 220.63 | 190.33 | 220.63 | networkCompleteMs 251.55 / 281.12 | PASS |
| Map load cold (`page-load-map-cold`) | 3000 | 558.31, 568.45, 599.06, 607.89, 630.34 | 599.06 | 630.34 | networkCompleteMs 661.89 / 700.07 | PASS |
| Map load warm (`page-load-map-warm`) | 3000 | 411.34, 423.77, 428.15, 431.64, 433.07 | 428.15 | 433.07 | networkCompleteMs 486.22 / 503.14 | PASS |
| Accounts page navigation (`page-load-accounts-warm`) | 2000 | 158.05, 166.64, 169.29, 175.13, 184.93 | 169.29 | 184.93 | networkCompleteMs 234.76 / 249.45 | PASS |
| Categories page navigation (`page-load-categories-warm`) | 2000 | 153.24, 158.31, 164.28, 174.04, 190.82 | 164.28 | 190.82 | networkCompleteMs 235.18 / 250.07 | PASS |
| Asset list search by name, Arabic normalization (`list-search-arabic-normalized`) | 2000 | 420.24, 421.07, 421.16, 437.34, 469.36 | 421.16 | 469.36 | apiMs 156 / 171 | PASS |
| Asset list search by asset number (`list-search-asset-number`) | 2000 | 266.74, 267.19, 280.12, 281.85, 299.86 | 280.12 | 299.86 | apiMs 13 / 23 | PASS |
| Asset list search no matches (`list-search-empty`) | 2000 | 250.12, 250.86, 265.16, 268.05, 282.98 | 265.16 | 282.98 | apiMs 7 / 16 | PASS |
| Asset list category filter (`list-category-filter`) | 2000 | 393.46, 420.53, 422.66, 440.32, 440.5 | 422.66 | 440.5 | apiMs 9 / 10 | PASS |
| Asset list status filter (`list-status-filter`) | 2000 | 408.52, 421.63, 437.75, 439.62, 454.76 | 437.75 | 454.76 | apiMs 8 / 13 | PASS |
| Asset list date range both bounds (`list-date-range`) | 2000 | 233.45, 249.81, 251.69, 251.88, 265.33 | 251.69 | 265.33 | apiMs 14 / 15 | PASS |
| Asset list date from only (`list-date-from-only`) | 2000 | 110.66, 122.14, 124.31, 124.72, 125.42 | 124.31 | 125.42 | apiMs 8 / 9 | PASS |
| Asset list date to only (`list-date-to-only`) | 2000 | 123.43, 124, 124.35, 124.64, 125.51 | 124.35 | 125.51 | apiMs 8 / 9 | PASS |
| Asset list combined search + category + status + date (`list-combined-filters`) | 2000 | 1606.88, 1653.19, 1654.25, 1658.06, 1668.26 | 1654.25 | 1668.26 | apiMs 16 / 20 | PASS |
| Asset list clear filters (`list-clear-filters`) | 2000 | 139.35, 139.37, 139.87, 141.13, 156.26 | 139.87 | 156.26 | apiMs 11 / 12 | PASS |
| Map search by name, Arabic normalization (`map-search-arabic-normalized`) | 2000 | 328.82, 363.27, 373.51, 373.7, 374.8 | 373.51 | 374.8 | apiMs 64 / 71 | PASS |
| Map status filter (`map-status-filter`) | 2000 | 452.64, 466.93, 467.16, 470.64, 483.57 | 467.16 | 483.57 | apiMs 19 / 22 | PASS |
| Accounts list next page (`accounts-next-page`) | 2000 | 138.66, 140.07, 140.48, 141.04, 141.17 | 140.48 | 141.17 | apiMs 8 / 8 | PASS |

No repetition recorded console errors, page errors, failed requests, or
unexpected external non-tile requests (`raw.json` / `raw.csv`). The database
counts were unchanged after the run.

### Triage notes and attempts (not hidden)

Earlier attempts on 2026-12-19 are preserved and explained; they are not the
final passing evidence.

| Folder | Result | Cause and route |
|---|---|---|
| `performance-attempt-1/` | 7/21 failed (page-load scenarios) | External Google Fonts CSS from `frontend/index.html` blocked rendering (network completion up to 6622 ms; primary up to 3201 ms), no console or request errors. Routed to Fix task [TASK-041](../../../SDD/tasks/TASK-041-self-host-ibm-plex-fonts.md) (self-host fonts). |
| `performance-attempt-2/` | 2/21 failed: `page-load-dashboard-cold` median 3065.6 / p95 4898.99 ms; `list-combined-filters` median 1984.5 / p95 2034.77 ms (target 2000) | Same external-font dependency for the cold page load; the 300 ms search debounce left no headroom on the combined filter operation (API itself 18–26 ms). Routed to [TASK-041](../../../SDD/tasks/TASK-041-self-host-ibm-plex-fonts.md) and [TASK-042](../../../SDD/tasks/TASK-042-reduce-search-debounce-latency.md) (debounce 300 → 150 ms) after the technical owner's written choice on 2026-12-19 ([owner answer](../../../SDD/open-questions/ANSWERS-2026-12-19-perf-fixes.md)). |
| `performance-attempt-3/` | 21/21 PASS, but the harness still listed `fonts.googleapis.com`/`fonts.gstatic.com` as expected external hosts and did not record them per repetition | The harness allowed-host list was updated in `backend/test/performance/run.ts` to no allowed external hosts, then the final run was repeated so the evidence proves zero external requests. |
| `performance/` | 21/21 PASS, 0 external requests | Final evidence after TASK-041 and TASK-042. |

## Earlier checkpoint evidence

`docs/testing/evidence/2026-12-18/performance/` holds the earlier passing
performance run (21/21) on `geowathiq_demo`; it predates the font self-hosting
and debounce changes and is kept for comparison. The 2026-12-19 folder is the
current checkpoint evidence.

## Exact rerun commands

From the repository root in PowerShell:

```powershell
# Reset and reseed the demo dataset in geowathiq
$env:PGPASSWORD='<db password from backend/.env>'
& 'C:\Program Files\PostgreSQL\19\bin\psql.exe' -U geowathiq -h localhost -d geowathiq `
  -c "TRUNCATE TABLE assets, asset_categories, users RESTART IDENTITY CASCADE;" `
  -c "ALTER SEQUENCE asset_number_seq RESTART WITH 1;"
$env:DATABASE_URL='postgres://geowathiq:<db password>@localhost:5432/geowathiq'
$env:DEMO_PASSWORD='<demo password from e2e/.env>'
yarn --cwd backend seed:demo

# Build and serve the production frontend on port 5173 (backend: node dist/main on 3000)
$env:VITE_TILE_URL='https://tile.openstreetmap.org/{z}/{x}/{y}.png'
$env:VITE_TILE_ATTRIBUTION='&copy; OpenStreetMap contributors'
yarn --cwd frontend vite build --outDir 'C:\Users\Lenovo\AppData\Local\Temp\opencode\gw-frontend-dist' --emptyOutDir
$env:E2E_DIST_DIR='C:\Users\Lenovo\AppData\Local\Temp\opencode\gw-frontend-dist'
node e2e/serve-dist.mjs

# Performance harness (writes docs/testing/evidence/<date>/performance/)
yarn test:perf
yarn test:perf:selftest

# Full cross-browser E2E + axe + manual accessibility matrix
$env:E2E_NO_WEBSERVER='1'
$env:E2E_PROJECTS='all'
$env:E2E_A11Y_REPORT='C:\Users\Lenovo\AppData\Local\Temp\opencode\axe-2026-12-19-final2'
node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env ./node_modules/@playwright/test/cli.js test --reporter=line

# Task-level checks
yarn --cwd frontend test
yarn --cwd frontend typecheck
yarn --cwd frontend lint
yarn --cwd frontend format:check
yarn --cwd frontend build
yarn --cwd backend typecheck
yarn --cwd backend lint
yarn --cwd backend format:check
python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify
python .agents/skills/spec-driven-development/scripts/sdd_check.py check
```
