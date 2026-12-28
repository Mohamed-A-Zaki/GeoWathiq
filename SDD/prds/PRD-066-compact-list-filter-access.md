# PRD-066: Compact filter access on list pages

- **Status:** Approved
- **Date:** 2026-12-27
- **Updated:** 2026-12-27 (Q16: filter button counter includes active search text)
- **Feature:** [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md)
- **Related:** [PRD-005](PRD-005-responsive-web-access.md), [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-059](PRD-059-account-category-text-search.md), [PRD-060](PRD-060-account-category-date-ranges.md), [PRD-061](PRD-061-category-count-description-filters.md)
- **Sources:** [Business owner answers Q7 and Q16](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
On the asset, account, and category lists, the full filter form currently sits above the table and pushes the first rows down, especially on smaller screens. The table should be the first visible content while search and filters stay quick to reach.

## Options offered and your choice
**Question (Q7):** How should filters work on list pages (assets, accounts, categories)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | A fixed search box next to a compact "Filters" button with an active count that opens a sheet/popover for the remaining filters, with chips for active filters | ✅ | ✅ |
| B | Everything, including search, inside one button or drawer | | |
| C | A collapsible filter bar under the title instead of a sheet | | |
| D | Not decided yet | | |

**Question (Q16):** Should the "Filters" button counter include the search text, and should search text appear as a chip?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The counter counts active non-search filters only, and search text stays in the search box without a chip | ✅ | |
| B | The counter counts active filters plus active search text; search text stays in the search box without a chip | | ✅ |
| C | The counter includes search text and search text also appears as a removable chip | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen for Q7 on 2026-12-27; option B chosen for Q16 on 2026-12-27.

## Decision
The asset registry list, the admin Accounts list, and the admin Categories list share one compact filter-access pattern. At the top of the list content, a compact toolbar shows the search box and a "Filters" button; the table starts directly below this toolbar so its first rows are visible without passing a full filter form. The filter button displays the number of active filters, including active search text, and opens a sheet or popover containing the remaining filters for that list.

The controls inside the panel are the existing filters: for assets, category, status, and registration-date range per [PRD-022](PRD-022-asset-search-and-filtering.md); for accounts, role, status, creation-date range, and last-update range per [PRD-059](PRD-059-account-category-text-search.md) and [PRD-060](PRD-060-account-category-date-ranges.md); for categories, creation-date range, last-update range, asset-count range, and description presence per [PRD-059](PRD-059-account-category-text-search.md), [PRD-060](PRD-060-account-category-date-ranges.md), and [PRD-061](PRD-061-category-count-description-filters.md). This feature changes where and how those controls are presented, not their matching, validation, or permission rules.

Active non-search filters are shown as removable chips with a clear-all action; the filter button counter reflects the number of active non-search filters plus active search text, and shows no count when none is active. Search text stays in the always-visible search box and is not shown as a chip. Filter and search values remain in the URL where the list already keeps them, so reload and shared links reproduce the view. On narrow screens the panel fits the viewport, and opening and closing it returns focus to the filter button. Loading, empty, error, pagination, sorting, and "no matches" clear-filter states remain governed by their existing PRDs.

## Consequences
- The table becomes the primary visible content on all three lists.
- Accounts and Categories depend on the completed [FEAT-006](../features/FEAT-006-account-category-search.md) filter fields; this feature does not add fields to those lists.
- Desktop and mobile share one filter pattern and one source of filter state.
- The filter button counter includes active search text (Q16, 2026-12-27); search text remains in the search box instead of appearing as a chip.

## Acceptance criteria
- **Given** any of the three list pages, **When** it opens with no filters active, **Then** the search box and a "Filters" button with no count appear above the table, and no expanded filter form pushes the table down.
- **Given** the asset list, **When** the user opens Filters, selects a category and status, and closes the panel, **Then** the filter count shows 2 and each active filter appears as a removable chip.
- **Given** no filter or search is active, **When** the user types a search query, **Then** the filter button count increases to include the search text, no search chip appears, and the search text remains in the search box.
- **Given** an active filter chip, **When** the user removes it, **Then** only that filter is cleared and the list and URL update.
- **Given** active filters, **When** the user chooses clear-all, **Then** all filters clear while the table returns to its default unfiltered view.
- **Given** a shared or reloaded list URL with filter values, **When** the page loads, **Then** the same filters, count, chips, and table results are restored.
- **Given** a mobile viewport, **When** the user opens the filter panel, **Then** the panel fits the viewport and its controls remain reachable without horizontal scrolling.
- **Given** the filter panel open, **When** the user closes it with Escape or the close control, **Then** focus returns to the Filters button and active filters are unchanged.
- **Given** a Viewer on the asset list, **When** filters are used, **Then** the read-only results and existing permissions are unchanged.
