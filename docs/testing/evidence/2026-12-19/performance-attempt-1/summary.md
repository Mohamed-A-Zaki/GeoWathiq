# Performance evidence (TASK-023)

Generated: 2026-12-19T16:07:01.356Z | Operator: Lenovo | Commit: `3da227cf3750fbe83e665197d248264b55001f75` (baseline/v2, working tree dirty)

## Environment

| Item | Actual value |
|---|---|
| Machine | DESKTOP-J6V68CM |
| CPU | 13th Gen Intel(R) Core(TM) i7-13620H (16 logical cores) |
| RAM | 15.7 GiB total, 4.5 GiB free at capture |
| Disk | 165 GiB total, 69.3 GiB free |
| OS | Microsoft Windows 11 Pro (10.0.26300 build 26300) |
| Node / yarn | v26.15.0 / 1.22.22 |
| PostgreSQL / PostGIS / pg_trgm | PostgreSQL 19.0 on x86_64-windows, compiled by msvc-19.44.35230, 64-bit; PostGIS 3.7.0; pg_trgm 1.6 |
| Database | geowathiq (seed revision 1) |
| Build mode | production build: frontend `vite build` with VITE_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png served via e2e/serve-dist.mjs (E2E_DIST_DIR isolated build copy); backend compiled dist/main; local loopback |
| App / API | http://localhost:5173 / http://localhost:3000/api/v1 |
| Network | Browser, static frontend, API, and PostgreSQL on the same machine via loopback (localhost); no network throttling |
| Tile mocking | Playwright context route fulfills requests to *.tile.openstreetmap.org with a 1x1 transparent PNG; no external map tiles are fetched |
| Expected external hosts | fonts.googleapis.com, fonts.gstatic.com (fonts from frontend/index.html) |
| Browser | Chromium (Playwright bundled) 160.0.8195.19 |
| Repetitions | 5 per operation |
| Percentile method | Median: middle value (average of two middles for even n). p95: nearest-rank method, the ceil(0.95 * n)-th smallest value (for n=5, the maximum). |

## Dataset counts (queried from the database)

| Dimension | Actual | Documented |
|---|---|---|
| Accounts | 50 (40 active, 10 inactive; 10 System Admins, 40 Viewers) | 50 |
| Categories | 10 | 10 |
| Assets (non-deleted) | 10000 (6000 good, 2500 needs maintenance, 1500 out of service) | 10,000 |
| Soft-deleted assets | 100 | 100 |
| Assets with photo | 500 | 500 |

## Method

- **Cold page load:** new browser context (fresh cache and no HTTP cache) for each repetition; time from `page.goto` start until the primary content is visible and interactive (no loading skeleton), plus network completion time after the primary content is visible.
- **Warm page load:** one reused context after a completed warm-up navigation (cache filled); each repetition reloads the route with cached static assets.
- **Search/filter:** time from the triggering UI event to the updated result count/list or map markers being visible with no pending request; API response duration is recorded separately as `apiMs`.
- Cold and warm results are reported separately and never averaged together. Every raw measurement is in `raw.json` and `raw.csv`; the tables below show raw values sorted ascending, median, p95, min, and max in ms.
- Pass rule: median and p95 of the primary duration and of the secondary measure (network completion for page loads, API response for search/filter) are at or below the target, and every repetition has zero console errors, page errors, failed requests, and unexpected external non-tile requests. Requests to `fonts.googleapis.com` / `fonts.gstatic.com` are expected external font dependencies loaded by `frontend/index.html`; they are recorded per repetition as `allowedExternalRequests` in `raw.json`/`raw.csv` and are not failures.

## Results

