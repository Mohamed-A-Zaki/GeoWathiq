# Performance evidence (TASK-023)

Generated: 2026-12-18T19:06:56.954Z | Operator: Lenovo | Commit: `3da227cf3750fbe83e665197d248264b55001f75` (baseline/v2, working tree dirty)

## Environment

| Item | Actual value |
|---|---|
| Machine | DESKTOP-J6V68CM |
| CPU | 13th Gen Intel(R) Core(TM) i7-13620H (16 logical cores) |
| RAM | 15.7 GiB total, 8.1 GiB free at capture |
| Disk | 165 GiB total, 69.3 GiB free |
| OS | Microsoft Windows 11 Pro (10.0.26300 build 26300) |
| Node / yarn | v26.15.0 / 1.22.22 |
| PostgreSQL / PostGIS / pg_trgm | PostgreSQL 19.0 on x86_64-windows, compiled by msvc-19.44.35230, 64-bit; PostGIS 3.7.0; pg_trgm 1.6 |
| Database | geowathiq_demo (seed revision 1) |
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
| Dashboard home load (/) (`page-load-dashboard-cold`) | page-load | cold | 3000 | 5 | 535.43, 538.97, 542, 561.2, 639.42 | 542 | 639.42 | 535.43 | 639.42 | networkCompleteMs: 848.71, 853.47, 886.55, 956.42, 967.05; 886.55 / 967.05 | PASS |
| Dashboard home load (/) (`page-load-dashboard-warm`) | page-load | warm | 3000 | 5 | 213.93, 219.76, 233.73, 244.59, 253.2 | 233.73 | 253.2 | 213.93 | 253.2 | networkCompleteMs: 356.54, 373.25, 374.89, 389.53, 404.41; 374.89 / 404.41 | PASS |
| Asset list load (/assets) (`page-load-assets-cold`) | page-load | cold | 3000 | 5 | 554.79, 571.77, 576.55, 586.6, 762.48 | 576.55 | 762.48 | 554.79 | 762.48 | networkCompleteMs: 853.58, 858.18, 859.37, 868.22, 1365.82; 859.37 / 1365.82 | PASS |
| Asset list load (/assets) (`page-load-assets-warm`) | page-load | warm | 3000 | 5 | 248.57, 255.88, 279.37, 348.28, 652.17 | 279.37 | 652.17 | 248.57 | 652.17 | networkCompleteMs: 341.33, 375.44, 434.89, 594.15, 782.43; 434.89 / 782.43 | PASS |
| Map load (/map) (`page-load-map-cold`) | page-load | cold | 3000 | 5 | 812.22, 826.22, 848.82, 871.38, 941.08 | 848.82 | 941.08 | 812.22 | 941.08 | networkCompleteMs: 901.92, 919.7, 930.78, 938.04, 1036.41; 930.78 / 1036.41 | PASS |
| Map load (/map) (`page-load-map-warm`) | page-load | warm | 3000 | 5 | 468.26, 482.84, 499.98, 518.22, 521.19 | 499.98 | 521.19 | 468.26 | 521.19 | networkCompleteMs: 534, 547.9, 563.78, 578.5, 580.45; 563.78 / 580.45 | PASS |
| Accounts list page navigation (/accounts) (`page-load-accounts-warm`) | page-load | warm | 2000 | 5 | 209.87, 215.96, 222.7, 231.49, 332.63 | 222.7 | 332.63 | 209.87 | 332.63 | networkCompleteMs: 341.44, 358.87, 390.27, 405.47, 514.14; 390.27 / 514.14 | PASS |
| Categories list page navigation (/categories) (`page-load-categories-warm`) | page-load | warm | 2000 | 5 | 212.99, 236.78, 244.16, 257.53, 348.25 | 244.16 | 348.25 | 212.99 | 348.25 | networkCompleteMs: 374.22, 394.48, 422.95, 423.07, 609; 422.95 / 609 | PASS |
| Asset list search by name (Arabic normalization, relevance order) (`list-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 585.59, 587.51, 588.94, 596.9, 605.34 | 588.94 | 605.34 | 585.59 | 605.34 | apiMs: 156, 158, 164, 164, 166; 164 / 166 | PASS |
| Asset list search by asset number (`list-search-asset-number`) | search-filter | n/a | 2000 | 5 | 423.38, 436.15, 436.59, 437.15, 438.52 | 436.59 | 438.52 | 423.38 | 438.52 | apiMs: 13, 13, 14, 16, 19; 14 / 19 | PASS |
| Asset list search with no matches (empty state) (`list-search-empty`) | search-filter | n/a | 2000 | 5 | 420.76, 422.1, 429.44, 440.74, 441.79 | 429.44 | 441.79 | 420.76 | 441.79 | apiMs: 9, 10, 12, 13, 16; 12 / 16 | PASS |
| Asset list category filter (`list-category-filter`) | search-filter | n/a | 2000 | 5 | 422.8, 422.84, 435.31, 435.69, 440.92 | 435.31 | 440.92 | 422.8 | 440.92 | apiMs: 9, 9, 10, 10, 11; 10 / 11 | PASS |
| Asset list status filter (`list-status-filter`) | search-filter | n/a | 2000 | 5 | 406.57, 406.77, 421.88, 436.04, 454.91 | 421.88 | 454.91 | 406.57 | 454.91 | apiMs: 7, 8, 8, 10, 10; 8 / 10 | PASS |
| Asset list registration-date range (both bounds) (`list-date-range`) | search-filter | n/a | 2000 | 5 | 220.03, 221.04, 235.77, 240.52, 249.78 | 235.77 | 249.78 | 220.03 | 249.78 | apiMs: 9, 12, 12, 13, 14; 12 / 14 | PASS |
| Asset list registration-date from-only (`list-date-from-only`) | search-filter | n/a | 2000 | 5 | 109.14, 116.59, 123.12, 124.78, 129.93 | 123.12 | 129.93 | 109.14 | 129.93 | apiMs: 7, 8, 8, 8, 9; 8 / 9 | PASS |
| Asset list registration-date to-only (`list-date-to-only`) | search-filter | n/a | 2000 | 5 | 124.33, 124.43, 124.69, 126.46, 141.54 | 124.69 | 141.54 | 124.33 | 141.54 | apiMs: 8, 8, 8, 9, 21; 8 / 21 | PASS |
| Asset list combined search + category + status + date range (`list-combined-filters`) | search-filter | n/a | 2000 | 5 | 1752.53, 1800.04, 1803.69, 1814.47, 1830.16 | 1803.69 | 1830.16 | 1752.53 | 1830.16 | apiMs: 13, 13, 16, 17, 17; 16 / 17 | PASS |
| Asset list clear filters (`list-clear-filters`) | search-filter | n/a | 2000 | 5 | 140.66, 140.68, 140.69, 141.72, 156.39 | 140.69 | 156.39 | 140.66 | 156.39 | apiMs: 8, 9, 13, 13, 15; 13 / 15 | PASS |
| Map search by name (Arabic normalization) (`map-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 502.89, 505.44, 513.72, 517.16, 529.73 | 513.72 | 529.73 | 502.89 | 529.73 | apiMs: 61, 62, 62, 62, 68; 62 / 68 | PASS |
| Map status filter (markers updated, no pagination cap) (`map-status-filter`) | search-filter | n/a | 2000 | 5 | 452.42, 452.97, 468.5, 470.66, 471.18 | 468.5 | 471.18 | 452.42 | 471.18 | apiMs: 18, 19, 20, 21, 22; 20 / 22 | PASS |
| Accounts list next page (`accounts-next-page`) | search-filter | n/a | 2000 | 5 | 139.34, 140.01, 140.17, 140.85, 141.74 | 140.17 | 141.74 | 139.34 | 141.74 | apiMs: 8, 8, 9, 9, 9; 9 / 9 | PASS |

## Pass/fail summary

All 21 measured scenarios passed their thresholds with clean requests and no console errors.

## Raw measurement issues

No repetition recorded console errors, page errors, failed requests, or unexpected external non-tile requests.
