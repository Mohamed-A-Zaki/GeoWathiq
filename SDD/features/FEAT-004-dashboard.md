# FEAT-004: Dashboard

- **Status:** Specifying
- **Date:** 2026-12-15
- **Epic:** None
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md)

## Summary
Provide a simple indicators dashboard that summarizes the asset inventory for decision-making. The dashboard is visible to both the System Admin and the Viewer.

## In scope
- Total number of assets, including every status and excluding soft-deleted assets.
- Number of assets by category, including categories with zero assets.
- Number of assets by status, including statuses with zero assets.

## Out of scope
- Asset CRUD and category management (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Map behavior (lives in [FEAT-003](FEAT-003-geo-map.md)).
- The role-specific landing page and the dashboard page layout, which are pending the [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md) decision.
