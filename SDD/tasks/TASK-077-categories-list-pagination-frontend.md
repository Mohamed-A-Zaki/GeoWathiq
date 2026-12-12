# TASK-077: The categories screen pages and sorts the management list

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-020](TASK-020-categories-frontend.md), [TASK-069](TASK-069-shared-list-pagination.md), [TASK-070](TASK-070-shared-sortable-header.md), [TASK-075](TASK-075-category-options-feed.md), [TASK-076](TASK-076-categories-list-pagination-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [DS-016](../design-system/README.md#ds-016), [DS-018](../design-system/README.md#ds-018), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-035](../ARCHITECTURE.md#arch-035)
- **Touches:** `frontend/src/features/categories/types.ts`, `frontend/src/features/categories/api/categories.api.ts`, `frontend/src/features/categories/api/categories.keys.ts`, `frontend/src/features/categories/api/useCategories.ts`, `frontend/src/features/categories/components/CategoriesTable.tsx`, `frontend/src/features/categories/pages/CategoriesPage.tsx`, `frontend/src/features/categories/pages/CategoriesPage.test.tsx`, `frontend/src/shared/i18n/locales/en/categories.json`, `frontend/src/shared/i18n/locales/ar/categories.json`
- **Thread:** None
- **Issue:** [#83](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/83)

## What
The categories screen shows one 10-row page with a range, numbered pagination, previous/next controls, and name or created-date sorting in the URL.

**Out of scope:** the backend list contract ([TASK-076](TASK-076-categories-list-pagination-backend.md)), the complete options feed ([TASK-075](TASK-075-category-options-feed.md)), the assets page-size change ([TASK-078](TASK-078-assets-ten-row-page-size.md)), and the categories pagination browser spec ([TASK-079](TASK-079-categories-list-pagination-e2e.md)).

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) makes the category management list behave like the account and asset lists: a fixed page of 10 rows, a visible range, numbered pages with previous/next, newest first by default, and name or created-date sorting. The categories screen currently renders every row and has no sorting, so the approved list behavior is not available yet. The account screen already implements the same URL, table, fallback, and test pattern that this task applies to categories.

## How
1. In `frontend/src/features/categories/types.ts`, add `CategorySortField = 'name' | 'createdAt'`, `CategorySortOrder = 'asc' | 'desc'`, `CategoryListParams` with optional `page`, `pageSize`, `sort`, and `order`, and `CategoryListResult { items: Category[]; total: number; page: number; pageSize: number }`, mirroring `frontend/src/features/users/types.ts`.
2. In `categories.api.ts`, add `fetchCategoriesPage(params)` that sends `page`, `pageSize`, `sort`, and `order` to `GET /asset-categories` and returns `CategoryListResult`; keep `fetchCategoryOptions()` from [TASK-075](TASK-075-category-options-feed.md) and the create, update, and delete calls unchanged.
3. In `categories.keys.ts`, normalize the list key values in a fixed order with defaults `page: 1`, `pageSize: 10`, `sort: 'createdAt'`, `order: 'desc'`, add `list(params)`, keep `options()`, and keep `all` as the root invalidated by the category mutations.
4. In `useCategories.ts`, keep `useCategories()` as the complete options query and add `useCategoriesPage(params)` using `categoriesKeys.list(params)` and `fetchCategoriesPage(params)`.
5. In `CategoriesTable.tsx`, add `sort`, `order`, and `onSort` props, render `SortableHeader` for the name and created-date columns with `t('sort.label', { column })`, render the created date with `formatDate(value, undefined, i18n.language)`, keep description and actions unsortable, and set `aria-sort` on sortable `TableHead` cells exactly as `UsersTable.tsx` does.
6. In `CategoriesPage.tsx`, apply the `UsersPage.tsx` URL state pattern: defaults page 1, page size 10, sort `createdAt`, order `desc`; parse `page`, `sort`, and `order`; call `useCategoriesPage(params)`; show the range line with `formatNumber`; render `ListPagination`; reset to page 1 on a sort change; fall back from a page beyond the last page; and keep the create, edit, and delete dialogs and the loading, empty, and error states.
7. Add `range`, `sort.label`, `columns.createdAt`, and `pagination.label`, `pagination.previous`, `pagination.next`, and `pagination.goToPage` to both `frontend/src/shared/i18n/locales/en/categories.json` and `frontend/src/shared/i18n/locales/ar/categories.json`, following the wording style of the `users` namespace.
8. Add `frontend/src/features/categories/pages/CategoriesPage.test.tsx` modeled on `UsersPage.test.tsx`, mocking `useCategoriesPage`: 25 categories on 3 pages, the last page with 5 rows, name sorting from page 3 resetting to page 1 and toggling direction, created-date sorting and its default toggle, the stale-page fallback, the empty state without pagination, the error state with retry, and the Arabic previous/next icons.
9. Run the frontend typecheck, lint, format check, tests, and build.

## Acceptance criteria
- **Given** 25 categories, **When** `/categories` opens, **Then** 10 rows are shown newest first, the range says `1–10 of 25`, and pages 1–3 are reachable with 5 rows on page 3.
- **Given** the third page, **When** the admin activates the name header, **Then** the URL drops `page`, sets `sort=name&order=asc`, the rows start at page 1 in ascending name order, and the name column reports `aria-sort="ascending"`.
- **Given** the name sort is active, **When** the admin activates the name header again, **Then** the order becomes `desc` and the name column reports `aria-sort="descending"`.
- **Given** the default created-date sort, **When** the admin activates the created-date header, **Then** the order becomes `asc`; activating it again removes `sort` and `order` and returns to newest first.
- **Given** a URL page beyond the last page such as `page=99`, **When** the page loads, **Then** it falls back to page 3 and shows the last 5 rows.
- **Given** no categories, **When** the page renders, **Then** the existing empty state appears and no pagination navigation is shown.
- **Given** the list request fails, **When** the error state renders, **Then** the retry control calls `refetch`.
- **Given** Arabic is active, **When** the pagination renders, **Then** the previous and next icons mirror the Arabic reading direction.
- **Given** the asset filter bar, the asset form, or the map filters, **When** they use `useCategories()`, **Then** they still receive every category from the options feed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources and the contracts recorded in [TASK-075](TASK-075-category-options-feed.md) and [TASK-076](TASK-076-categories-list-pagination-backend.md); no new options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/categories/types.ts` | Modified | Added `CategorySortField`, `CategorySortOrder`, `CategoryListParams`, and `CategoryListResult` (How step 1) |
| `frontend/src/features/categories/api/categories.api.ts` | Modified | Replaced the full-list helper with `fetchCategoriesPage()` and kept the options, create, update, and delete calls (How step 2) |
| `frontend/src/features/categories/api/categories.keys.ts` | Modified | Added normalized `list(params)` defaults and kept `all` plus `options()` (How step 3) |
| `frontend/src/features/categories/api/useCategories.ts` | Modified | Kept `useCategories()` on the complete options feed and added `useCategoriesPage()` (How step 4) |
| `frontend/src/features/categories/components/CategoriesTable.tsx` | Modified | Added name/created-date sorting, the created-date column, `SortableHeader`, and `aria-sort` (How step 5) |
| `frontend/src/features/categories/pages/CategoriesPage.tsx` | Modified | Added URL page sort state, the range line, numbered pagination, and stale-page fallback while keeping the dialogs and states (How step 6) |
| `frontend/src/shared/i18n/locales/en/categories.json` | Modified | Added `range`, `columns.createdAt`, `sort.label`, and the pagination labels (How step 7) |
| `frontend/src/shared/i18n/locales/ar/categories.json` | Modified | Added the Arabic range, created-date, sort, and pagination labels (How step 7) |
| `frontend/src/features/categories/pages/CategoriesPage.test.tsx` | Created | Covers the 25-category pages, sorting, fallback, empty, error, and RTL pagination behavior (How step 8) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | 25 categories show 10 newest-first rows, the `1–10 of 25` range, and three pages with 5 rows on page 3 | `CategoriesPage.test.tsx > shows 10 of 25 categories with three pages and requests defaults`; `... > shows the remaining five categories on the last page` | Pass |
| 2 | Activating name from page 3 resets to page 1 with `sort=name&order=asc` and `aria-sort="ascending"` | `... > sorts by name from page 1 and toggles the direction` | Pass |
| 3 | Activating name again changes the order to `desc` and reports `aria-sort="descending"` | `... > sorts by name from page 1 and toggles the direction` | Pass |
| 4 | Activating the default created-date header changes it to `asc`; activating again removes `sort` and `order` | `... > toggles created-date sorting and keeps aria-sort in sync` | Pass |
| 5 | `page=99` falls back to page 3 and shows the last 5 rows | `... > falls back from a page beyond the last page` | Pass |
| 6 | No categories shows the empty state without pagination | `... > shows the empty state without pagination` | Pass |
| 7 | A failed request shows the error state and retry calls `refetch` | `... > shows the load error and retries` | Pass |
| 8 | Arabic previous/next icons mirror the reading direction | `... > mirrors the previous and next arrows in Arabic` | Pass |
| 9 | `useCategories()` still returns every category from the options feed | Code inspection of `useCategories.ts`; the full frontend suite (including the asset filter, form, and map tests) passed | Pass |

Commands run: `npm run typecheck`, `npm run format:check`, `npm run lint`, `npm test`, and `npm run build` in `frontend/`; typecheck, lint, format, and build passed, and 19 test files / 116 tests passed, including 8 new `CategoriesPage` tests.

### Deviations
None.

### Follow-ups
- None.
