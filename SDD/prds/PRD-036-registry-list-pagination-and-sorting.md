# PRD-036: Registry list pagination and sorting

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** None (project-wide)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-015](PRD-015-asset-category-management.md), [PRD-022](PRD-022-asset-search-and-filtering.md)

## Context
GeoWathiq has three registry lists: assets, accounts, and categories. The business owner confirmed that the three lists should behave the same way, with a fixed page size, column sorting on the account and category lists, one default order, and one pagination pattern. The category list also feeds the asset filters, so paging the management screen must not reduce the categories available elsewhere.

## Options offered and your choice

**Q1. Page size**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Fixed 10 rows per page on all three lists | ✅ | ✅ |
| B | Default 10 rows with a page-size selector (10/20/50) | | |
| C | Not decided yet | | |

**Q2. Sorting**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep alphabetical order only; add pagination only | ✅ | |
| B | Add column sorting like the asset table | | ✅ |
| C | Not decided yet | | |

**Q3. Sortable columns**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Accounts: name, email, role, created date; categories: name, created date | ✅ | |
| B | Accounts and categories: name and created date only; assets unchanged | | ✅ |
| C | Every visible column | | |
| D | Not decided yet | | |

Option A in Q3 reflects the v1 email-based account fields; the v2 account uses a username (see [PRD-006](PRD-006-username-and-authentication.md)).

**Q4. Default order**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Accounts and categories by name ascending; assets keep newest first | ✅ | |
| B | Newest first on all three lists | | ✅ |
| C | Not decided yet | | |

**Q5. Pagination details**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Exactly like the asset list: range line, numbered pages, previous/next | ✅ | ✅ |
| B | Numbered page buttons only, without the range line | | |
| C | Not decided yet | | |

**Outcome:** Approved: Q1 option A, Q2 option B, Q3 option B, Q4 option B, and Q5 option A chosen on 2026-12-15 (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
The asset, account, and category lists share one list behavior:

1. **Page size:** each page shows 10 rows. The page size is fixed; there is no page-size selector.
2. **Pagination:** the same pattern on all three lists: a range line, numbered page buttons (with ellipses for long page sets), previous/next buttons, and a marked current page. Directional controls follow the reading direction of the active language.
3. **Sorting:** the account and category lists sort by name or created date, ascending or descending, by activating the column header. Activating the active column toggles the direction. The asset list keeps its sortable columns: asset number, name, and registration date.
4. **Default order:** every list opens newest first. Accounts and categories are ordered by creation time descending; assets are ordered by registration date descending.
5. **Paging after changes:** changing the sort returns to the first page. If the current page is beyond the last page (for example, after deleting the last row on the last page), the list shows the new last page instead of an empty page.
6. **Empty list:** a list with no rows shows its empty state and no pagination controls.
7. **Complete category options:** the categories offered in asset search, filtering, and the asset form always include every category, regardless of which page the category management screen is showing.
8. **Name sorting:** category name sorting uses the name shown in the active interface language; account name sorting uses the account's full name.

Out of scope: adding search or filters to the account or category screens, a page-size selector, changes to roles or deletion rules, and changes to other screens.

## Consequences
- All three registry lists show 10 rows per page.
- The account and category lists gain column sorting and the same pagination pattern as the asset list.
- The account and category screens need the total row count and the current page; the technical shape is decided later.
- The category data used to fill asset filters stays complete and independent of the management screen's current page.
- The default account and category order is no longer alphabetical; it is newest first.
- Changing a sort or deleting the last row on the last page must not leave the user on an empty page.

## Acceptance criteria
- **Given** 25 accounts, **When** the account list opens, **Then** 10 rows are shown, newest first, the range shows 1–10 of 25, and pages 1–3 are reachable with 5 rows on page 3.
- **Given** exactly 10 accounts, **When** the account list opens, **Then** one page is shown with all 10 rows, and the previous and next controls are disabled.
- **Given** 45 matching assets, **When** the asset list opens, **Then** 10 rows are shown, newest first by registration date, and page 5 holds the remaining 5.
- **Given** the account list, **When** the admin activates the name column, **Then** the rows sort by name ascending from page 1; activating it again sorts descending.
- **Given** the category list, **When** the admin activates the created-date column, **Then** the rows sort by created date and the direction can be toggled.
- **Given** the third page of a list, **When** the admin changes the sort, **Then** the list returns to page 1 with the new order.
- **Given** the only row on the last page is deleted, **When** the list refreshes, **Then** it shows the new last page instead of an empty page.
- **Given** a list with no rows, **When** it renders, **Then** the empty state is shown and no pagination controls appear.
- **Given** more categories than fit on one management page, **When** the admin opens the asset filter or the asset form, **Then** every category is available as an option.
- **Given** Arabic is active, **When** the pagination renders, **Then** the previous/next controls follow the Arabic reading direction.
