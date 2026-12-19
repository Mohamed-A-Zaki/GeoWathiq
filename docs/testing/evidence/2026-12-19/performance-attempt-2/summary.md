# Performance evidence (TASK-023)

Generated: 2026-12-19T16:14:44.539Z | Operator: Lenovo | Commit: `3da227cf3750fbe83e665197d248264b55001f75` (baseline/v2, working tree dirty)

## Environment

| Item | Actual value |
|---|---|
| Machine | DESKTOP-J6V68CM |
| CPU | 13th Gen Intel(R) Core(TM) i7-13620H (16 logical cores) |
| RAM | 15.7 GiB total, 4.8 GiB free at capture |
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
| Dashboard home load (/) (`page-load-dashboard-cold`) | page-load | cold | 3000 | 5 | 2283.52, 3040.73, 3065.6, 3811.14, 4898.99 | 3065.6 | 4898.99 | 2283.52 | 4898.99 | networkCompleteMs: 3821.13, 5270.21, 5715.5, 5786.67, 6956.9; 5715.5 / 6956.9 | FAIL |
| Dashboard home load (/) (`page-load-dashboard-warm`) | page-load | warm | 3000 | 5 | 399.58, 474.85, 577.54, 1349.65, 1658.38 | 577.54 | 1658.38 | 399.58 | 1658.38 | networkCompleteMs: 564.43, 595.06, 643.22, 1903.4, 2746.72; 643.22 / 2746.72 | PASS |
| Asset list load (/assets) (`page-load-assets-cold`) | page-load | cold | 3000 | 5 | 1032.09, 1036.69, 1146.49, 1308.54, 1363.48 | 1146.49 | 1363.48 | 1032.09 | 1363.48 | networkCompleteMs: 1234.17, 1246.1, 1474.13, 1537.38, 1609.72; 1474.13 / 1609.72 | PASS |
| Asset list load (/assets) (`page-load-assets-warm`) | page-load | warm | 3000 | 5 | 545.08, 567.25, 649.49, 703.18, 1673.52 | 649.49 | 1673.52 | 545.08 | 1673.52 | networkCompleteMs: 608.88, 626.45, 707.91, 768.61, 1729.76; 707.91 / 1729.76 | PASS |
| Map load (/map) (`page-load-map-cold`) | page-load | cold | 3000 | 5 | 1760.87, 1775.59, 2082.53, 2342.87, 2347.65 | 2082.53 | 2347.65 | 1760.87 | 2347.65 | networkCompleteMs: 1830.7, 1842.86, 2150.48, 2407.36, 2446.43; 2150.48 / 2446.43 | PASS |
| Map load (/map) (`page-load-map-warm`) | page-load | warm | 3000 | 5 | 1607.93, 1704.19, 1704.71, 1735.25, 1796.46 | 1704.71 | 1796.46 | 1607.93 | 1796.46 | networkCompleteMs: 1672.66, 1766.1, 1775.63, 1795.31, 1863.39; 1775.63 / 1863.39 | PASS |
| Accounts list page navigation (/accounts) (`page-load-accounts-warm`) | page-load | warm | 2000 | 5 | 510, 532.4, 598.82, 726.57, 767.32 | 598.82 | 767.32 | 510 | 767.32 | networkCompleteMs: 580.58, 638.33, 656.65, 784.64, 832.01; 656.65 / 832.01 | PASS |
| Categories list page navigation (/categories) (`page-load-categories-warm`) | page-load | warm | 2000 | 5 | 335.01, 394.03, 465.36, 515.61, 575.09 | 465.36 | 575.09 | 335.01 | 575.09 | networkCompleteMs: 454.48, 529.33, 575.88, 640.34, 685.83; 575.88 / 685.83 | PASS |
| Asset list search by name (Arabic normalization, relevance order) (`list-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 641.2, 656.65, 656.92, 670.13, 873.95 | 656.92 | 873.95 | 641.2 | 873.95 | apiMs: 175, 181, 184, 190, 317; 184 / 317 | PASS |
| Asset list search by asset number (`list-search-asset-number`) | search-filter | n/a | 2000 | 5 | 468.22, 469.45, 469.6, 506.46, 514.35 | 469.6 | 514.35 | 468.22 | 514.35 | apiMs: 22, 22, 31, 34, 37; 31 / 37 | PASS |
| Asset list search with no matches (empty state) (`list-search-empty`) | search-filter | n/a | 2000 | 5 | 437.15, 451.19, 454.81, 455.62, 545.65 | 454.81 | 545.65 | 437.15 | 545.65 | apiMs: 13, 15, 17, 17, 29; 17 / 29 | PASS |
| Asset list category filter (`list-category-filter`) | search-filter | n/a | 2000 | 5 | 421.02, 434.56, 467.28, 531.24, 643.89 | 467.28 | 643.89 | 421.02 | 643.89 | apiMs: 8, 13, 15, 24, 32; 15 / 32 | PASS |
| Asset list status filter (`list-status-filter`) | search-filter | n/a | 2000 | 5 | 483.9, 499.63, 515.57, 528.86, 543.43 | 515.57 | 543.43 | 483.9 | 543.43 | apiMs: 14, 14, 15, 15, 18; 15 / 18 | PASS |
| Asset list registration-date range (both bounds) (`list-date-range`) | search-filter | n/a | 2000 | 5 | 217.06, 281.42, 313.32, 328.59, 342.8 | 313.32 | 342.8 | 217.06 | 342.8 | apiMs: 9, 13, 14, 18, 18; 14 / 18 | PASS |
| Asset list registration-date from-only (`list-date-from-only`) | search-filter | n/a | 2000 | 5 | 108.69, 124.38, 141.05, 155.62, 172.2 | 141.05 | 172.2 | 108.69 | 172.2 | apiMs: 8, 11, 11, 11, 12; 11 / 12 | PASS |
| Asset list registration-date to-only (`list-date-to-only`) | search-filter | n/a | 2000 | 5 | 156.41, 169.72, 170.09, 172.04, 228.47 | 170.09 | 228.47 | 156.41 | 228.47 | apiMs: 13, 14, 14, 14, 33; 14 / 33 | PASS |
| Asset list combined search + category + status + date range (`list-combined-filters`) | search-filter | n/a | 2000 | 5 | 1942.08, 1971.85, 1984.5, 2010.89, 2034.77 | 1984.5 | 2034.77 | 1942.08 | 2034.77 | apiMs: 18, 19, 25, 25, 26; 25 / 26 | FAIL |
| Asset list clear filters (`list-clear-filters`) | search-filter | n/a | 2000 | 5 | 170.33, 190.04, 201.67, 205.4, 220.15 | 201.67 | 220.15 | 170.33 | 220.15 | apiMs: 12, 15, 16, 16, 19; 16 / 19 | PASS |
| Map search by name (Arabic normalization) (`map-search-arabic-normalized`) | search-filter | n/a | 2000 | 5 | 452.17, 564.89, 577.29, 593.91, 624.75 | 577.29 | 624.75 | 452.17 | 624.75 | apiMs: 37, 70, 76, 79, 101; 76 / 101 | PASS |
| Map status filter (markers updated, no pagination cap) (`map-status-filter`) | search-filter | n/a | 2000 | 5 | 392.13, 467.83, 530.67, 578.86, 690.93 | 530.67 | 690.93 | 392.13 | 690.93 | apiMs: 13, 31, 31, 35, 39; 31 / 39 | PASS |
| Accounts list next page (`accounts-next-page`) | search-filter | n/a | 2000 | 5 | 186.63, 204.05, 219.36, 230.24, 250.43 | 219.36 | 250.43 | 186.63 | 250.43 | apiMs: 13, 16, 16, 17, 29; 16 / 29 | PASS |

## Pass/fail summary

**2 of 21 scenarios failed** and require triage:

- `page-load-dashboard-cold`: median 3065.6 ms / p95 4898.99 ms (target 3000 ms); clean reps: no.
- `list-combined-filters`: median 1984.5 ms / p95 2034.77 ms (target 2000 ms); clean reps: no.

## Raw measurement issues

- `page-load-dashboard-cold` rep 1: duration 3811.14 ms, secondary 5786.67 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-dashboard-cold` rep 2: duration 4898.99 ms, secondary 6956.9 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-dashboard-cold` rep 3: duration 3065.6 ms, secondary 5715.5 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-dashboard-cold` rep 4: duration 3040.73 ms, secondary 5270.21 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `page-load-dashboard-cold` rep 5: duration 2283.52 ms, secondary 3821.13 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `list-combined-filters` rep 2: duration 2034.77 ms, secondary 19 ms, console errors 0, page errors 0, failed requests none, external requests none.
- `list-combined-filters` rep 5: duration 2010.89 ms, secondary 25 ms, console errors 0, page errors 0, failed requests none, external requests none.
