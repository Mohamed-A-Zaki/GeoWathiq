# Performance evidence (TASK-023)

Generated: 2026-12-19T16:40:15.205Z | Operator: Lenovo | Commit: `3da227cf3750fbe83e665197d248264b55001f75` (baseline/v2, working tree dirty)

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
| Expected external hosts | None (fonts are self-hosted; map tiles are mocked) |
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
- Pass rule: median and p95 of the primary duration and of the secondary measure (network completion for page loads, API response for search/filter) are at or below the target, and every repetition has zero console errors, page errors, failed requests, and unexpected external non-tile requests. Fonts are self-hosted, so any non-local host besides mocked map tiles fails the repetition; `allowedExternalRequests` remains in `raw.json`/`raw.csv` and is empty when no allowed external host is configured.

## Results

| Scenario | Kind | Cache | Target ms | Reps | Raw ms (sorted) | Median ms | p95 ms | Min ms | Max ms | Secondary (label: raw; median / p95) | Pass |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dashboard home load (/) (`page-load-dashboard-cold`) | page-load | cold | 3000 | 5 | 268.26, 285.93, 296.57, 297.06, 303.12 | 296.57 | 303.12 | 268.26 | 303.12 | networkCompleteMs: 326.48, 350.56, 357.42, 365.34, 374.03; 357.42 / 374.03 | PASS |
| Dashboard home load (/) (`page-load-dashboard-warm`) | page-load | warm | 3000 | 5 | 157.82, 160.95, 174.24, 189.25, 190.55 | 174.24 | 190.55 | 157.82 | 190.55 | networkCompleteMs: 218.25, 219.41, 233.34, 250.01, 251.17; 233.34 / 251.17 | PASS |
| Asset list load (/assets) (`page-load-assets-cold`) | page-load | cold | 3000 | 5 | 297.11, 297.14, 303.67, 305.94, 384.65 | 303.67 | 384.65 | 297.11 | 384.65 | networkCompleteMs: 357.5, 364.54, 366.7, 368.11, 452.91; 366.7 / 452.91 | PASS |
| Asset list load (/assets) (`page-load-assets-warm`) | page-load | warm | 3000 | 5 | 182.29, 187.02, 190.33, 200.33, 220.63 | 190.33 | 220.63 | 182.29 | 220.63 | networkCompleteMs: 250.23, 250.83, 251.55, 264.33, 281.12; 251.55 / 281.12 | PASS |
| Map load (/map) (`page-load-map-cold`) | page-load | cold | 3000 | 5 | 558.31, 568.45, 599.06, 607.89, 630.34 | 599.06 | 630.34 | 558.31 | 630.34 | networkCompleteMs: 618.56, 627.17, 661.89, 677.82, 700.07; 661.89 / 700.07 | PASS |
| Map load (/map) (`page-load-map-warm`) | page-load | warm | 3000 | 5 | 411.34, 423.77, 428.15, 431.64, 433.07 | 428.15 | 433.07 | 411.34 | 433.07 | networkCompleteMs: 470.94, 483.49, 486.22, 502.66, 503.14; 486.22 / 503.14 | PASS |
| Accounts list page navigation (/accounts) (`page-load-accounts-warm`) | page-load | warm | 2000 | 5 | 158.05, 166.64, 169.29, 175.13, 184.93 | 169.29 | 184.93 | 158.05 | 184.93 | networkCompleteMs: 221.38, 233.23, 234.76, 235.23, 249.45; 234.76 / 249.45 | PASS |
| Categories list page navigation (/categories) (`page-load-categories-warm`) | page-load | warm | 2000 | 5 | 153.24, 158.31, 164.28, 174.04, 190.82 | 164.28 | 190.82 | 153.24 | 190.82 | networkCompleteMs: 219.81, 221.56, 235.18, 235.26, 250.07; 235.18 / 250.07 | PASS |
| Asset list search by name (Arabic normalization, relevance order) (`list-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 420.24, 421.07, 421.16, 437.34, 469.36 | 421.16 | 469.36 | 420.24 | 469.36 | apiMs: 151, 153, 156, 164, 171; 156 / 171 | PASS |
| Asset list search by asset number (`list-search-asset-number`) | search-filter | n/a | 2000 | 5 | 266.74, 267.19, 280.12, 281.85, 299.86 | 280.12 | 299.86 | 266.74 | 299.86 | apiMs: 9, 12, 13, 15, 23; 13 / 23 | PASS |
| Asset list search with no matches (empty state) (`list-search-empty`) | search-filter | n/a | 2000 | 5 | 250.12, 250.86, 265.16, 268.05, 282.98 | 265.16 | 282.98 | 250.12 | 282.98 | apiMs: 7, 7, 7, 15, 16; 7 / 16 | PASS |
| Asset list category filter (`list-category-filter`) | search-filter | n/a | 2000 | 5 | 393.46, 420.53, 422.66, 440.32, 440.5 | 422.66 | 440.5 | 393.46 | 440.5 | apiMs: 8, 8, 9, 10, 10; 9 / 10 | PASS |
| Asset list status filter (`list-status-filter`) | search-filter | n/a | 2000 | 5 | 408.52, 421.63, 437.75, 439.62, 454.76 | 437.75 | 454.76 | 408.52 | 454.76 | apiMs: 8, 8, 8, 10, 13; 8 / 13 | PASS |
| Asset list registration-date range (both bounds) (`list-date-range`) | search-filter | n/a | 2000 | 5 | 233.45, 249.81, 251.69, 251.88, 265.33 | 251.69 | 265.33 | 233.45 | 265.33 | apiMs: 10, 12, 14, 14, 15; 14 / 15 | PASS |
| Asset list registration-date from-only (`list-date-from-only`) | search-filter | n/a | 2000 | 5 | 110.66, 122.14, 124.31, 124.72, 125.42 | 124.31 | 125.42 | 110.66 | 125.42 | apiMs: 8, 8, 8, 8, 9; 8 / 9 | PASS |
| Asset list registration-date to-only (`list-date-to-only`) | search-filter | n/a | 2000 | 5 | 123.43, 124, 124.35, 124.64, 125.51 | 124.35 | 125.51 | 123.43 | 125.51 | apiMs: 8, 8, 8, 9, 9; 8 / 9 | PASS |
| Asset list combined search + category + status + date range (`list-combined-filters`) | search-filter | n/a | 2000 | 5 | 1606.88, 1653.19, 1654.25, 1658.06, 1668.26 | 1654.25 | 1668.26 | 1606.88 | 1668.26 | apiMs: 14, 15, 16, 18, 20; 16 / 20 | PASS |
| Asset list clear filters (`list-clear-filters`) | search-filter | n/a | 2000 | 5 | 139.35, 139.37, 139.87, 141.13, 156.26 | 139.87 | 156.26 | 139.35 | 156.26 | apiMs: 10, 10, 11, 11, 12; 11 / 12 | PASS |
| Map search by name (Arabic normalization) (`map-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 328.82, 363.27, 373.51, 373.7, 374.8 | 373.51 | 374.8 | 328.82 | 374.8 | apiMs: 60, 62, 64, 66, 71; 64 / 71 | PASS |
| Map status filter (markers updated, no pagination cap) (`map-status-filter`) | search-filter | n/a | 2000 | 5 | 452.64, 466.93, 467.16, 470.64, 483.57 | 467.16 | 483.57 | 452.64 | 483.57 | apiMs: 17, 19, 19, 20, 22; 19 / 22 | PASS |
| Accounts list next page (`accounts-next-page`) | search-filter | n/a | 2000 | 5 | 138.66, 140.07, 140.48, 141.04, 141.17 | 140.48 | 141.17 | 138.66 | 141.17 | apiMs: 7, 8, 8, 8, 8; 8 / 8 | PASS |

## Pass/fail summary

All 21 measured scenarios passed their thresholds with clean requests and no console errors.

## Raw measurement issues

No repetition recorded console errors, page errors, failed requests, or unexpected external non-tile requests.
