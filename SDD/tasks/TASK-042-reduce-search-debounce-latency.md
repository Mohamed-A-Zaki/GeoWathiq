# TASK-042: Reduce the asset search debounce so a combined search and filter operation keeps timing headroom

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), TEST-CONDITIONS
- **Touches:** frontend/src/shared/components/filters/asset-filter-bar.tsx, frontend/src/shared/components/filters/asset-filter-bar.test.tsx, frontend/src/shared/lib/hooks/use-debounced-value.ts
- **Thread:** None
- **Issue:** [#148](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/148)

## What

Shorten the shared asset search debounce from 300 ms to 150 ms so the combined search + category + status + date-range operation measured by [TASK-023](TASK-023-test-harness-and-measurement.md) completes with measurable headroom under the 2000 ms target, without changing search semantics or the number of requests sent.

**Out of scope:** Changing search matching, normalization, relevance ordering, filter semantics, URL parameters, browser debounce behavior for the map (the same shared component must remain the single implementation), or the [TASK-023](TASK-023-test-harness-and-measurement.md) thresholds and harness.

## Why

[PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) sets a 2000 ms target for search and filter operations. The [TASK-023](TASK-023-test-harness-and-measurement.md) checkpoint measured `list-combined-filters` at median 1984.5 ms and p95 2034.77 ms while the final API request took only 18-26 ms; 300 ms of the primary duration is the fixed search debounce in the shared filter bar, leaving no headroom for normal machine variance. The debounce value is an implementation choice recorded by [TASK-025](TASK-025-asset-list-search-ui.md), not a value fixed by [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) or [PRD-026](../prds/PRD-026-map-search-and-filtering.md), so reducing it is routed to this Fix task by the technical owner's written answer.

## How

1. In `frontend/src/shared/components/filters/asset-filter-bar.test.tsx`, change the debounce regression test to assert that no change is emitted at 149 ms and that exactly one change is emitted at 150 ms; run the test and confirm it fails against the current 300 ms delay before changing the component.
2. In `frontend/src/shared/components/filters/asset-filter-bar.tsx`, set `SEARCH_DEBOUNCE_MS` to 150 and update the comment to state the shortened delay, keeping the debounced/committed-search refs and the raw-text preservation behavior unchanged.
3. Run the filter-bar and assets-page unit tests, then the full frontend suite, type check, lint, format check, and production build; rebuild the isolated production dist and reload the production frontend server.
4. Rerun the [TASK-023](TASK-023-test-harness-and-measurement.md) `list-combined-filters` scenario on the clean reseeded dataset with at least 5 repetitions, and record the actual median, p95, API duration, and raw values in the checkpoint evidence; confirm the same search/filter requests are still sent (one request per settled search, `sort=relevance` while searching). Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the shared asset filter bar, **When** the search debounce regression test runs, **Then** no search change is emitted before 150 ms and exactly one change is emitted at 150 ms, preserving the typed text unchanged.
- **Given** a user types an Arabic or English search term and then applies category, status, and date filters, **When** the debounce settles, **Then** the same request parameters are sent once per settled search with `sort=relevance` (no `order`) and page reset to 1, exactly as before the change.
- **Given** the clean trial dataset, **When** the [TASK-023](TASK-023-test-harness-and-measurement.md) `list-combined-filters` scenario is rerun, **Then** median and p95 are at or below 2000 ms with the API secondary measure also at or below 2000 ms.
- **Given** the frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the combined-filter timing headroom found by [TASK-023](TASK-023-test-harness-and-measurement.md) be improved by shortening the shared search debounce before continuing [TASK-023](TASK-023-test-harness-and-measurement.md)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create and implement a Fix task that shortens the shared search debounce to 150 ms without changing search semantics, then rerun [TASK-023](TASK-023-test-harness-and-measurement.md) | yes | yes |
| B | Record the failure as a documented exception and leave the debounce unchanged | | |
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
| frontend/src/shared/components/filters/asset-filter-bar.test.tsx | Modified | Debounce regression test now asserts no emission at 149 ms and one emission at 150 ms (How step 1) |
| frontend/src/shared/components/filters/asset-filter-bar.tsx | Modified | `SEARCH_DEBOUNCE_MS` changed from 300 to 150; debounced/committed refs and raw-text behavior unchanged (How step 2) |
| frontend/src/shared/lib/hooks/use-debounced-value.ts | Modified | Comment no longer hard-codes 300 ms (added to Touches) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the shared asset filter bar, When the debounce test runs, Then no change before 150 ms and exactly one at 150 ms preserving typed text | `yarn --cwd frontend vitest run src/shared/components/filters/asset-filter-bar.test.tsx`: failed first at 149/150 against the 300 ms delay, then 5 tests passed after the change | Pass |
| 2 | Given a typed Arabic/English term plus category, status, and date filters, When the debounce settles, Then the same request parameters are sent once per settled search with `sort=relevance`, no `order`, page reset to 1 | Playwright probe on production dist: typing `AST-000001` produced exactly 1 `/api/v1/assets` request with `?search=AST-000001&sort=relevance` (no `order`); existing E2E `assets-search.spec.ts` relevance assertions pass; filter-bar tests confirm page reset and parameter merging unchanged | Pass |
| 3 | Given the clean trial dataset, When `list-combined-filters` is rerun, Then median and p95 are at or below 2000 ms with API secondary measure also at or below 2000 ms | `yarn test:perf` 2026-12-19 run: raw 1606.88, 1653.19, 1654.25, 1658.06, 1668.26 ms, median 1654.25 / p95 1668.26 ms; apiMs 14, 15, 16, 18, 20, median 16 / p95 20 ms; PASS (`docs/testing/evidence/2026-12-19/performance/summary.md`) | Pass |
| 4 | Given the frontend unit suite, type check, lint, format check, and production build, When they run, Then all pass | `yarn --cwd frontend test` (74 files, 599 tests), `typecheck`, `lint`, `format:check`, `build` all passed; isolated `vite build` rebuilt and served | Pass |

Commands run: `yarn --cwd frontend vitest run src/shared/components/filters/asset-filter-bar.test.tsx` (fail first, then 5 passed); `yarn --cwd frontend test` : 74 files, 599 tests passed; `yarn --cwd frontend typecheck` / `lint` / `format:check` / `build` : passed; isolated `vite build` : passed; Playwright request probe : 1 request with `search=AST-000001&sort=relevance`; `yarn test:perf` : 21/21 scenarios passed.

### Deviations
- `frontend/src/shared/lib/hooks/use-debounced-value.ts` was added to Touches for a comment-only update that removed the stale 300 ms reference.

### Follow-ups
- None.
