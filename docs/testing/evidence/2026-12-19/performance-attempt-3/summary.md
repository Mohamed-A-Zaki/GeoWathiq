# Performance evidence (TASK-023)

Generated: 2026-12-19T16:37:46.943Z | Operator: Lenovo | Commit: `3da227cf3750fbe83e665197d248264b55001f75` (baseline/v2, working tree dirty)

## Environment

| Item | Actual value |
|---|---|
| Machine | DESKTOP-J6V68CM |
| CPU | 13th Gen Intel(R) Core(TM) i7-13620H (16 logical cores) |
| RAM | 15.7 GiB total, 5.9 GiB free at capture |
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
| Dashboard home load (/) (`page-load-dashboard-cold`) | page-load | cold | 3000 | 5 | 274.55, 281.23, 288.62, 290.14, 308.19 | 288.62 | 308.19 | 274.55 | 308.19 | networkCompleteMs: 336.64, 344.97, 349.68, 350.91, 375.96; 349.68 / 375.96 | PASS |
| Dashboard home load (/) (`page-load-dashboard-warm`) | page-load | warm | 3000 | 5 | 153.35, 173.01, 173.63, 174.88, 190.76 | 173.63 | 190.76 | 153.35 | 190.76 | networkCompleteMs: 217.71, 232.27, 233.8, 235.18, 249.39; 233.8 / 249.39 | PASS |
| Asset list load (/assets) (`page-load-assets-cold`) | page-load | cold | 3000 | 5 | 311.44, 312.82, 313.47, 354.83, 422.39 | 313.47 | 422.39 | 311.44 | 422.39 | networkCompleteMs: 373.92, 382.48, 384.31, 414.94, 482.81; 384.31 / 482.81 | PASS |
| Asset list load (/assets) (`page-load-assets-warm`) | page-load | warm | 3000 | 5 | 188.9, 189.21, 198.8, 219.13, 221.73 | 198.8 | 221.73 | 188.9 | 221.73 | networkCompleteMs: 247.69, 248.53, 265.37, 281.87, 282.64; 265.37 / 282.64 | PASS |
| Map load (/map) (`page-load-map-cold`) | page-load | cold | 3000 | 5 | 561.65, 570.09, 608.1, 636.77, 1863.05 | 608.1 | 1863.05 | 561.65 | 1863.05 | networkCompleteMs: 630.25, 638.6, 679.72, 705.87, 1923.3; 679.72 / 1923.3 | PASS |
| Map load (/map) (`page-load-map-warm`) | page-load | warm | 3000 | 5 | 422.8, 442.12, 451.07, 495.39, 551.87 | 451.07 | 551.87 | 422.8 | 551.87 | networkCompleteMs: 484.14, 498.38, 518.46, 564.4, 609.98; 518.46 / 609.98 | PASS |
| Accounts list page navigation (/accounts) (`page-load-accounts-warm`) | page-load | warm | 2000 | 5 | 162.81, 173.09, 173.91, 174.7, 208.55 | 173.91 | 208.55 | 162.81 | 208.55 | networkCompleteMs: 219.97, 235.06, 235.74, 236.49, 266.35; 235.74 / 266.35 | PASS |
| Categories list page navigation (/categories) (`page-load-categories-warm`) | page-load | warm | 2000 | 5 | 168.74, 177.76, 178.99, 191.46, 206.1 | 178.99 | 206.1 | 168.74 | 206.1 | networkCompleteMs: 233.06, 235.15, 249.08, 250.96, 264.01; 249.08 / 264.01 | PASS |
| Asset list search by name (Arabic normalization, relevance order) (`list-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 404.37, 437.5, 450.56, 450.63, 452.12 | 450.56 | 452.12 | 404.37 | 452.12 | apiMs: 149, 152, 155, 158, 181; 155 / 181 | PASS |
| Asset list search by asset number (`list-search-asset-number`) | search-filter | n/a | 2000 | 5 | 280.78, 282.47, 282.95, 285.4, 296.94 | 282.95 | 296.94 | 280.78 | 296.94 | apiMs: 12, 12, 15, 18, 21; 15 / 21 | PASS |
| Asset list search with no matches (empty state) (`list-search-empty`) | search-filter | n/a | 2000 | 5 | 265.05, 265.17, 268.15, 275.18, 281.2 | 268.15 | 281.2 | 265.05 | 281.2 | apiMs: 8, 8, 10, 10, 10; 10 / 10 | PASS |
| Asset list category filter (`list-category-filter`) | search-filter | n/a | 2000 | 5 | 406.71, 410.67, 434.08, 437.11, 437.96 | 434.08 | 437.96 | 406.71 | 437.96 | apiMs: 8, 9, 11, 11, 12; 11 / 12 | PASS |
| Asset list status filter (`list-status-filter`) | search-filter | n/a | 2000 | 5 | 420.82, 422.47, 434.56, 437.15, 465.47 | 434.56 | 465.47 | 420.82 | 465.47 | apiMs: 7, 8, 8, 8, 9; 8 / 9 | PASS |
| Asset list registration-date range (both bounds) (`list-date-range`) | search-filter | n/a | 2000 | 5 | 220.22, 233.61, 234.6, 236.87, 248.2 | 234.6 | 248.2 | 220.22 | 248.2 | apiMs: 10, 10, 12, 12, 13; 12 / 13 | PASS |
| Asset list registration-date from-only (`list-date-from-only`) | search-filter | n/a | 2000 | 5 | 124.31, 124.4, 125.43, 125.56, 125.71 | 125.43 | 125.71 | 124.31 | 125.71 | apiMs: 7, 8, 11, 11, 14; 11 / 14 | PASS |
| Asset list registration-date to-only (`list-date-to-only`) | search-filter | n/a | 2000 | 5 | 122.71, 124.25, 125.09, 125.65, 126.06 | 125.09 | 126.06 | 122.71 | 126.06 | apiMs: 8, 9, 9, 9, 9; 9 / 9 | PASS |
| Asset list combined search + category + status + date range (`list-combined-filters`) | search-filter | n/a | 2000 | 5 | 1594.42, 1636.64, 1639.03, 1654.42, 1668.06 | 1639.03 | 1668.06 | 1594.42 | 1668.06 | apiMs: 14, 14, 16, 17, 17; 16 / 17 | PASS |
| Asset list clear filters (`list-clear-filters`) | search-filter | n/a | 2000 | 5 | 138.73, 138.92, 139.64, 139.9, 141.17 | 139.64 | 141.17 | 138.73 | 141.17 | apiMs: 8, 8, 10, 14, 15; 10 / 15 | PASS |
| Map search by name (Arabic normalization) (`map-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 357.84, 358.11, 359.24, 372.88, 375.53 | 359.24 | 375.53 | 357.84 | 375.53 | apiMs: 64, 69, 69, 71, 81; 69 / 81 | PASS |
| Map status filter (markers updated, no pagination cap) (`map-status-filter`) | search-filter | n/a | 2000 | 5 | 437.54, 448.99, 469.01, 469.41, 483.42 | 469.01 | 483.42 | 437.54 | 483.42 | apiMs: 18, 19, 20, 21, 21; 20 / 21 | PASS |
| Accounts list next page (`accounts-next-page`) | search-filter | n/a | 2000 | 5 | 139.95, 140.94, 142, 142.21, 142.22 | 142 | 142.22 | 139.95 | 142.22 | apiMs: 7, 8, 9, 9, 10; 9 / 10 | PASS |

## Pass/fail summary

All 21 measured scenarios passed their thresholds with clean requests and no console errors.

## Raw measurement issues

No repetition recorded console errors, page errors, failed requests, or unexpected external non-tile requests.
