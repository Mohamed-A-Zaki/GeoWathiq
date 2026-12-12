# TASK-076: The categories management list returns one sorted page with its total

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-019](TASK-019-categories-backend.md), [TASK-075](TASK-075-category-options-feed.md)
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-028](../ARCHITECTURE.md#arch-028)
- **Touches:** `backend/src/modules/categories/categories.controller.ts`, `backend/src/modules/categories/categories.service.ts`, `backend/src/modules/categories/dto/list-categories-query.dto.ts`, `backend/test/categories.e2e-spec.ts`
- **Thread:** None
- **Issue:** [#82](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/82)

## What
The category list endpoint returns one page of categories with the total row count and server-side name or created-date sorting.

**Out of scope:** the complete options feed ([TASK-075](TASK-075-category-options-feed.md)), the categories screen pagination and sorting ([TASK-077](TASK-077-categories-list-pagination-frontend.md)), the assets page-size change ([TASK-078](TASK-078-assets-ten-row-page-size.md)), and the categories pagination browser spec ([TASK-079](TASK-079-categories-list-pagination-e2e.md)).

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) makes the category management list behave like the account and asset lists: 10 rows per page, newest first by default, name or created-date sorting in either direction, and a total for the range line and page buttons. [TDR-012](../tdrs/TDR-012-rest-api-openapi.md) requires list endpoints to expose pagination, and the account list already provides the approved query and response pattern. Without this change the categories screen cannot page or sort against the server.

## How
1. Add `backend/src/modules/categories/dto/list-categories-query.dto.ts` following `backend/src/modules/users/dto/list-users-query.dto.ts`: export `CATEGORY_SORT_FIELDS = ['name', 'createdAt'] as const`, `CATEGORY_SORT_ORDERS = ['asc', 'desc'] as const`, and a `ListCategoriesQueryDto` with `page = 1`, `pageSize = 10` (maximum 100), `sort = 'createdAt'`, and `order = 'desc'`, each validated with the same class-validator decorators used by the users DTO.
2. In `backend/src/modules/categories/categories.service.ts`, add `CategoryListResponse { items: CategoryResponse[]; total: number; page: number; pageSize: number }` and a `SORT_COLUMNS` map restricted to `name` and `createdAt`; add `findPage(query)` using `findAndCount` with the safe column, direction, `skip: (page - 1) * pageSize`, and `take: pageSize`.
3. Keep `findAll()` unchanged for the complete options feed and for the existing asset-module category lookups; the new page query must not replace it.
4. In `backend/src/modules/categories/categories.controller.ts`, change `GET /asset-categories` to accept `@Query() ListCategoriesQueryDto` and return `CategoryListResponse`; keep `GET /asset-categories/options` returning all categories by name and keep create, update, and delete admin-only and unchanged.
5. Update `backend/test/categories.e2e-spec.ts`: replace the list response interface with the paginated envelope, keep a separate interface for the `{ categories }` options response, and change the existing name-order list test to request the page envelope with `pageSize=100&sort=name&order=asc`.
6. Add e2e cases for the 25-category default page (10 newest first with `total=25`), page 3 (5 rows), name ascending, created-date ascending, page beyond the last page (empty items), invalid `page`, `pageSize`, `sort`, and `order` (400 `VALIDATION_ERROR`), Viewer access (200), missing session (401), and the unchanged complete options feed.
7. Run the backend typecheck, lint, build, unit tests, and the categories e2e suite.

## Acceptance criteria
- **Given** 25 categories, **When** an authenticated user requests `GET /api/v1/asset-categories` with no query, **Then** it returns 10 items, `total=25`, `page=1`, and `pageSize=10`, ordered by created date descending.
- **Given** the same 25 categories, **When** page 3 is requested, **Then** it returns the remaining 5 items and `total=25`.
- **Given** `sort=name&order=asc&pageSize=100`, **When** the list is requested, **Then** the items are ordered by name ascending.
- **Given** `sort=createdAt&order=asc`, **When** the list is requested, **Then** the oldest category is returned first.
- **Given** page 4 of 25 categories, **When** it is requested, **Then** the response has 0 items and the same total instead of an error.
- **Given** `page=0`, `pageSize=101`, `sort=email`, or `order=sideways`, **When** the list is requested, **Then** it returns 400 `VALIDATION_ERROR`.
- **Given** a Viewer session, **When** the list is requested, **Then** it returns 200; **Given** no session, **Then** it returns 401 `UNAUTHORIZED`.
- **Given** the options endpoint, **When** it is requested after pagination is added, **Then** it still returns all 25 categories sorted by name ascending.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources and the options-feed contract recorded in [TASK-075](TASK-075-category-options-feed.md); no new options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/modules/categories/dto/list-categories-query.dto.ts` | Created | Validated page/pageSize/sort/order query with the [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) defaults (How step 1) |
| `backend/src/modules/categories/categories.service.ts` | Modified | Added `CategoryListResponse`, the safe sort-column map, and `findPage()`; kept `findAll()` for options (How steps 2–3) |
| `backend/src/modules/categories/categories.controller.ts` | Modified | `GET /asset-categories` now accepts the list query and returns the page envelope (How step 4) |
| `backend/test/categories.e2e-spec.ts` | Modified | Replaced the list envelope, added 25-row pagination/sorting/validation tests, and kept options coverage (How steps 5–6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | 25 categories, no query: 10 newest-first items, total 25, page 1, pageSize 10 | `categories.e2e-spec.ts > GET /api/v1/asset-categories > returns 10 newest-first rows with the total by default` | Pass |
| 2 | Page 3 returns the remaining 5 items and total 25 | `... > returns the remaining 5 rows on page 3` | Pass |
| 3 | `sort=name&order=asc&pageSize=100` orders by name ascending | `... > sorts by name ascending` compares the response to the stored name order | Pass |
| 4 | `sort=createdAt&order=asc` returns the oldest first | `... > sorts by created date ascending` | Pass |
| 5 | Page 4 of 25 returns 0 items and the same total | `... > returns an empty page beyond the last page with the same total` | Pass |
| 6 | `page=0`, `pageSize=101`, `sort=email`, `order=sideways` return 400 `VALIDATION_ERROR` | `... > rejects invalid pagination and sorting values with 400 VALIDATION_ERROR` | Pass |
| 7 | Viewer gets 200; no session gets 401 `UNAUTHORIZED` | `... > allows a Viewer to read the paginated list` and `... > returns 401 without a session cookie` | Pass |
| 8 | The options endpoint still returns all 25 categories sorted by name | `GET /api/v1/asset-categories/options > still returns every category sorted by name for admins and viewers` | Pass |

Commands run: `npm run typecheck`, `npm run format`, `npm run format:check`, `npm run lint`, `npm test`, `npm run test:e2e -- categories.e2e-spec.ts`, and `npm run build` in `backend/`; categories e2e 20 passed; backend unit 29 passed; build succeeded. The full backend e2e suite ran 116 tests with 115 passed and 1 unrelated failure in `assets.e2e-spec.ts > returns a newest-first page with total, page, and pageSize`; that test is sensitive to pre-existing assets older than its fixed 2026-01 fixture and was not touched by this task.

### Deviations
None. The 25-category fixture is created only for the pagination tests and removed by the existing cleanup.

### Follow-ups
- `backend/test/assets.e2e-spec.ts` newest-first test can fail when the database already has more than 100 newer assets; not a task yet.

