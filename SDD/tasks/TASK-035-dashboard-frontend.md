# TASK-035: System Admins see the dashboard indicators as cards, charts, and tables

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/dashboard/types.ts | Created | Dashboard status union and summary count types (How step 1) |
| frontend/src/features/dashboard/status.ts | Created | Maps a status to the shared `filters.status.*` common label key ([DS-016](../design-system/README.md#ds-016)) |
| frontend/src/features/dashboard/api/dashboard.keys.ts | Created | Stable query keys on the shared `dashboard` root ([ARCH-030](../ARCHITECTURE.md#arch-030)) |
| frontend/src/features/dashboard/api/dashboard.api.ts | Created | `GET /dashboard/summary` client (How step 1) |
| frontend/src/features/dashboard/api/useDashboardSummary.ts | Created | TanStack Query hook for the summary ([TDR-006](../tdrs/TDR-006-tanstack-query.md)) |
| frontend/src/features/dashboard/components/chart.tsx | Created | shadcn-style `ChartContainer` around Recharts ([DS-022](../design-system/README.md#ds-022)) |
| frontend/src/features/dashboard/components/count-bar-chart.tsx | Created | Labelled horizontal bar chart with `color.chart.*` tokens (How step 3) |
| frontend/src/features/dashboard/components/count-table.tsx | Created | Accessible exact-count table alternative (How step 3, [DS-017](../design-system/README.md#ds-017)) |
| frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx | Created | Total and per-status KPI cards, zeros included (How step 2) |
| frontend/src/features/dashboard/pages/DashboardPage.tsx | Created | Cards, charts, tables plus loading/empty/error states (How steps 2–6) |
| frontend/src/features/dashboard/pages/DashboardPage.test.tsx | Created | Covers every acceptance criterion |
| frontend/src/features/dashboard/index.ts | Created | Public feature export ([ARCH-023](../ARCHITECTURE.md#arch-023)) |
| frontend/src/app/router.tsx | Changed | Lazy `/dashboard` route wrapped by `SystemAdminRoute` (How step 1) |
| frontend/src/shared/i18n/locales/en/dashboard.json | Created | English `dashboard` namespace (How step 6) |
| frontend/src/shared/i18n/locales/ar/dashboard.json | Created | Arabic `dashboard` namespace (How step 6) |
| frontend/src/shared/i18n/index.ts | Changed | Registers the `dashboard` namespace (How step 6 wiring) |
| frontend/package.json | Changed | Adds `recharts` for shadcn/ui Charts ([DS-022](../design-system/README.md#ds-022)) |
| frontend/yarn.lock | Changed | Lockfile for `recharts` |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a System Admin, When the dashboard opens, Then the total, by-status, and by-category indicators appear as cards, charts, and exact-count tables | `DashboardPage.test.tsx > shows the total, by-status, and by-category indicators as cards, charts, and tables` | Pass |
| 2 | Given an empty registry, When the dashboard opens, Then the total is 0 and every category/status still appears with 0 | `DashboardPage.test.tsx > shows 0 for the total and for every status and category on an empty registry` | Pass |
| 3 | Given out-of-service assets, When the dashboard opens, Then they are included in the total and the out-of-service count | `DashboardPage.test.tsx > includes out-of-service assets in the total and the out-of-service count` | Pass |
| 4 | Given a Viewer, When `/dashboard` is opened or the API is called, Then the route is denied and the nav link is absent | `DashboardPage.test.tsx > denies a Viewer the route and keeps the nav link hidden` (route + `visibleNavigation`); API 403 covered by [TASK-034](TASK-034-dashboard-counts-backend.md) `dashboard.e2e-spec.ts` | Pass |
| 5 | Given a chart, When it is read by assistive technology, Then the same numbers are available in the accompanying table and are not conveyed by color alone | `DashboardPage.test.tsx > exposes the exact numbers in a table alternative for every chart` | Pass |

Extra checks: `DashboardPage.test.tsx > shows a loading status while the summary is pending` and `> shows the load error and retries` pass.

Commands run: `yarn typecheck` : pass; `yarn lint` : pass; `yarn prettier --check` on the changed files : pass; `yarn test` : 15 suites / 88 tests pass; `yarn build` : pass (dashboard emitted as its own chunk).

### Deviations
- `frontend/package.json` and `frontend/yarn.lock` are outside the listed `Touches`; `recharts` is required by [DS-022](../design-system/README.md#ds-022) (shadcn/ui Charts) and installed with the project's `yarn` lockfile.
- `frontend/src/shared/i18n/index.ts` is outside `frontend/src/shared/i18n/locales/` but must register the new namespace (How step 6); no other shared file changed.
- The `/dashboard` route is lazy-loaded with a `Suspense` fallback, mirroring the existing map route, so Recharts stays out of the initial bundle.
- No `AppShell.tsx` change was needed: the admin-only Dashboard navigation entry already exists from [TASK-015](TASK-015-app-shell-and-role-navigation.md), so the link is hidden for a Viewer as required.
- The `ChartContainer` wrapper lives in `features/dashboard/components/` rather than `shared/ui/` because only the dashboard uses it and [ARCH-023](../ARCHITECTURE.md#arch-023) keeps feature components inside their feature.

### Follow-ups
- The production build still reports the pre-existing "chunk larger than 500 kB" warning for the main bundle; it predates this task and is not caused by the dashboard chunk.

