# FEAT-009: Dashboard charts and filters

- **Status:** Designing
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
