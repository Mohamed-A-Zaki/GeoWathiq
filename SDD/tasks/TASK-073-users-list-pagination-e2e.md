# TASK-073: Browser coverage for users list pagination and sorting

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-072](TASK-072-users-list-pagination-and-sorting.md)
- **Blocked by:** None
- **Sources:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/support/api.ts`, `e2e/users-list.spec.ts`
- **Thread:** None
- **Issue:** [#79](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/79)

## What
A Playwright spec proves the users screen pages, sorts, and shows the range in a real browser, and the shared e2e API helper still reads the paginated users response.

**Out of scope:** the users API implementation ([TASK-071](TASK-071-users-backend-list-pagination-sorting.md)), the screen implementation ([TASK-072](TASK-072-users-list-pagination-and-sorting.md)), categories/assets pagination (the [FEAT-002](../features/FEAT-002-asset-registry.md) planning round), and changes to account dialogs.

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) defines user-visible list behavior that unit tests alone cannot prove in a browser. [TDR-020](../tdrs/TDR-020-testing-strategy.md) and [ARCH-033](../ARCHITECTURE.md#arch-033) put browser coverage in `e2e/`. The users API now returns `{ items, total, page, pageSize }`, so the shared `api(page).listUsers()` helper used by the existing management spec must read all pages instead of the removed `{ users }` shape.

## How
1. In `e2e/support/api.ts`, update `listUsers()` to request `/users` with `pageSize=100`, `sort=name`, and `order=asc`, read `{ items, total, page, pageSize }`, and loop pages until every item is collected. Keep the `UserResponse[]` return type so `e2e/users.spec.ts` continues to work.
2. Create `e2e/users-list.spec.ts` with `useEnglish(page)` in `test.beforeEach` and a `createCleanup()` per test. Sign in as the admin.
3. Create 25 temporary Viewers through `api(page).createUser` with unique emails and names that sort together (for example `AAA list 01` through `AAA list 25`), and register each id with `cleanup.user(id)`. Read the total through the helper.
4. Open `/users`; assert the table body has 10 rows, the range shows `Showing 1–10 of {total}`, page 1 is current, and the page-3 control exists when `total` is at least 21. Click page 2 and assert the next 10 rows; when `total` is at least 21, click page 3 and assert the remaining `total - 20` rows (capped at 10).
5. Activate the `Name` header; assert the URL carries `sort=name&order=asc`, the list returns to page 1, and the visible names are in ascending order. Activate it again; assert `order=desc` and the descending order.
6. In `finally`, call `cleanup.run(page)` so the 25 temporary accounts are removed.
7. Run `npx playwright test e2e/users-list.spec.ts` and then the existing users spec and the full e2e command.

## Acceptance criteria
- **Given** more than 10 accounts, **When** the admin opens `/users`, **Then** the browser shows 10 rows and `Showing 1–10 of {total}`.
- **Given** at least 21 accounts, **When** the admin opens page 3, **Then** the remaining rows are shown and page 3 is marked current.
- **Given** the name header, **When** it is clicked, **Then** the URL uses `sort=name&order=asc`, the list returns to page 1, and the visible names ascend; a second click uses `order=desc`.
- **Given** the browser spec finishes or fails, **When** cleanup runs, **Then** all 25 temporary accounts are deleted.
- **Given** the paginated users API, **When** the existing `e2e/users.spec.ts` runs, **Then** `api(page).listUsers()` still returns every account and the existing management assertions pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/support/api.ts | Modified | `listUsers()` reads the paginated users response, requests `pageSize=100&sort=name&order=asc`, and loops until every account is collected (How step 1) |
| e2e/users-list.spec.ts | Created | Browser coverage for 10-row pages, ranges, page 2/3 navigation, name sorting, RTL-safe labels, and cleanup (How steps 2-6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | More than 10 accounts show 10 rows and `Showing 1–10 of {total}` | `yarn test:e2e e2e/users-list.spec.ts` | Pass |
| 2 | Page 3 shows the remaining rows and marks page 3 current | same spec | Pass |
| 3 | Name sorting uses `sort=name&order=asc`, returns to page 1, and toggles descending | same spec; `expect.poll` waits for the refetched order | Pass |
| 4 | Cleanup removes all 25 temporary accounts after success or failure | same spec's post-cleanup `listUsers()` assertion | Pass |
| 5 | `api(page).listUsers()` still returns every account for the existing management spec | `yarn test:e2e e2e/users.spec.ts` (1 passed, 1 skipped) | Pass |

Commands run: `yarn test:e2e e2e/users-list.spec.ts`: 1 passed; `yarn test:e2e e2e/users.spec.ts`: 1 passed, 1 skipped; `yarn test:e2e`: 13 passed, 1 skipped.

### Deviations
- With more than 7 pages the shared pagination intentionally shows a window (`1, 2, …, last`), so page 3 is not visible on page 1. The spec asserts page 3 after moving to page 2, which matches the approved shared component and still proves page-3 navigation. The How wording "page-3 control exists" on open was over-specific for a large existing dataset.
- `expect.poll` waits for the refetched sort order after the URL changes; the first draft read the table before TanStack Query replaced the previous page's data.

### Follow-ups
- If page 3 must always be visible on page 1 regardless of page count, that is a shared pagination design change ([PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)/[DS-016](../design-system/README.md#ds-016)/[TASK-069](TASK-069-shared-list-pagination.md)), not a TASK-073 change.
