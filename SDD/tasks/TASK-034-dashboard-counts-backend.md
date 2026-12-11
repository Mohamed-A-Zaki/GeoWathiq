# TASK-034: The dashboard endpoint returns the total, by-category, and by-status counts

- **Status:** Ready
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
