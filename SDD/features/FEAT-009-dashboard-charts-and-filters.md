# FEAT-009: Dashboard charts and filters

- **Status:** Done
- **Date:** 2026-12-27
- **Epic:** [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md)
- **Depends on:** [FEAT-002](FEAT-002-asset-registry.md), [FEAT-004](FEAT-004-dashboard.md)
- **Issue:** [#226](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/226)

## Summary
Turn the dashboard's exact counts into clearer visual analytics while keeping every number readable. Users see a status donut and a horizontal category bar chart backed by exact tables, and can filter the dashboard by category, status, and registration-date range with shareable URL state.

## In scope
- Status donut chart, horizontal category bar chart, and exact data tables for assistive technology.
- Dashboard filters by category, status, and registration-date range; all indicators and charts update together.
- Full zero-inclusive category and status lists under active filters; unfiltered start and shareable URL state.

## Out of scope
- New asset statuses or editable status vocabularies ([PRD-014](../prds/PRD-014-asset-statuses.md) remains fixed).
- Status-change history, trend-over-time charts, or new analytics dimensions beyond category, status, and registration date.
- Export, scheduled reports, or editable dashboard content.
- Changing dashboard visibility or permissions; both roles keep the same read-only view.

## Integrated review
[TQ-030](../open-questions/TQ-030-dashboard-review.md) requires consolidated review before closure.

2026-12-27 - Implementation complete. Manual API review with both demo roles passed the observed scenarios in [TASK-125](../tasks/TASK-125-filtered-summary.md). Arabic and English administrator observations in T3 preview are recorded in [TASK-127](../tasks/TASK-127-dashboard-filter-bar.md). The responsive preview showed the 390px layout. Browser resizing back to desktop failed and Windows native automation reported an unavailable pipe. Still pending: stable Chrome, Edge, Firefox and Safari coverage, viewer UI, keyboard and screen reader review, visual zero-state and invalid range checks, and measured page-load and filtering latency. [TQ-031](../open-questions/TQ-031-dashboard-closure.md) accepts closure with these gaps.
