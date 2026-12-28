# PRD-068: Dashboard filters by category, status, and registration date

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md)
- **Related:** [PRD-008](PRD-008-dashboard-visibility.md), [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-023](PRD-023-asset-registration-date.md), [PRD-029](PRD-029-dashboard-indicators.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), [PRD-031](PRD-031-dashboard-total-scope.md), [PRD-042](PRD-042-date-display-and-timezone.md), [PRD-067](PRD-067-dashboard-charts-and-exact-tables.md)
- **Sources:** [Business owner answers Q4, Q13, and Q14](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
Users want to inspect dashboard indicators for a subset of assets instead of only the full registry. Earlier scope excluded extra dashboard filters, so the owner approved a new scope that adds category, status, and registration-date filters while preserving the zero-inclusive presentation and exact totals.

## Options offered and your choice
**Question (Q4):** Does the dashboard need real filters that change the numbers and charts?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Real server-side filters by category, status, and registration-date range, with all indicators and charts updating together | ✅ | ✅ |
| B | Category and status only, without date | | |
| C | No filters, clearer charts only | | |
| D | Not decided yet | | |

**Question (Q13):** When a dashboard filter is active, what do the charts show?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | All categories and all three statuses stay visible with zero counts when no matching assets exist | ✅ | ✅ |
| B | Only matching non-zero rows | | |
| C | Only the selected category or status | | |
| D | Not decided yet | | |

**Question (Q14):** How do dashboard filters start and how is their state kept?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Start unfiltered (all assets), keep filter state in the shareable URL, and provide a reset action | ✅ | ✅ |
| B | Start unfiltered and keep filter state in the page only, without the URL | | |
| C | Default to the last 12 months | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen for Q4, Q13, and Q14 on 2026-12-27.

## Decision
Both roles can filter the read-only dashboard by category, by status, and by an inclusive registration-date range. The controls offer "all" plus one category, "all" plus one of the three approved statuses, and optional From and To dates. A single From or To date may be used alone; dates are interpreted in the Riyadh timezone on the Gregorian calendar as in [PRD-022](PRD-022-asset-search-and-filtering.md) and [PRD-042](PRD-042-date-display-and-timezone.md), and an invalid range where From is later than To is rejected with an error and does not change the displayed results. Active criteria combine with AND, and only non-deleted assets are counted.

The filtered population drives the total and every dashboard indicator and chart from the same consistent view. The date filter applies only to the asset registration date in [PRD-023](PRD-023-asset-registration-date.md). The dashboard does not add status-change history, trend-over-time series, or other analytics dimensions.

The dashboard starts unfiltered and shows all non-deleted assets. Active filters are reflected in the page URL so reload and shared links reproduce the same filtered view; a reset action clears all filters and restores the unfiltered URL and results.

Under any active filter combination, every category and all three statuses remain listed, with a count of 0 where no matching asset exists, as required by [PRD-030](PRD-030-dashboard-zero-count-display.md) and the Q13 choice. The total equals the number of non-deleted assets matching all active filters, and the zero-count, total-scope, chart-presentation, loading, and error rules of [PRD-029](PRD-029-dashboard-indicators.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), [PRD-031](PRD-031-dashboard-total-scope.md), and [PRD-067](PRD-067-dashboard-charts-and-exact-tables.md) continue to apply.

## Consequences
- The owner's approval of dashboard filters replaces the earlier exclusion of extra dashboard filters in the first-release scope.
- The dashboard summary needs filter-aware aggregation; its implementation is decided in a TDR and does not require new stored asset fields.
- Charts keep their full category and status vocabularies under filters, so users can distinguish zero from hidden data.
- No new data history is created; the date filter cannot answer how status changed over time.

## Acceptance criteria
- **Given** assets in multiple categories and statuses, **When** the user selects one category, **Then** the total, status chart, category chart, and both data tables update to the matching non-deleted assets while all categories and statuses remain listed with zero counts where applicable.
- **Given** assets in multiple statuses, **When** the user selects one status, **Then** total and charts show only matching assets and non-matching statuses remain listed with count 0.
- **Given** assets registered on 1, 5, and 10 March, **When** the user sets the range from 1 March to 5 March, **Then** only the 1 March and 5 March assets are counted; a single From or single To date also applies.
- **Given** a From date later than the To date, **When** the user applies it, **Then** an invalid-range error is shown and the previous valid results remain displayed.
- **Given** a category filter and a status filter, **When** both are active, **Then** only assets matching both criteria are counted.
- **Given** active filters, **When** the user reloads or shares the URL, **Then** the same filter values and results are restored.
- **Given** active filters, **When** the user activates reset, **Then** all filters clear, the URL returns to the unfiltered state, and all non-deleted assets are counted.
- **Given** soft-deleted assets matching the active filters, **When** the dashboard aggregates results, **Then** none of them is counted.
- **Given** a Viewer, **When** they use dashboard filters, **Then** filters work read-only and no management action is offered.
