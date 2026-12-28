# PRD-067: Dashboard status and category charts with exact tables

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md)
- **Related:** [PRD-008](PRD-008-dashboard-visibility.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-029](PRD-029-dashboard-indicators.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), [PRD-031](PRD-031-dashboard-total-scope.md)
- **Sources:** [Business owner answers Q3 and Q5](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
The dashboard already reports the total and exact counts by category and status, including zero counts. Users want clearer visual comparison of status and category distributions without losing the exact numbers or relying on color alone.

## Options offered and your choice
**Question (Q3):** How should the dashboard charts be presented?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Donut chart for statuses plus horizontal bar chart for categories, with an exact data table for each chart accessible to assistive technology | ✅ | ✅ |
| B | Bar charts only for both statuses and categories | | |
| C | Donut and bar charts without additional tables | | |
| D | Not decided yet | | |

**Question (Q5):** What should happen to asset statuses in this enhancement?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep the three approved statuses; the visuals remain ready for a future status without adding one now | ✅ | ✅ |
| B | Add a future/planned status now (requires a new business decision and database/API update) | | |
| C | Make statuses creatable and editable by the administrator | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen for Q3 and option A chosen for Q5 on 2026-12-27.

## Decision
The dashboard keeps its approved indicators (total, count by category, count by status) and both roles keep the same read-only view per [PRD-008](PRD-008-dashboard-visibility.md) and [PRD-029](PRD-029-dashboard-indicators.md). The four KPI tiles remain, with the status distribution shown as a donut chart and the category distribution shown as a horizontal bar chart.

The status donut lists all three approved statuses in their fixed order: Good, Needs maintenance, and Out of service. Its legend shows each localized status label, its status color and glyph, and its exact count; a status with zero assets remains listed with a count of 0 even though it has no visible arc. The category bar chart lists every category, including categories with zero assets, with its localized name and exact count; bar length reflects the count relative to the largest category count, and a zero count shows no filled bar. Following [PRD-030](PRD-030-dashboard-zero-count-display.md), no category or status is hidden because its count is zero. The chart population and total follow [PRD-030](PRD-030-dashboard-zero-count-display.md) and [PRD-031](PRD-031-dashboard-total-scope.md).

Each chart is paired with an exact data table containing the same labels and counts; the table is available to assistive technology, and no value is conveyed by color, arc size, or bar length alone. Numbers use Western digits and the active interface language, and labels and layout follow the page direction. Loading, error, and zero-asset states follow the existing dashboard behavior.

The enhancement adds no asset status. The status vocabulary stays exactly as defined in [PRD-014](PRD-014-asset-statuses.md) and status changes stay governed by [PRD-038](PRD-038-asset-status-assignment-and-changes.md).

## Consequences
- The existing status and category breakdown lists are replaced by the chart-and-table presentation while keeping every count visible.
- No new status, status management screen, or API status value is introduced.
- Exact numbers remain readable without hovering over a chart and remain available to screen readers.
- No chart drill-down or new analytics dimension is added by this PRD.

## Acceptance criteria
- **Given** assets in all three statuses, **When** the dashboard renders, **Then** the status donut and its legend show all three statuses with their exact counts and the matching exact data table contains the same values.
- **Given** one status has zero assets, **When** the dashboard renders, **Then** that status still appears in the legend and data table with count 0 while its donut segment is absent.
- **Given** categories with counts including zero, **When** the category chart renders, **Then** every category appears with its localized name and exact count, zero-count categories show no filled bar, and the data table matches the chart.
- **Given** a dashboard chart, **When** it is inspected without color perception or without hovering, **Then** every value is still readable from the legend, labels, or data table.
- **Given** a Viewer, **When** the dashboard renders, **Then** the same charts and tables are read-only and no management action is offered.
- **Given** the asset status vocabulary, **When** the enhancement is inspected, **Then** only Good, Needs maintenance, and Out of service exist and no status management control is added.
