# TASK-072: The users screen pages and sorts accounts like the asset list

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-069](TASK-069-shared-list-pagination.md), [TASK-070](TASK-070-shared-sortable-header.md), [TASK-071](TASK-071-users-backend-list-pagination-sorting.md)
- **Blocked by:** None
- **Sources:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-032](../ARCHITECTURE.md#arch-032), [DS-016](../design-system/README.md#ds-016)
- **Touches:** `frontend/src/features/users/types.ts`, `frontend/src/features/users/api/users.api.ts`, `frontend/src/features/users/api/useUsers.ts`, `frontend/src/features/users/api/users.keys.ts`, `frontend/src/features/users/components/UsersTable.tsx`, `frontend/src/features/users/pages/UsersPage.tsx`, `frontend/src/features/users/pages/UsersPage.test.tsx`, `frontend/src/shared/i18n/locales/en/common.json`, `frontend/src/shared/i18n/locales/ar/common.json`
- **Thread:** None
- **Issue:** [#78](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/78)

## What
The users screen shows 10 accounts per page, newest first, with a range line, numbered pagination, and name/created-date sorting driven by the URL.

**Out of scope:** the users API ([TASK-071](TASK-071-users-backend-list-pagination-sorting.md)), account create/edit/reset/delete flows, search or filters on the users screen, and the categories/assets screens.

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) makes the account list use the asset list's pagination and sorting behavior with a fixed 10-row page. The current screen renders every account from the unpaginated response, has no range line, and its table headers are not sortable. [TASK-069](TASK-069-shared-list-pagination.md) and [TASK-070](TASK-070-shared-sortable-header.md) provide the shared controls this screen must use.

## How
1. In `frontend/src/features/users/types.ts`, add `UserSortField` (`name` or `createdAt`), `UserSortOrder` (`asc` or `desc`), `UserListParams` (`page`, `pageSize`, `sort`, `order`, all optional), and `UserListResult` with `items`, `total`, `page`, and `pageSize`.
2. In `frontend/src/features/users/api/users.api.ts`, change `fetchUsers(params: UserListParams = {})` to call `GET /users` with the params and return `UserListResult`. Remove the old `{ users }` response interface.
3. In `frontend/src/features/users/api/users.keys.ts`, make `list(params: UserListParams = {})` include the params in the key. Keep `all` for invalidation. In `useUsers.ts`, accept the params, pass them to `fetchUsers`, and use `usersKeys.list(params)`.
4. In `frontend/src/features/users/components/UsersTable.tsx`, add `sort`, `order`, and `onSort` props. Wrap the name and created-date headers in the shared `SortableHeader` from `TASK-070`, passing the translated label and accessible name. Set `aria-sort` on the corresponding `TableHead` exactly as the asset table does; email, role, and actions stay non-sortable.
5. In `frontend/src/features/users/pages/UsersPage.tsx`, read `page`, `sort`, and `order` from `useSearchParams` with defaults `1`, `createdAt`, and `desc`. Request `pageSize: 10`. Compute the page count, the first and last visible row, and render the existing header range line (for example "Showing 1–10 of 25") only when rows exist. Use the shared `ListPagination` from `TASK-069` with labels from the `common` namespace, and reset to page 1 when the sort changes. If a page beyond the last page is loaded, replace it with the last page, matching the asset list.
6. Render `data.items` for the table and keep the existing loading, empty, error, create, edit, reset-password, and delete behavior. An empty list keeps the empty state and shows no pagination controls.
7. Add `users.range` and `users.pagination` keys (`label`, `previous`, `next`, `goToPage`) to both `en/common.json` and `ar/common.json`, with the same Arabic-first wording and RTL behavior as the asset list.
8. Add `frontend/src/features/users/pages/UsersPage.test.tsx` with mocked `useUsers` coverage: 25 accounts shows 10 rows, the `1–10 of 25` range, and pages 1–3; page 3 shows 5 rows; the initial request uses `pageSize: 10`, `sort: 'createdAt'`, and `order: 'desc'`; activating the name header sends `sort=name&order=asc` and removes `page`; activating it again sends `order=desc`; a page beyond the last page falls back to the last page; an empty list shows the empty state and no pagination. Keep the existing dialog behavior covered by the current tests.
9. Run the frontend type check, lint, format check, and test suite.

## Acceptance criteria
- **Given** 25 accounts, **When** `/users` opens, **Then** 10 rows are visible, the range says 1–10 of 25, and pages 1–3 are reachable with 5 rows on page 3.
- **Given** the users screen opens, **When** the request is inspected, **Then** it sends `pageSize=10`, `sort=createdAt`, and `order=desc`.
- **Given** the name column, **When** it is activated, **Then** the rows sort by name ascending from page 1 and the URL carries `sort=name&order=asc`; activating it again sorts descending.
- **Given** the created-date column, **When** it is activated, **Then** the rows sort by created date and the direction toggles with `aria-sort` reflecting the active direction.
- **Given** the third page, **When** the sort changes, **Then** the screen returns to page 1 with the new order.
- **Given** the only row on the last page is deleted, **When** the list refreshes, **Then** the screen shows the new last page and never an empty page for existing accounts.
- **Given** no accounts, **When** the screen renders, **Then** the existing empty state appears and no pagination controls are shown.
- **Given** Arabic is active, **When** the pagination renders, **Then** the previous and next controls follow the Arabic reading direction.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Should the users list sort by name and created date only, or by more columns?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Name and created date only, matching the approved PRD | Yes | Yes |
| B | Every visible column, including email and role | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen (recorded in [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/users/types.ts | Modified | Added `UserSortField`, `UserSortOrder`, `UserListParams`, and `UserListResult` (How step 1) |
| frontend/src/features/users/api/users.api.ts | Modified | `fetchUsers(params)` now calls `GET /users` with params and returns the paginated envelope (How step 2) |
| frontend/src/features/users/api/users.keys.ts | Modified | `list(params)` now includes fixed-order paging/sort values (How step 3) |
| frontend/src/features/users/api/useUsers.ts | Modified | Accepts `UserListParams`, passes them to `fetchUsers`, and keys the query by them (How step 3) |
| frontend/src/features/users/components/UsersTable.tsx | Modified | Added sortable name/created-date headers with `aria-sort`; email, role, and actions stay non-sortable (How step 4) |
| frontend/src/features/users/pages/UsersPage.tsx | Modified | URL-driven paging/sorting, 10-row requests, range line, stale-page fallback, and shared pagination (How step 5) |
| frontend/src/shared/i18n/locales/en/common.json | Modified | Added users range, sort, and pagination labels (How step 7) |
| frontend/src/shared/i18n/locales/ar/common.json | Modified | Added the matching Arabic labels (How step 7) |
| frontend/src/features/users/pages/UsersPage.test.tsx | Created | Covers defaults, 25-account paging, last page, sorting, stale-page fallback, empty state, errors, and RTL arrows (How step 8) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | 25 accounts show 10 rows, `1–10 of 25`, and pages 1–3 with 5 rows on page 3 | `UsersPage` > defaults and last-page tests | Pass |
| 2 | The list request sends `pageSize=10`, `sort=createdAt`, and `order=desc` | defaults test asserts the mock call params | Pass |
| 3 | Activating Name sorts ascending from page 1 and toggles descending | name-sort test asserts URL, request params, and `aria-sort` | Pass |
| 4 | Activating Created sorts by date and toggles with `aria-sort` reflected | created-date test asserts both directions | Pass |
| 5 | Changing sort on page 3 returns to page 1 | name-sort test starts on page 3 and asserts `page` is removed | Pass |
| 6 | A page beyond the last page falls back to the last page | stale-page test renders `?page=99` and lands on page 3 | Pass |
| 7 | No accounts shows the empty state and no pagination | empty-state test asserts the message, no table, and no pagination nav | Pass |
| 8 | Arabic previous/next controls follow RTL | Arabic test asserts the right/left chevrons | Pass |

Commands run: `yarn typecheck`: passed; `yarn lint`: passed; `yarn format:check`: passed; `yarn test`: 18 suites / 108 tests passed; `yarn build`: passed with the pre-existing chunk-size warning.

### Deviations
- Added a `users.sort.label` translation key because the shared `SortableHeader` needs an accessible action name; the task's How step 7 only listed range and pagination keys.

### Follow-ups
- [TASK-073](TASK-073-users-list-pagination-e2e.md) still needs to update `e2e/support/api.ts` for the paginated `GET /users` response and add browser coverage.
