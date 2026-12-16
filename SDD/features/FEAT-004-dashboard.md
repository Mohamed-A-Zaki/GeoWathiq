# FEAT-004: Dashboard

- **Status:** Planning
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (final approved decisions recorded; Business Analysis, Engineering Planning, and Product Design / Design System stages approved; moved to Planning)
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
