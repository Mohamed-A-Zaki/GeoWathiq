# PRD-036: Registry list pagination and sorting

- **Status:** Approved
- **Date:** 2026-12-12
- **Feature:** None (project-wide)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-012](PRD-012-account-core-fields.md), [PRD-015](PRD-015-asset-category-management.md), [PRD-022](PRD-022-asset-search-and-filtering.md)

## Context
The asset list already shows one page of rows with numbered pagination, a visible range, and sortable columns. The account list and the category management screen show every row on one page and have no sorting. The user wants the three registry lists to behave the same way, with a fixed page size of 10 rows. The account and category data sets are small today, but a growing registry still needs a predictable list behavior. The category list is also used to fill the asset filters, so paginating the management screen must not reduce the categories available in those filters.

## Options offered and your choice

**Q1. Page size**
**Question:** Is the page size fixed at 10 rows, or is 10 only the default with a user-selectable size?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Fixed 10 rows per page on all three lists | ✅ | ✅ |
| B | Default 10 rows with a page-size selector (10/20/50) | | |
| C | Not decided yet | | |

**Q2. Sorting**
**Question:** Do the account and category tables need column sorting like the asset table, or is the current alphabetical order enough?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep alphabetical order only; add pagination only | | |
| B | Add column sorting like the asset table | | ✅ |
| C | Not decided yet | | |

**Q3. Sortable columns**
**Question:** Which columns are sortable in the account and category tables? (Asset columns stay as they are: asset number, name, registration date.)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Accounts: name, email, role, created date; categories: name, created date | | |
| B | Accounts and categories: name and created date only; assets unchanged | | ✅ |
| C | Every visible column | | |
| D | Not decided yet | | |

**Q4. Default order**
**Question:** What order is shown when a list first opens?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Accounts and categories by name ascending; assets keep newest first | | |
| B | Newest first on all three lists | | ✅ |
| C | Not decided yet | | |

**Q5. Pagination details**
**Question:** Should the account and category lists use exactly the asset list's pagination details (range line plus numbered pages and previous/next), or page numbers only?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Exactly like the asset list: range line, numbered pages, previous/next | ✅ | ✅ |
| B | Numbered page buttons only, without the range line | | |
| C | Not decided yet | | |

**Outcome:** Approved: options A, B, B, B, and A chosen for Q1–Q5.

## Decision
The asset, account, and category lists share one list behavior:

1. **Page size:** each page shows 10 rows. The page size is fixed; there is no page-size selector.
2. **Pagination:** the same pattern as the asset list: a range line, numbered page buttons (with ellipses for long page sets), previous/next buttons, and a marked current page. Directional controls mirror with the page direction in Arabic and English.
3. **Sorting:** the account and category lists sort by name or created date, ascending or descending, by activating the column header. The asset list keeps its current sortable columns (asset number, name, registration date). Activating the active column toggles the direction.
4. **Default order:** every list opens newest first (created date descending). The account and category order is therefore no longer alphabetical by default.
5. **Paging after changes:** changing the sort returns to the first page. A page number beyond the last page (for example after deleting the last row on the last page) falls back to the new last page instead of showing an empty page.
6. **Empty list:** a list with no rows shows the existing empty state and no pagination controls.
7. **Complete category options:** the categories offered in asset search, filtering, and the asset form always include every category, regardless of which page the category management screen is showing.

Out of scope: adding search or filters to the account or category screens, a page-size selector, changes to account roles or deletion rules, and changes to other screens.

## Consequences
- The asset list page size changes from 20 to 10 in both the screen and the list request.
- The account and category list responses must expose the total number of rows and the current page so the screens can paginate; the technical shape is decided in the design and task steps.
- The account and category lists gain a server or client pagination path; the asset list already has one.
- The category data used to fill asset filters must stay complete and independent of the management screen's current page.
- Existing asset tasks and tests that assert 20 rows per page no longer match the approved page size and are updated when the work is planned.

## Acceptance criteria
- **Given** 25 accounts, **When** the account list opens, **Then** 10 rows are shown, newest first, the range shows 1–10 of 25, and pages 1–3 are reachable with 5 rows on page 3.
- **Given** an asset list with 45 matching assets, **When** it opens with the default page size, **Then** 10 rows are shown and page 5 holds the remaining 5.
- **Given** the account list, **When** the admin activates the name column, **Then** the rows sort by name ascending from page 1; activating it again sorts descending.
- **Given** the category list, **When** the admin activates the created-date column, **Then** the rows sort by created date and the direction can be toggled.
- **Given** the third page of a list, **When** the admin changes the sort, **Then** the list returns to page 1 with the new order.
- **Given** the only row on the last page is deleted, **When** the list refreshes, **Then** it shows the new last page instead of an empty page.
- **Given** a list with no rows, **When** it renders, **Then** the empty state is shown and no pagination controls appear.
- **Given** more categories than fit on one management page, **When** the admin opens the asset filter or the asset form, **Then** every category is available as an option.
- **Given** Arabic is active, **When** the pagination renders, **Then** the previous/next controls follow the Arabic reading direction.
