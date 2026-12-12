# TASK-056: Browser e2e for dashboard totals, statuses, and categories

- **Status:** Ready
- **Date:** 2026-12-12
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md), [TASK-053](TASK-053-asset-registration-e2e.md)
- **Blocked by:** None
- **Sources:** [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/dashboard.spec.ts`
- **Thread:** None
- **Issue:** [#62](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/62)

## What
A browser e2e spec proves the dashboard shows the total, every status, and every category with exact counts, including an out-of-service asset and a zero-count category.

**Out of scope:** Viewer denial ([TASK-050](TASK-050-viewer-access-e2e.md)); chart rendering internals; changing the summary endpoint.

## Why
[PRD-029](../prds/PRD-029-dashboard-indicators.md) requires total, by-status, and by-category indicators; [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md) keeps zero-count statuses and categories visible; and [PRD-031](../prds/PRD-031-dashboard-total-scope.md) includes out-of-service assets in the total. The dashboard components have Vitest coverage, but no browser spec proves the real summary response fills the KPI cards and both exact-count tables, including a zero row.

## How
1. Create `e2e/dashboard.spec.ts` with `useEnglish(page)` in `test.beforeEach` and `const cleanup = createCleanup()` per test.
2. Sign in as the admin and create two unique categories through `api(page)`: one empty and one with a `Good` asset and an `Out of service` asset. Track both categories and both assets.
3. Open `/dashboard` and expect the `Dashboard` heading. Read the numeric value in `data-testid="kpi-total"` and assert it is at least 2.
4. In `data-testid="status-table"`, assert rows for `Good`, `Needs maintenance`, and `Out of service` all exist. Assert the `Good` count is at least 1 and the `Out of service` count is at least 1.
5. In `data-testid="category-table"`, assert the row for the populated category has count `2` and the row for the empty category has count `0`.
6. Assert the "no assets" status message is absent because the two created assets make the total non-zero.
7. In `finally`, call `cleanup.run(page)`. Run `npx playwright test e2e/dashboard.spec.ts` and then `npm run test:e2e`.

## Acceptance criteria
- **Given** two created assets, **When** the admin opens `/dashboard`, **Then** the total card shows at least 2.
- **Given** one good and one out-of-service asset, **When** the status table renders, **Then** `Good` and `Out of service` each show at least 1 and the total still includes the out-of-service asset.
- **Given** statuses with no matching assets in the run, **When** the status table renders, **Then** every status row is still present, including zero counts.
- **Given** one populated and one empty category, **When** the category table renders, **Then** the populated row shows `2` and the empty row shows `0`.
- **Given** the dashboard has assets, **When** it renders, **Then** the no-assets message is absent.
- **Given** the spec finishes or fails, **When** cleanup runs, **Then** the temporary assets, photos, and categories are removed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Derived from the approved e2e coverage decision recorded in [TASK-048](TASK-048-e2e-shared-support.md) and the Approved specs in Sources; no new options were offered for this task.

## Spec changes
None.
