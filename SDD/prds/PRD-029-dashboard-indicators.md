# PRD-029: Dashboard indicators

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-029 confirmed the indicators and allowed presentation)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-008](PRD-008-dashboard-visibility.md), [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), [PRD-031](PRD-031-dashboard-total-scope.md), [PRD-037](PRD-037-role-based-landing-and-dashboard-home.md), [PRD-039](PRD-039-first-release-scope-and-exclusions.md)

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

The owner confirmed on 2026-12-16 that the dashboard shows total assets, assets by category, and assets by status, and that KPI cards, tables, or simple charts may be used as the design allows (BQ-029). Drill-down, advanced analytics, and extra dashboard filters are not mandatory in the current scope. The exact layout remains a design decision and must not change the indicator definitions.

## Consequences
- The same indicator values are shown to both roles.
- The dashboard is read-only for both roles.
- The category counts and status counts use the same non-deleted population as the total.
- The display format (KPI cards, tables, or simple charts) is decided in design and must not change the indicator definitions.
- No drill-down, advanced analytics, or extra dashboard filters are required for acceptance.

## Acceptance criteria
- **Given** a set of non-deleted assets, **When** the dashboard loads, **Then** the total equals the number of those assets.
- **Given** the dashboard, **When** the category counts are summed, **Then** the sum equals the total.
- **Given** the dashboard, **When** the status counts are summed, **Then** the sum equals the total.
- **Given** a soft-deleted asset, **When** the dashboard loads, **Then** the asset is excluded from the total and from every count.
- **Given** a Viewer, **When** they open the dashboard, **Then** they see the same indicators as the System Admin in read-only form.
- **Given** the dashboard, **When** it is displayed, **Then** the three indicators are presented using KPI cards, a table, or a simple chart without requiring drill-down or extra filters.
