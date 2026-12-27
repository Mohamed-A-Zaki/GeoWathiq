# TASK-113: Align stale E2E specs and performance harness with the current implemented contracts

- **Status:** Superseded by [TASK-114](TASK-114-remove-all-testing-tooling-and-evidence.md)
- **Date:** 2026-12-27
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-046](TASK-046-custom-date-picker.md), [TASK-055](TASK-055-asset-details-view-page.md), [TASK-097](TASK-097-shell-main-scroll-range-fix.md)
- **Blocked by:** None
- **Sources:** [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-041](../design-system/README.md#ds-041), [answer](../open-questions/ANSWERS-2026-12-27-test-harness-alignment.md)
- **Touches:** e2e/auth.spec.ts, e2e/assets-search.spec.ts, e2e/shell-scroll.spec.ts, e2e/assistant.spec.ts, backend/test/performance/run.ts
- **Thread:** None
- **Issue:** [#222](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/222)

## What

Align four stale Playwright specs and the performance harness with the current implemented asset-details route, custom date picker, and cross-browser focus/scrollbar behavior so the full quality checkpoint passes on all supported browsers.

**Out of scope:** Any change to application code, behavior, styles, tokens, routes, API contracts, database schema, or decided specs; changing [TASK-112](TASK-112-management-list-regression-checks.md) files (`e2e/users.spec.ts`, `e2e/categories.spec.ts`, `e2e/fixtures/`); weakening assertions or performance thresholds; adding new product coverage beyond aligning existing expectations with the approved contracts.

## Why

The [TASK-112](TASK-112-management-list-regression-checks.md) checkpoint found the full [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) matrix failing only in unchanged test and harness files: `e2e/auth.spec.ts` still expects the pre-[TASK-055](TASK-055-asset-details-view-page.md) direct map navigation for the viewer `View details` action; `e2e/assets-search.spec.ts` and `backend/test/performance/run.ts` call `.fill()` on the custom date picker's buttons instead of selecting a day in its popover ([DS-041](../design-system/README.md#ds-041), [TASK-046](TASK-046-custom-date-picker.md)); `e2e/shell-scroll.spec.ts` asserts only Firefox's unreliable computed `scrollbar-width` instead of the applied CSSOM rule; and `e2e/assistant.spec.ts` assumes WebKit Tab reaches links, unlike the precedent already handled in `e2e/a11y-manual.spec.ts`. Without this task the feature checkpoint cannot complete on the supported browser matrix ([PRD-041](../prds/PRD-041-supported-browsers.md)). The owner chose option A in writing on 2026-12-27 ([answer](../open-questions/ANSWERS-2026-12-27-test-harness-alignment.md)).

## How

1. In `e2e/auth.spec.ts`, update the viewer read-only flow: after clicking `View details`, assert the standalone details page opens and click the `View on map` link before asserting the `/map?asset=...` URL and the map details panel; keep the remaining read-only assertions unchanged.
2. In `e2e/assets-search.spec.ts`, add a `pickDate(page, label, value)` helper that opens the shared date picker by its field label, reads the focused day button's month/year in the `Choose a date` dialog, navigates months with `PageUp`/`PageDown` (`cell.press`), and clicks the day label (`D/M/YYYY`); replace the four `.fill()` calls on `Registration from` and `Registration to` with `pickDate` while keeping the date-range validity assertions unchanged.
3. In `backend/test/performance/run.ts`, add the same `pickDate` helper and replace the six `.fill()` calls on `Registration from` / `Registration to` in `list-date-range`, `list-date-from-only`, `list-date-to-only`, and `list-combined-filters` with it; keep scenario IDs, labels, expected totals, thresholds, and output format unchanged.
4. In `e2e/shell-scroll.spec.ts`, extend the main-scroll measurement with `declaredThinScrollbar` computed by recursively walking `document.styleSheets` CSSOM rules (including CSS grouping rules such as `@layer`) for a style rule matching `main` whose `style.scrollbarWidth` is `thin`; where `supportsThinScrollbar` is true, assert `declaredThinScrollbar` is `true` and allow computed `scrollbarWidth` to be `thin`, or `none` for the Playwright Firefox computed-style quirk; preserve every layout, padding, and scroll-range assertion.
5. In `e2e/assistant.spec.ts`, update the keyboard-navigation test to mirror `e2e/a11y-manual.spec.ts`: detect WebKit via `page.context().browser()?.browserType().name() === 'webkit'`, focus `nav a[href="/assistant"]` directly in WebKit (Safari's default Tab skips links without `tabindex`), keep `tabUntilFocused` for Chromium, Edge, and Firefox, then assert focus, visible focus, and Enter navigation to the assistant page unchanged.
6. Run targeted Playwright runs for the four specs across Chromium, Edge, Firefox, and WebKit, then the full E2E matrix and performance harness against the isolated performance stack; run typecheck, ESLint, and Prettier on the touched files. Record the [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) row, commands, results, and evidence in the Implementation record, then run `sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the viewer read-only auth E2E flow, **When** `View details` is activated, **Then** the spec follows the `/assets/:id` details page and the `View on map` link to `/map?asset=...` with the map details panel visible, and passes on Chromium, Edge, Firefox, and WebKit.
- **Given** the custom date picker in `e2e/assets-search.spec.ts` and `backend/test/performance/run.ts`, **When** a registration date bound is set, **Then** the date is chosen through the `Choose a date` popover without `.fill()` on buttons, and the asset search spec plus all 21 performance scenarios pass with unchanged assertions, expected totals, and thresholds.
- **Given** the shell main-scroll spec on all four browsers, **When** the thin scrollbar check runs, **Then** it asserts a CSSOM rule matching `main` with `scrollbar-width: thin` wherever `CSS.supports('scrollbar-width', 'thin')` is true (accepting computed `thin`, or Playwright Firefox's computed `none`), while every existing layout, padding, and scroll assertion still passes.
- **Given** the assistant keyboard-navigation spec, **When** it runs on WebKit, **Then** it focuses the sidebar assistant link directly and still asserts visible focus and Enter navigation; **When** it runs on Chromium, Edge, and Firefox, **Then** it reaches the link with Tab first and passes on all four browsers.
- **Given** no application code changes, **When** verification finishes, **Then** the four browser projects pass the full E2E matrix (164 tests), the accessibility scans report 0 violations, the performance harness reports 21/21 scenarios passing, touched files pass typecheck/lint/format, and `sdd_check.py check` reports 0 errors.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the four pre-existing failures in test and harness files outside the [TASK-112](TASK-112-management-list-regression-checks.md) scope be handled?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create a separate Fix task through `task-planner` with limited test/harness-only fixes (no application behavior change), implement it, then finish [TASK-112](TASK-112-management-list-regression-checks.md) and close [FEAT-006](../features/FEAT-006-account-category-search.md) | ✅ | ✅ |
| B | Expand [TASK-112](TASK-112-management-list-regression-checks.md) scope with a recorded deviation allowing the limited test/harness edits directly | | |
| C | Record them as follow-ups and keep [TASK-112](TASK-112-management-list-regression-checks.md) In progress until routing is resolved | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the owner on 2026-12-27 in the project chat ("A) مهمة Fix مستقلة (موصى بيه)"), recorded in [ANSWERS-2026-12-27-test-harness-alignment.md](../open-questions/ANSWERS-2026-12-27-test-harness-alignment.md). The task is numbered TASK-113 because it follows [TASK-112](TASK-112-management-list-regression-checks.md).

## Spec changes

None. The failures are stale test/harness expectations against already-approved contracts ([PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-041](../design-system/README.md#ds-041), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)); no decided spec was edited.

- 2026-12-27 supersession: the technical owner's written directive recorded in [ANSWERS-2026-12-27-remove-all-testing.md](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md) approved [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) (superseding [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), and [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md)), [PRD-073](../prds/PRD-073-supported-browsers.md) (superseding [PRD-041](../prds/PRD-041-supported-browsers.md)), and [ARCH-077](../ARCHITECTURE.md#arch-077) to [ARCH-081](../ARCHITECTURE.md#arch-081). This task's deliverables (`e2e/` specs and `backend/test/performance/run.ts`) are removed by [TASK-114](TASK-114-remove-all-testing-tooling-and-evidence.md); its Done history is preserved below.

## Implementation record

- **Started:** 2026-12-27
- **Finished:** 2026-12-27
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/auth.spec.ts | Modified | Viewer `View details` now follows the asset details page and clicks `View on map` before asserting `/map?asset=...` (How 1) |
| e2e/assets-search.spec.ts | Modified | Added `pickDate` helper opening the `Choose a date` dialog and navigating months; replaced four date `.fill()` calls (How 2) |
| e2e/shell-scroll.spec.ts | Modified | Added `declaredThinScrollbar` CSSOM walk (including grouping rules) and asserts the applied thin rule while allowing Playwright Firefox's computed `none` (How 4) |
| e2e/assistant.spec.ts | Modified | WebKit focuses the assistant sidebar link directly while other browsers Tab to it; also fixed the racy sidebar active-background assertion (How 5 and Deviations) |
| backend/test/performance/run.ts | Modified | Added the same `pickDate` helper and replaced six date `.fill()` calls in the four list date scenarios (How 3) |

No application, style, token, route, API, schema, spec, or [TASK-112](TASK-112-management-list-regression-checks.md)-owned file was changed.

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Viewer read-only flow follows the details page and `View on map` link to `/map?asset=...` with the map details panel visible on all four browsers. | `e2e/auth.spec.ts > viewer read-only navigation, shared dashboard/assets/map, and not-authorized...` in the full matrix on Chromium, Edge, Firefox, WebKit | Pass |
| 2 | Registration date bounds are chosen through the `Choose a date` popover in the asset search spec and performance harness; assertions, totals, and thresholds are unchanged. | `e2e/assets-search.spec.ts` in the full matrix; performance harness run on the final tree: 21 scenarios, 0 failed, all PASS; `list-combined-filters` median 1903.27 ms, p95 1917.8 ms against the 2000 ms target, API p95 34 ms | Pass |
| 3 | Thin scrollbar check asserts a matching CSSOM `scrollbar-width: thin` rule where supported (computed `thin`, or Firefox computed `none`) and all layout/scroll assertions pass. | `e2e/shell-scroll.spec.ts` in the full matrix on all four browsers | Pass |
| 4 | Assistant keyboard-navigation spec focuses the sidebar link directly on WebKit and via Tab elsewhere, asserts visible focus and Enter navigation, and passes on all four browsers. | `e2e/assistant.spec.ts` in the full matrix; Edge sidebar regression repeat 10/10 | Pass |
| 5 | No application code changes; full 4-browser matrix 164 tests, accessibility scans 0 violations, performance 21/21, touched files pass typecheck/lint/format, `sdd_check.py check` 0 errors. | Full matrix 164 passed; accessibility 28 passed with 16 scans per browser and 0 violations; mobile responsive 1 passed; touched files checks exit 0; see Commands and Deviations | Pass |

Commands run (from the repository root unless noted):
- `E2E_NO_WEBSERVER=1 E2E_PROJECTS=chromium,edge,firefox,webkit E2E_APP_URL=http://localhost:56520 E2E_API_URL=http://localhost:36518/api/v1 node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env ./node_modules/@playwright/test/cli.js test --reporter=line` — 164 passed (7.6m); log `task113-full-matrix.log`.
- `E2E_NO_WEBSERVER=1 E2E_PROJECTS=mobile-chromium-375 ... test e2e/responsive.spec.ts` — 1 passed; log `task113-mobile-responsive.log`.
- `E2E_NO_WEBSERVER=1 E2E_PROJECTS=chromium,edge,firefox,webkit ... E2E_A11Y_REPORT=<axe-final> test e2e/a11y-manual.spec.ts e2e/accessibility.spec.ts --reporter=line` — 28 passed (1.8m); `axe-final/axe-{chromium,edge,firefox,webkit}.json` each 16 scans, 0 violations, 0 serious/critical; log `task113-a11y.log`.
- Performance harness with `E2E_APP_URL=http://localhost:56522`, `E2E_API_URL=http://localhost:36519/api/v1`, `DATABASE_URL=...:56521/geowathiq_perf`, `PERF_OUT=<perf-final>`: `node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env ./backend/node_modules/ts-node/dist/bin.js --project backend/tsconfig.json backend/test/performance/run.ts` — 21 scenarios, 0 failed (98.5s); dataset 50 accounts (40 active/10 inactive, 10 admins/40 viewers), 10 categories, 10,000 non-deleted assets (6,000 good, 2,500 needs maintenance, 1,500 out of service), 100 soft-deleted, 500 photos; evidence `perf-final/{environment.json,raw.json,raw.csv,summary.md}`, log `task113-perf-run.log`.
- Edge sidebar regression after the fix: `--grep "sidebar places the assistant after Dashboard" --repeat-each=5` — 10 passed; log `task113-edge-sidebar-stable.log`.
- `yarn --cwd frontend typecheck` — exit 0. Backend (cwd `backend`): `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/eslint/bin/eslint.js test/performance/run.ts`, `node node_modules/prettier/bin/prettier.cjs --check test/performance/run.ts` — all exit 0.
- All evidence logs and reports are under `C:\Users\Lenovo\AppData\Local\Temp\gw-feat006-verify\` (outside the repo).

### Measurement — TASK-113
| Dimension | Human | AI | Tool | Total / combined | Notes / source |
|---|---|---|---|---|---|
| Active time | Not available (not instrumented) | Not available (session duration not exposed) | Full matrix 456.4 s; accessibility ~1.8 m; performance 98.5 s; mobile 2.8 s; earlier targeted run 5.7 m; static checks not timed | Not available (session timestamps not captured) | Command logs in the verification commands above |
| Tokens | n/a | Not available (no usage view exposed) | n/a | Not available | Client usage not exposed |
| Cost | Not available (not instrumented) | Not available (no usage view exposed) | Local tools only (no paid service used) | Not available | No provider billing statement |
| Rework | Not recorded | Not recorded | One targeted-run failure cycle (102 passed / 2 failed) and one fix for the racy Edge sidebar assertion, then repeat 10/10 | Count: 1 fix cycle; time not recorded | `task113-targeted.log`, `task113-edge-sidebar-stable.log` |
| Implementation cycle elapsed time: 2026-12-27 (exact start/end timestamps not captured) |

### Deviations
- During verification, the full targeted run produced 102 passed and 2 failed (Edge `e2e/assistant.spec.ts > sidebar places the assistant after Dashboard with active state (en/ar)`). A probe showed both the dashboard and assistant active links share the same active token (`--shell-nav-item-active-bg` = `rgb(234, 245, 240)`), so the spec's comparison against the dashboard's active background was only passing when the poll sampled an intermediate CSS transition color. Fixed inside this task's existing `e2e/assistant.spec.ts` scope by comparing the assistant link's background after click against its own pre-click inactive background; test-only, no assertion on ordering, `aria-current`, or locale changed. After the fix Edge sidebar passed 10/10 repeats and the full matrix passed 164/164 (the initial failing log is `task113-targeted.log`).
- The How wording described the day label as `D/M/YYYY`; the implemented helper clicks the exact padded `DD/MM/YYYY` label produced by the shared date picker (`pad(day)/pad(month)/pad(year)`), matching the picker's accessible name.
- The backend workspace has no `node_modules/.bin` directory, so the backend typecheck, ESLint, and Prettier checks were run through the package entry scripts under `node_modules` (`node node_modules/...`); results were exit 0.
- The first performance attempt used the repository default port (5432) for `DATABASE_URL` and could not connect to `geowathiq_perf`; the rerun targeted the isolated performance instance at port 56521 with the documented dataset and empty `perf-final` output directory.

### Follow-ups
None. [TASK-112](TASK-112-management-list-regression-checks.md) can now rerun the full [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) checkpoint on the final tree.
