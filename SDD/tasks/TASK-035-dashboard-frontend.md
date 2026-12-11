# TASK-035: System Admins see the dashboard indicators as cards, charts, and tables

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Kind:** Build
- **Depends on:** [TASK-015](TASK-015-app-shell-and-role-navigation.md), [TASK-034](TASK-034-dashboard-counts-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [DS-016](../design-system/README.md#ds-016), [DS-022](../design-system/README.md#ds-022), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-031](../ARCHITECTURE.md#arch-031)
- **Touches:** `frontend/src/features/dashboard/`, `frontend/src/app/router.tsx`, `frontend/src/app/layouts/AppShell.tsx`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#39](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/39)

## What
The dashboard shows the total, by-status, and by-category indicators as KPI cards, charts, and exact-count tables, visible only to System Admins.

**Out of scope:** the backend aggregates ([TASK-034](TASK-034-dashboard-counts-backend.md)) and any filtering or drill-down.

## Why
[PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md) restricts the dashboard to System Admins, [PRD-029](../prds/PRD-029-dashboard-indicators.md) defines the indicators, [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md) requires zeros, and [PRD-031](../prds/PRD-031-dashboard-total-scope.md) includes out-of-service assets. [DS-022](../design-system/README.md#ds-022) chose shadcn/ui Charts with the chart tokens. [ARCH-003](../ARCHITECTURE.md#arch-003) and [ARCH-031](../ARCHITECTURE.md#arch-031) fix the module and route.

## How
1. Create `frontend/src/features/dashboard/` with a public `index.ts`, `api/` hook for `GET /dashboard/summary`, and `pages/DashboardPage.tsx`; add the `/dashboard` route wrapped by both the auth guard and a System Admin guard.
2. Show a KPI card for the total and one card per status, using the count and label; show 0 explicitly when empty.
3. Render a bar chart for the by-status counts and a bar chart for the by-category counts with shadcn/ui Charts and the `color.chart.*` tokens; label the values and include a table/list alternative with the exact numbers under each chart.
4. Show every category and status returned by the API, including zero rows; include out-of-service in the total and status chart.
5. Add loading, empty, and error states; a Viewer who opens `/dashboard` is redirected to `/403`, and the nav link stays hidden.
6. Add the `dashboard` translation namespace and keep the layout responsive.

## Acceptance criteria
- **Given** a System Admin, **When** the dashboard opens, **Then** the total, by-status, and by-category indicators appear as cards, charts, and exact-count tables.
- **Given** an empty registry, **When** the dashboard opens, **Then** the total is 0 and every category/status still appears with 0.
- **Given** out-of-service assets, **When** the dashboard opens, **Then** they are included in the total and the out-of-service count.
- **Given** a Viewer, **When** `/dashboard` is opened or the API is called, **Then** the route is denied and the nav link is absent.
- **Given** a chart, **When** it is read by assistive technology, **Then** the same numbers are available in the accompanying table and are not conveyed by color alone.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
