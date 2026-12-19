# FEAT-004: Dashboard

- **Status:** Done
- **Date:** 2026-12-15
- **Updated:** 2026-12-19 (all 2 of 2 tasks Done; stage moved to Done on 2026-12-19 after the final visual-parity follow-ups [TASK-043](../tasks/TASK-043-asset-form-registration-date-hint.md), [TASK-044](../tasks/TASK-044-mobile-page-header-action-wrap.md), and [TASK-045](../tasks/TASK-045-mobile-topbar-user-chip.md) were Done; moved from Planning to Building by the technical owner's written stage decision on 2026-12-18, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md))
- **Epic:** [EPIC-001](../epics/EPIC-001-geowathiq-v2-field-asset-registry.md)
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md)
- **Issue:** [#106](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/106)

## Summary
Provide a simple indicators dashboard that summarizes the asset inventory for decision-making. The dashboard is visible to both the System Admin and the Viewer and is the home page and landing destination for both roles.

## In scope
- Total number of assets, including every status and excluding soft-deleted assets.
- Number of assets by category, including categories with zero assets.
- Number of assets by status, including statuses with zero assets.
- Both roles land on the dashboard after sign-in; the dashboard is the home page and no separate home page exists.
- Presentation may use KPI cards, tables, or simple charts as the design allows, without changing the indicator definitions.

## Out of scope
- Asset CRUD and category management (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Map behavior (lives in [FEAT-003](FEAT-003-geo-map.md)).
- Mandatory drill-down, advanced analytics, or extra dashboard filters.
- A separate home page or role-specific landing page.
