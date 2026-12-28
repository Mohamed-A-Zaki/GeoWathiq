# FEAT-009 - Dashboard

[Engineering review](EPIC-002.md) - 2026-12-27 - Approved with the engineering package.

## Baseline impact and boundaries

Reuse DashboardService and AssetsService.getAssetAggregates in one read-only REPEATABLE READ transaction. Adjust all aggregates with identical predicates. Remove list-only breakdowns. New chart components alone import existing Recharts. Keep exact tables outside the chart components.

## Proposed sequence

[TASK-125](../tasks/TASK-125-filtered-summary.md) -> [TASK-126](../tasks/TASK-126-dashboard-breakdowns.md) -> [TASK-127](../tasks/TASK-127-dashboard-filter-bar.md)

### [TASK-125](../tasks/TASK-125-filtered-summary.md) - Filter dashboard aggregates within one consistent snapshot

Adjust GET /api/v1/dashboard/summary without changing the response shape.

[PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md), [TDR-048](../tdrs/TDR-048-extend-dashboard-summary-for-filters.md), [ARCH-088](../ARCHITECTURE.md#arch-088), [DB-008](../DATABASE.md#db-008), [DB-011](../DATABASE.md#db-011). Scope: backend/src/modules/dashboard, backend/src/modules/assets.

- **Given** categoryId, status, from and to, **When** combining, **Then** total, byCategory and byStatus count only matching non-deleted assets.
- **Given** one inclusive Riyadh bound, **When** filtering created_at, **Then** the boundary day counts and empty groups retain zeros.
- **Given** a reversed range or malformed value, **When** submitting, **Then** validation returns 400.
- **Given** an unknown valid category UUID, **When** querying, **Then** counts are zero.

### [TASK-126](../tasks/TASK-126-dashboard-breakdowns.md) - Show accessible dashboard breakdowns with exact counts

New StatusDonutChart and CategoryBarChart expose proportions while tables preserve exact values.

[PRD-067](../prds/PRD-067-dashboard-charts-and-exact-tables.md), [DS-062](../design-system/README.md#ds-062), [DS-063](../design-system/README.md#ds-063), [TDR-047](../tdrs/TDR-047-render-dashboard-charts-with-existing-recharts.md), [ARCH-087](../ARCHITECTURE.md#arch-087). Scope: frontend/src/features/dashboard, frontend/src/styles/theme.css.

- **Given** either role, **When** loading home, **Then** four KPIs precede the donut and horizontal bars with quick access last.
- **Given** zero groups, **When** reading tables, **Then** all categories and three ordered statuses remain without zero arcs or bar fills.
- **Given** no hover or color cues, **When** comparing, **Then** visible counts match the summary and donut center total.

### [TASK-127](../tasks/TASK-127-dashboard-filter-bar.md) - Apply one dashboard filter selection to every indicator

Adjust URL and query key together to prevent mixing filtered summaries.

[PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md), [TDR-048](../tdrs/TDR-048-extend-dashboard-summary-for-filters.md), [DS-062](../design-system/README.md#ds-062), [DS-064](../design-system/README.md#ds-064), [ARCH-088](../ARCHITECTURE.md#arch-088). Scope: frontend/src/features/dashboard, frontend/src/styles/theme.css.

- **Given** valid criteria below the welcome header, **When** applying, **Then** URL and query key reflect the same values and KPIs, charts and tables update together.
- **Given** a single date bound, **When** applying then resetting, **Then** results return to the unfiltered summary.
- **Given** from after to, **When** applying, **Then** inline error preserves prior valid results.
