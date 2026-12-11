# PRD-029: Dashboard indicators

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-008](PRD-008-dashboard-visibility-admin-only.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-015](PRD-015-asset-category-management.md), [PRD-018](PRD-018-asset-deletion.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), [PRD-031](PRD-031-dashboard-total-scope.md)

## Context
The business requires a simple indicators dashboard that summarizes the asset inventory for decision-making. The indicators and who can see them must be stated explicitly.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
The dashboard displays three indicators:
- **Total number of assets.**
- **Number of assets by category.**
- **Number of assets by status.**

The dashboard is visible to the System Admin only, per [PRD-008](PRD-008-dashboard-visibility-admin-only.md). Counts reflect the current asset data and exclude deleted assets (see [PRD-018](PRD-018-asset-deletion.md)). Which assets are included in the total and how zero counts are shown are defined in [PRD-030](PRD-030-dashboard-zero-count-display.md) and [PRD-031](PRD-031-dashboard-total-scope.md).

## Consequences
- The dashboard is derived from the same assets, categories, and statuses used elsewhere.
- The exact visual form (cards, charts, tables) is defined in the design system.
- No indicators beyond these three are included in this feature.

## Acceptance criteria
- **Given** a System Admin on the dashboard, **When** assets exist, **Then** the total asset count and per-category and per-status counts are shown.
- **Given** a Viewer, **When** they attempt to open the dashboard, **Then** access is blocked per [PRD-008](PRD-008-dashboard-visibility-admin-only.md).
- **Given** an asset is added or deleted, **When** the dashboard is viewed afterward, **Then** the counts reflect the change.