| Scenario | Kind | Cache | Target ms | Reps | Raw ms (sorted) | Median ms | p95 ms | Min ms | Max ms | Secondary (label: raw; median / p95) | Pass |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dashboard home load (/) (`page-load-dashboard-cold`) | page-load | cold | 3000 | 5 | 910.65, 1163.86, 1832.71, 2062.94, 2533.24 | 1832.71 | 2533.24 | 910.65 | 2533.24 | networkCompleteMs: 1028.59, 2119.53, 2226.14, 3019.15, 6622.7; 2226.14 / 6622.7 | FAIL |
| Dashboard home load (/) (`page-load-dashboard-warm`) | page-load | warm | 3000 | 5 | 430.19, 438.1, 531.2, 832.66, 1221.03 | 531.2 | 1221.03 | 430.19 | 1221.03 | networkCompleteMs: 503.58, 531.91, 597.6, 1443.86, 1591.34; 597.6 / 1591.34 | PASS |
| Asset list load (/assets) (`page-load-assets-cold`) | page-load | cold | 3000 | 5 | 640.2, 850.62, 940.31, 1322.13, 2315.1 | 940.31 | 2315.1 | 640.2 | 2315.1 | networkCompleteMs: 1065.04, 1113.37, 1218.19, 3131.49, 4436.2; 1218.19 / 4436.2 | FAIL |
| Asset list load (/assets) (`page-load-assets-warm`) | page-load | warm | 3000 | 5 | 782.78, 1109.48, 1659.07, 1751.93, 1842.66 | 1659.07 | 1842.66 | 782.78 | 1842.66 | networkCompleteMs: 1603, 2098.15, 2888.14, 3784.43, 4823.58; 2888.14 / 4823.58 | FAIL |
| Map load (/map) (`page-load-map-cold`) | page-load | cold | 3000 | 5 | 886.26, 900.4, 902.72, 949.82, 2338.02 | 902.72 | 2338.02 | 886.26 | 2338.02 | networkCompleteMs: 972.34, 981.86, 1005.65, 1016.02, 3371.97; 1005.65 / 3371.97 | FAIL |
| Map load (/map) (`page-load-map-warm`) | page-load | warm | 3000 | 5 | 501.45, 539.16, 635.92, 1464.91, 3201.83 | 635.92 | 3201.83 | 501.45 | 3201.83 | networkCompleteMs: 561.98, 609.79, 707.49, 2432.46, 3993.47; 707.49 / 3993.47 | FAIL |
| Accounts list page navigation (/accounts) (`page-load-accounts-warm`) | page-load | warm | 2000 | 5 | 326.44, 443.07, 577.07, 632.26, 1625.76 | 577.07 | 1625.76 | 326.44 | 1625.76 | networkCompleteMs: 419.19, 500.86, 732.4, 2293.45, 3624.11; 732.4 / 3624.11 | FAIL |
| Categories list page navigation (/categories) (`page-load-categories-warm`) | page-load | warm | 2000 | 5 | 356.78, 379.47, 653.33, 1425.93, 1699.89 | 653.33 | 1699.89 | 356.78 | 1699.89 | networkCompleteMs: 437.32, 546.3, 1634.37, 3424.19, 3797.41; 1634.37 / 3797.41 | FAIL |
| Asset list search by name (Arabic normalization, relevance order) (`list-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 621.7, 641.25, 651.83, 656.52, 658.24 | 651.83 | 658.24 | 621.7 | 658.24 | apiMs: 169, 176, 179, 187, 192; 179 / 192 | PASS |
| Asset list search by asset number (`list-search-asset-number`) | search-filter | n/a | 2000 | 5 | 453.79, 465.91, 489.47, 491.68, 518.64 | 489.47 | 518.64 | 453.79 | 518.64 | apiMs: 19, 21, 26, 27, 35; 26 / 35 | PASS |
| Asset list search with no matches (empty state) (`list-search-empty`) | search-filter | n/a | 2000 | 5 | 434.85, 435.58, 441.41, 450.06, 455.25 | 441.41 | 455.25 | 434.85 | 455.25 | apiMs: 11, 11, 12, 14, 18; 12 / 18 | PASS |
| Asset list category filter (`list-category-filter`) | search-filter | n/a | 2000 | 5 | 512.44, 517.05, 563.05, 572.34, 577.95 | 563.05 | 577.95 | 512.44 | 577.95 | apiMs: 15, 15, 18, 25, 34; 18 / 34 | PASS |
| Asset list status filter (`list-status-filter`) | search-filter | n/a | 2000 | 5 | 406.78, 515.36, 516.05, 518.44, 532.71 | 516.05 | 532.71 | 406.78 | 532.71 | apiMs: 12, 13, 15, 15, 17; 15 / 17 | PASS |
| Asset list registration-date range (both bounds) (`list-date-range`) | search-filter | n/a | 2000 | 5 | 311.64, 328.2, 440.83, 512.58, 727.21 | 440.83 | 727.21 | 311.64 | 727.21 | apiMs: 15, 15, 41, 63, 84; 41 / 84 | PASS |
| Asset list registration-date from-only (`list-date-from-only`) | search-filter | n/a | 2000 | 5 | 218.82, 219.77, 236.49, 285.76, 418.84 | 236.49 | 418.84 | 218.82 | 418.84 | apiMs: 23, 24, 37, 41, 81; 37 / 81 | PASS |
| Asset list registration-date to-only (`list-date-to-only`) | search-filter | n/a | 2000 | 5 | 109.54, 109.94, 124.19, 125.69, 204.58 | 124.19 | 204.58 | 109.54 | 204.58 | apiMs: 7, 8, 9, 9, 30; 9 / 30 | PASS |
| Asset list combined search + category + status + date range (`list-combined-filters`) | search-filter | n/a | 2000 | 5 | 1739.64, 1773.4, 1798.63, 1987.69, 1995.02 | 1798.63 | 1995.02 | 1739.64 | 1995.02 | apiMs: 14, 15, 16, 21, 29; 16 / 29 | PASS |
| Asset list clear filters (`list-clear-filters`) | search-filter | n/a | 2000 | 5 | 170.47, 174.02, 202.7, 204.05, 265.62 | 202.7 | 265.62 | 170.47 | 265.62 | apiMs: 13, 15, 16, 16, 25; 16 / 25 | PASS |
| Map search by name (Arabic normalization) (`map-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 576.84, 577, 577.45, 593.95, 607.94 | 577.45 | 607.94 | 576.84 | 607.94 | apiMs: 80, 82, 83, 83, 91; 83 / 91 | PASS |
| Map status filter (markers updated, no pagination cap) (`map-status-filter`) | search-filter | n/a | 2000 | 5 | 577.53, 578.71, 592.81, 625.25, 641.22 | 592.81 | 641.22 | 577.53 | 641.22 | apiMs: 29, 36, 36, 37, 42; 36 / 42 | PASS |
| Accounts list next page (`accounts-next-page`) | search-filter | n/a | 2000 | 5 | 139.4, 156.91, 187.69, 217.39, 249.87 | 187.69 | 249.87 | 139.4 | 249.87 | apiMs: 8, 11, 11, 17, 24; 11 / 24 | PASS |

## Pass/fail summary

**7 of 21 scenarios failed** and require triage:

- `page-load-dashboard-cold`: median 1832.71 ms / p95 2533.24 ms (target 3000 ms); clean reps: no.
- `page-load-assets-cold`: median 940.31 ms / p95 2315.1 ms (target 3000 ms); clean reps: no.
- `page-load-assets-warm`: median 1659.07 ms / p95 1842.66 ms (target 3000 ms); clean reps: no.
- `page-load-map-cold`: median 902.72 ms / p95 2338.02 ms (target 3000 ms); clean reps: no.
- `page-load-map-warm`: median 635.92 ms / p95 3201.83 ms (target 3000 ms); clean reps: no.
- `page-load-accounts-warm`: median 577.07 ms / p95 1625.76 ms (target 2000 ms); clean reps: no.
- `page-load-categories-warm`: median 653.33 ms / p95 1699.89 ms (target 2000 ms); clean reps: no.

## Raw measurement issues

- `page-load-dashboard-cold` rep 1: duration 2533.24 ms, secondary 6622.7 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-dashboard-cold` rep 4: duration 1163.86 ms, secondary 3019.15 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-assets-cold` rep 2: duration 1322.13 ms, secondary 3131.49 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-assets-cold` rep 3: duration 2315.1 ms, secondary 4436.2 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-assets-warm` rep 3: duration 1751.93 ms, secondary 4823.58 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-assets-warm` rep 4: duration 1659.07 ms, secondary 3784.43 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-map-cold` rep 3: duration 2338.02 ms, secondary 3371.97 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-map-warm` rep 2: duration 3201.83 ms, secondary 3993.47 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-accounts-warm` rep 1: duration 1625.76 ms, secondary 3624.11 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-accounts-warm` rep 2: duration 632.26 ms, secondary 2293.45 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-categories-warm` rep 2: duration 1425.93 ms, secondary 3424.19 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-categories-warm` rep 3: duration 1699.89 ms, secondary 3797.41 ms, console errors 0, page errors 0, failed requests none, external requests none.
