# TASK-041: Self-host the IBM Plex font files so page rendering no longer waits on an external stylesheet

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [DS-010](../design-system/README.md#ds-010), [DS-021](../design-system/README.md#ds-021), [typography.md](../design-system/typography.md), TEST-CONDITIONS
- **Touches:** frontend/index.html, frontend/public/fonts, frontend/src/styles/fonts.css, frontend/src/styles/fonts.test.ts, frontend/src/main.tsx
- **Thread:** None
- **Issue:** [#147](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/147)

## What

Serve the IBM Plex Sans Arabic, IBM Plex Sans, and IBM Plex Mono woff2 subsets from the frontend build itself and remove the render-blocking Google Fonts stylesheet from `frontend/index.html`, preserving the approved font families, weights, and fallbacks.

**Out of scope:** Changing the font families, weights, type scale, line heights, colors, or any screen layout; changing the app code or the [TASK-023](TASK-023-test-harness-and-measurement.md) thresholds; adding a font-loading service worker or a production CDN.

## Why

[DS-021](../design-system/README.md#ds-021) already records self-hosted woff2 subsets as an allowed improvement, and [typography.md](../design-system/typography.md) says page-load measurements must distinguish warm from cold fonts. The [TASK-023](TASK-023-test-harness-and-measurement.md) checkpoint measured cold dashboard loads at median 3065.6 ms / p95 4898.99 ms against the [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) 3000 ms target; the `fonts.googleapis.com` CSS alone took 1927-2775 ms and delayed `DOMContentLoaded` and first content. [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) requires the trial to meet the page-load target on the documented dataset, so the external render-blocking dependency is routed to this Fix task by the technical owner's written answer.

## How

1. In `frontend/src/styles/fonts.test.ts`, add a regression test that reads `frontend/index.html`, `frontend/src/styles/fonts.css`, and `frontend/public/fonts`, asserting that the document no longer references `fonts.googleapis.com` or `fonts.gstatic.com`, that `@font-face` blocks cover IBM Plex Sans Arabic, IBM Plex Sans, and IBM Plex Mono at weights 400, 500, 600, and 700, and that every referenced local font file exists; run the test and confirm it fails for the reported reason before changing the app.
2. Download the IBM Plex woff2 subsets for the three families at weights 400, 500, 600, and 700 (Arabic, Latin, and Latin Extended subsets where the family provides them) from the Google Fonts CSS already used by the prototype, storing them under `frontend/public/fonts/` with stable file names and keeping the SIL Open Font License notice with them.
3. Create `frontend/src/styles/fonts.css` with the matching `@font-face` declarations (local `/fonts/...` sources, `font-display: swap`, original `unicode-range` values) and import it from `frontend/src/main.tsx` before the token styles so `--font-ar`, `--font-en`, and `--font-mono` keep resolving to the same families.
4. Remove the Google Fonts `preconnect` and stylesheet links from `frontend/index.html`, keeping the favicon, viewport, title, and root markup unchanged.
5. Run the font regression test, the frontend unit suite, type check, lint, format check, and production build; rebuild the isolated production dist with `VITE_TILE_URL`/`VITE_TILE_ATTRIBUTION`, reload the production frontend server, and verify a fresh browser context requests only local font assets, renders the IBM Plex families, and records zero external font requests.
6. Rerun the [TASK-023](TASK-023-test-harness-and-measurement.md) performance scenarios that cover cold page loads and the affected screens on the clean reseeded dataset; record the actual raw values in the checkpoint evidence. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the built frontend in a fresh browser context, **When** the dashboard, asset list, and map load, **Then** no request is made to `fonts.googleapis.com` or `fonts.gstatic.com` and the IBM Plex Sans Arabic, IBM Plex Sans, and IBM Plex Mono faces used by the screens are served from the same origin.
- **Given** the font regression test, **When** `frontend/src/styles/fonts.test.ts` runs, **Then** it proves the external font links are absent, the local `@font-face` weights and families are complete, and every referenced font file exists under `frontend/public/fonts/`.
- **Given** the approved typography and RTL rules, **When** Arabic and English screens render after the change, **Then** the font families, weights, fallbacks, line heights, and text layout remain the same as before, including Arabic RTL labels and Western asset numbers.
- **Given** the clean trial dataset, **When** the [TASK-023](TASK-023-test-harness-and-measurement.md) cold dashboard page-load scenario is rerun, **Then** median and p95 are at or below 3000 ms and the secondary network-completion measure is also at or below 3000 ms.
- **Given** the frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the render-blocking external Google Fonts dependency found by [TASK-023](TASK-023-test-harness-and-measurement.md) be routed as a Fix task before continuing [TASK-023](TASK-023-test-harness-and-measurement.md)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create and implement a Fix task that self-hosts the IBM Plex fonts, then rerun [TASK-023](TASK-023-test-harness-and-measurement.md) | yes | yes |
| B | Record the failure and leave the external font dependency unchanged | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-perf-fixes.md)).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-19
- **Finished:** 2026-12-19
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/styles/fonts.test.ts | Created | Regression test: no external font hosts, all three families at weights 400/500/600/700, every local font file exists, fonts imported before tokens (How step 1) |
| frontend/public/fonts/*.woff2 | Created (26 files, 585 KB) | IBM Plex Sans Arabic arabic/latin/latin-ext 400-700 (12 files), IBM Plex Sans latin/latin-ext variable files referenced by 400-700 (2 files), IBM Plex Mono latin/latin-ext 400-700 (12 files) (How step 2) |
| frontend/public/fonts/LICENSE.txt | Created | SIL Open Font License 1.1 notice from the IBM Plex repository (How step 2) |
| frontend/src/styles/fonts.css | Created | Local `@font-face` declarations with `font-display: swap` and the original `unicode-range` values (How step 3) |
| frontend/src/main.tsx | Modified | Imports `./styles/fonts.css` before `./styles/theme.css` (How step 3) |
| frontend/index.html | Modified | Removed the Google Fonts `preconnect` and stylesheet links; favicon, viewport, title, and root unchanged (How step 4) |
| backend/test/performance/run.ts | Modified | Removed `fonts.googleapis.com` / `fonts.gstatic.com` from the allowed external hosts and updated the summary wording, since fonts are now self-hosted ([TASK-023](TASK-023-test-harness-and-measurement.md) harness, How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the built frontend in a fresh browser context, When the dashboard, asset list, and map load, Then no request goes to `fonts.googleapis.com` or `fonts.gstatic.com` and IBM Plex faces are same-origin | Playwright probe on rebuilt production dist (Arabic and English): 0 external requests; Arabic loaded 8 local `ibm-plex-sans-arabic-*` woff2 files, English loaded local `ibm-plex-sans-latin-var.woff2`; body font family unchanged (`"IBM Plex Sans Arabic", "IBM Plex Sans", "Segoe UI", Tahoma, sans-serif` / `"IBM Plex Sans", "Segoe UI", Tahoma, sans-serif`) | Pass |
| 2 | Given the font regression test, When `fonts.test.ts` runs, Then external links are absent, local weights/families are complete, and every referenced file exists | `yarn --cwd frontend vitest run src/styles/fonts.test.ts`: failed first with ENOENT for missing `fonts.css`, then 4 passed after the change | Pass |
| 3 | Given approved typography and RTL rules, When Arabic and English screens render, Then families, weights, fallbacks, line heights, and text layout remain the same | `theme.test.ts` + full frontend suite (74 files, 599 tests) passed; probe confirmed `lang=ar dir=rtl` with weights 400/500/600/700 loaded for `IBM Plex Sans Arabic` and `lang=en dir=ltr` with 400/500/600/700 for `IBM Plex Sans`; no token or layout files changed | Pass |
| 4 | Given the clean trial dataset, When the cold dashboard page-load scenario is rerun, Then median and p95 (primary and network completion) are at or below 3000 ms | `yarn test:perf` 2026-12-19 run: `page-load-dashboard-cold` raw 268.26, 285.93, 296.57, 297.06, 303.12 ms, median 296.57 / p95 303.12 ms; networkCompleteMs median 357.42 / p95 374.03 ms; all 21 scenarios PASS with 0 console errors, 0 failed requests, 0 external requests (`docs/testing/evidence/2026-12-19/performance/summary.md`) | Pass |
| 5 | Given the frontend unit suite, type check, lint, format check, and production build, When they run, Then all pass | `yarn --cwd frontend test` (74 files, 599 tests), `typecheck`, `lint`, `format:check`, `build` all passed; isolated `vite build` with tile env rebuilt and served | Pass |

Commands run: `yarn --cwd frontend vitest run src/styles/fonts.test.ts` (fail first, then 4 passed); `yarn --cwd frontend test` : 74 files, 599 tests passed; `yarn --cwd frontend typecheck` / `lint` / `format:check` / `build` : passed; `yarn --cwd backend typecheck` / `lint` / `format:check` : passed; isolated `yarn --cwd frontend vite build --outDir <temp>/gw-frontend-dist --emptyOutDir` with `VITE_TILE_URL`/`VITE_TILE_ATTRIBUTION` : passed; Playwright font probe : 0 external requests, local fonts loaded; `yarn test:perf` : 21/21 scenarios passed.

### Deviations
- The IBM Plex Sans latin and latin-ext files returned by Google Fonts are identical across weights 400-700 (same hash), so they are stored once as `ibm-plex-sans-latin-var.woff2` / `ibm-plex-sans-latin-ext-var.woff2` and referenced by the four weight-specific `@font-face` blocks; the Arabic and Mono weights differ and are stored per weight. 26 files instead of 28; families, weights, and unicode ranges are unchanged.
- `frontend/src/main.tsx` was added to Touches because How step 3 requires importing `fonts.css` there. The [TASK-023](TASK-023-test-harness-and-measurement.md) harness allowed-host list was updated in `backend/test/performance/run.ts` so unexpected external hosts now fail the run.

### Follow-ups
- `SDD/design-system/typography.md` still describes loading the fonts from the Google Fonts CDN; wording should be updated by `task-planner` to record the self-hosted implementation ([DS-021](../design-system/README.md#ds-021) allows it as an optional improvement).
