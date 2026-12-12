# TASK-079: Browser e2e proves the categories list pages and sorts

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md), [TASK-077](TASK-077-categories-list-pagination-frontend.md)
- **Blocked by:** None
- **Sources:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/categories-list.spec.ts`
- **Thread:** None
- **Issue:** [#85](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/85)

## What
A browser spec proves the categories management screen shows 10-row pages with a range and sorts by name and created date.

**Out of scope:** the assets browser e2e for the 10-row case (not planned; [TASK-078](TASK-078-assets-ten-row-page-size.md) covers it with the asset-list unit test and backend e2e), the backend and unit coverage of the category list ([TASK-075](TASK-075-category-options-feed.md)–[TASK-077](TASK-077-categories-list-pagination-frontend.md)), and the existing category CRUD browser coverage ([TASK-052](TASK-052-categories-e2e.md)).

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) requires the category management list to page, show a range, reset to page 1 when the sort changes, and toggle name and created-date sorting in the browser. [TDR-020](../tdrs/TDR-020-testing-strategy.md) and [ARCH-033](../ARCHITECTURE.md#arch-033) place the end-to-end coverage in `e2e/`, and the account list already has the equivalent `e2e/users-list.spec.ts` pattern. Without this spec, only unit and API tests would prove the category screen behavior.

## How
1. Create `e2e/categories-list.spec.ts` with `useEnglish(page)` in `test.beforeEach`, `createCleanup()` inside the test, and `signInAsAdmin(page)` before creating data.
2. Create 25 temporary categories through `api(page).createCategory()` with names prefixed `AAA category ${Date.now()} NN` so they sort together, and call `cleanup.category(category.id)` for each; keep the created IDs for the final cleanup check.
3. Read the complete category list through `api(page).getCategories()` after creation and use its length as the dynamic `total`; expect it to be at least 25.
4. Open `/categories` and assert the heading, 10 body rows, the range `Showing 1–10 of ${total}`, page 1 marked current, and the page buttons through the last page.
5. Go to page 2 and page 3, asserting the URL `page` parameter, the row count `Math.min(10, total - 10)` and `Math.min(10, total - 20)`, the matching `Showing` ranges, and the current page button.
6. From page 3, click `Sort by Name`; assert the URL drops `page`, sets `sort=name` and `order=asc`, the range returns to page 1, and polling the first table column shows ascending names; click `Sort by Name` again and poll for descending names.
7. Click `Sort by Created`; assert `sort=createdAt` and `order=asc`, then click it again and assert the URL removes `sort` and `order` and the created column reports newest first. Poll row counts where the table updates asynchronously.
8. In `finally`, call `cleanup.run(page)`; after cleanup, read the options feed through `api(page).getCategories()` and assert none of the created IDs remain.

## Acceptance criteria
- **Given** 25 temporary categories plus the existing categories, **When** `/categories` opens, **Then** page 1 shows 10 body rows, the range says `1–10 of ${total}`, and page 1 is marked current.
- **Given** the same list, **When** page 2 is opened, **Then** it shows `Math.min(10, total - 10)` rows with the range `11–${Math.min(20, total)} of ${total}`.
- **Given** the same list, **When** page 3 is opened, **Then** it shows `Math.min(10, total - 20)` rows with the range `21–${Math.min(30, total)} of ${total}`.
- **Given** page 3 is open, **When** the admin activates the name sort, **Then** the URL has `sort=name&order=asc`, no `page`, page 1 is shown, and the first column is ascending; a second activation makes it descending.
- **Given** the name sort is active, **When** the admin activates the created-date sort, **Then** the URL has `sort=createdAt&order=asc`; a second activation removes `sort` and `order`.
- **Given** the spec finishes or fails, **When** cleanup runs, **Then** all temporary categories are removed and the options feed no longer returns their IDs.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Derived from the Approved specs listed in Sources and the test-depth decision recorded in [TASK-078](TASK-078-assets-ten-row-page-size.md); no new options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `e2e/categories-list.spec.ts` | Created | Creates 25 temporary categories, then proves page 1/2/3 ranges and row counts, name and created-date sorting, URL state, and cleanup through the options feed (How steps 1-8) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Page 1 shows 10 rows, `1-10 of ${total}`, and the current page | `categories-list.spec.ts > pages, ranges, and sorts categories` | Pass |
| 2 | Page 2 shows `Math.min(10, total - 10)` rows and the `11-${Math.min(20, total)}` range | Same test | Pass |
| 3 | Page 3 shows `Math.min(10, total - 20)` rows and the `21-${Math.min(30, total)}` range | Same test | Pass |
| 4 | Name sort from page 3 resets to page 1 with `sort=name&order=asc`, then toggles to descending | Same test | Pass |
| 5 | Created-date sort sets `sort=createdAt&order=asc`; a second activation removes both parameters and reports newest first | Same test | Pass |
| 6 | Cleanup removes all 25 temporary categories from the options feed | Same test after `cleanup.run(page)` | Pass |

Commands run: `npm run test:e2e -- categories-list.spec.ts` in the repository root (1 passed, 9.5s) and `prettier --config backend/.prettierrc --check e2e/categories-list.spec.ts` (passed).

### Deviations
None.

### Follow-ups
None.
