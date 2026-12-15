# PRD-029: Dashboard indicators

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-008](PRD-008-dashboard-visibility.md), [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), [PRD-031](PRD-031-dashboard-total-scope.md)

## Context
The business requires a simple dashboard with indicators for decision-making. The dashboard must summarize the asset registry consistently for both roles.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
The dashboard displays three indicators:

- **Total number of assets.**
- **Number of assets by category.**
- **Number of assets by status.**

The dashboard is visible to both the System Admin and the Viewer (see [PRD-008](PRD-008-dashboard-visibility.md)). All counts reflect the current non-deleted asset data; soft-deleted assets are excluded (see [PRD-018](PRD-018-asset-soft-deletion.md)). The total scope is defined in [PRD-031](PRD-031-dashboard-total-scope.md); zero-count entries are defined in [PRD-030](PRD-030-dashboard-zero-count-display.md).

The page layout and the choice between cards, tables, or charts are separate design decisions, not part of this indicator definition.

## Consequences
- The same indicator values are shown to both roles.
- The dashboard is read-only for both roles.
- The category counts and status counts use the same non-deleted population as the total.
- The display format is decided separately and must not change the indicator definitions.

## Acceptance criteria
- **Given** a set of non-deleted assets, **When** the dashboard loads, **Then** the total equals the number of those assets.
- **Given** the dashboard, **When** the category counts are summed, **Then** the sum equals the total.
- **Given** the dashboard, **When** the status counts are summed, **Then** the sum equals the total.
- **Given** a soft-deleted asset, **When** the dashboard loads, **Then** the asset is excluded from the total and from every count.
- **Given** a Viewer, **When** they open the dashboard, **Then** they see the same indicators as the System Admin in read-only form.
