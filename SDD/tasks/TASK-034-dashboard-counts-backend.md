# TASK-034: The dashboard endpoint returns the total, by-category, and by-status counts

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Kind:** Build
- **Depends on:** [TASK-012](TASK-012-guards-csrf-and-forced-change.md), [TASK-021](TASK-021-assets-backend-core.md)
- **Blocked by:** None
- **Sources:** [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [DB-010](../DATABASE.md#db-010), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-005](../ARCHITECTURE.md#arch-005)
- **Touches:** `backend/src/modules/dashboard/`, `backend/test/`
- **Thread:** None
- **Issue:** [#38](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/38)

## What
An admin-only endpoint returns the total asset count, the count for every category, and the count for every status, including zeros.

**Out of scope:** the dashboard screen and charts ([TASK-035](TASK-035-dashboard-frontend.md)) and any historical or time-series data.

## Why
[PRD-029](../prds/PRD-029-dashboard-indicators.md) defines the indicators, [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md) requires empty categories/statuses to show 0, and [PRD-031](../prds/PRD-031-dashboard-total-scope.md) requires out-of-service assets to be included. [ARCH-003](../ARCHITECTURE.md#arch-003) gives the dashboard its own module, and [ARCH-005](../ARCHITECTURE.md#arch-005) fixes the controller/service flow.

## How
1. Create `backend/src/modules/dashboard/dashboard.module.ts`, `dashboard.controller.ts`, and `dashboard.service.ts`; protect `GET /api/v1/dashboard/summary` with the System Admin role.
2. Compute the total with `COUNT(*)` over `assets` with no status filter, so out-of-service assets are included.
3. Compute by-status with a fixed list of the three enum values left-joined to the counts, so every status appears with 0 when empty.
4. Compute by-category with a left join from `asset_categories` to `assets`, so every category appears with 0 when it has no assets; sort by category name.
5. Return `{ total, byCategory: [{ id, name, count }], byStatus: [{ status, count }] }` and add tests for an empty database, zero categories, out-of-service inclusion, and Viewer denial.

## Acceptance criteria
- **Given** an empty assets table, **When** the summary is requested, **Then** `total` is 0, all three statuses appear with 0, and every category appears with 0.
- **Given** assets in all three statuses including out-of-service, **When** the summary is requested, **Then** the total and by-status counts include all of them.
- **Given** a category with no assets, **When** the summary is requested, **Then** it appears with count 0.
- **Given** a Viewer, **When** the summary is requested, **Then** it returns 403.
- **Given** the summary response, **When** it is compared with the database, **Then** each category and status count matches its rows.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/dashboard/dashboard.types.ts | Created | Dashboard status union and summary count types (How step 5) |
| backend/src/modules/dashboard/data-access/dashboard-counts.query.ts | Created | Raw aggregate SQL for total, by-category, and by-status (How steps 2–4) |
| backend/src/modules/dashboard/dashboard.service.ts | Created | Returns the summary through the data-access query (How step 1) |
| backend/src/modules/dashboard/dashboard.controller.ts | Created | Admin-only `GET /api/v1/dashboard/summary` (How step 1) |
| backend/src/modules/dashboard/dashboard.module.ts | Created | Wires the dashboard controller, service, and query (How step 1) |
| backend/src/app.module.ts | Changed | Registers `DashboardModule` so the route is served (How step 1 wiring) |
| backend/test/dashboard.e2e-spec.ts | Created | Covers every acceptance criterion (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an empty assets table, When the summary is requested, Then total is 0, all three statuses appear with 0, and every category appears with 0 | `dashboard.e2e-spec.ts > returns total 0, all three statuses at 0, and every category at 0 on an empty assets table` | Pass |
| 2 | Given assets in all three statuses including out-of-service, When the summary is requested, Then the total and by-status counts include all of them | `dashboard.e2e-spec.ts > includes every status, including out-of-service, in the total and by-status counts` | Pass |
| 3 | Given a category with no assets, When the summary is requested, Then it appears with count 0 | `dashboard.e2e-spec.ts > returns a category with no assets with a count of 0 and matches the database counts` | Pass |
| 4 | Given a Viewer, When the summary is requested, Then it returns 403 | `dashboard.e2e-spec.ts > blocks a Viewer with 403 and no data` | Pass |
| 5 | Given the summary response, When it is compared with the database, Then each category and status count matches its rows | `dashboard.e2e-spec.ts > returns a category with no assets with a count of 0 and matches the database counts` | Pass |

Extra checks: the total equals the sum of the by-status counts, adding good-only assets leaves the out-of-service count unchanged, and an unauthenticated request returns 401.

Commands run: `tsc --noEmit` : pass; `eslint src/modules/dashboard/**/*.ts test/dashboard.e2e-spec.ts` : pass; `nest build` : pass; backend unit tests : 3 suites / 15 tests pass; backend e2e (all suites) : 8 suites / 95 tests pass.

### Deviations
- How steps 2–4 name aggregate queries but not where they live. They are in `dashboard/data-access/dashboard-counts.query.ts` using raw SQL through the injected `DataSource`, because [ARCH-005](../ARCHITECTURE.md#arch-005) and [ARCH-006](../ARCHITECTURE.md#arch-006) forbid the dashboard service from importing another module's entity or data access.
- `backend/src/app.module.ts` is outside the listed `Touches` but is required wiring to register the new module; no other out-of-scope file changed.
- The empty-table criterion was checked by running the same aggregate functions through a `QueryRunner` inside a rolled-back transaction (delete all assets, assert zeros, roll back) instead of deleting rows in the configured database; the HTTP checks cover the response shape and the database comparison.

### Follow-ups
- None.
