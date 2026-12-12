# TASK-071: The users API returns a paginated, sortable account list

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-019](../ARCHITECTURE.md#arch-019), [DB-003](../DATABASE.md#db-003), [DB-004](../DATABASE.md#db-004)
- **Touches:** `backend/src/modules/users/dto/list-users-query.dto.ts`, `backend/src/modules/users/users.controller.ts`, `backend/src/modules/users/users.service.ts`, `backend/test/users.e2e-spec.ts`
- **Thread:** None
- **Issue:** [#77](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/77)

## What
`GET /api/v1/users` returns one page of accounts with `page`, `pageSize`, `sort`, and `order`, defaulting to 10 rows newest first.

**Out of scope:** the users screen ([TASK-072](TASK-072-users-list-pagination-and-sorting.md)), account mutations, role rules, and database changes (no migration is needed).

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) requires the account list to show 10 rows per page, newest first, with name and created-date sorting, and to expose the total and current page. The current endpoint returns every account sorted by name, so the screen cannot paginate or sort. [TDR-012](../tdrs/TDR-012-rest-api-openapi.md) and the asset list pattern define a validated query DTO and a `{ items, total, page, pageSize }` envelope.

## How
1. Add `backend/src/modules/users/dto/list-users-query.dto.ts` with `page` (default 1, minimum 1), `pageSize` (default 10, minimum 1, maximum 100), `sort` (`name` or `createdAt`, default `createdAt`), and `order` (`asc` or `desc`, default `desc`). Use `class-transformer`'s `@Type(() => Number)` and the same `class-validator` and Swagger decorators as `ListAssetsQueryDto`.
2. In `backend/src/modules/users/users.service.ts`, add `UserListResponse` (`items: UserResponse[]`, `total`, `page`, `pageSize`) and change `findAll(query: ListUsersQueryDto)` to return that shape. Use `findAndCount` with the existing credential-free `select`, a safe sort mapping (`name` or `createdAt`), the requested `ASC`/`DESC` order, and `skip`/`take`. Keep `findByEmail`, `findById`, `updatePassword`, and the CRUD methods unchanged.
3. In `backend/src/modules/users/users.controller.ts`, accept `@Query() query: ListUsersQueryDto` on `GET /users` and return `this.users.findAll(query)` directly. Update the Swagger summary to say the list is paginated and sortable.
4. Update `backend/test/users.e2e-spec.ts`: replace the `UsersResponse` shape with `{ items, total, page, pageSize }`, read account rows from `items`, and keep the existing credential-free and role-denial assertions. Add coverage for the default page (`page=1`, `pageSize=10`, newest first), a later page (page 3 has the expected remainder), `sort=name&order=asc`, and invalid `page`, `pageSize`, `sort`, or `order` returning 400. Create enough temporary accounts in the suite to exercise a later page without assuming the local seed count, and clean them up as the suite already does.
5. Run the backend type check, lint, format check, unit tests, and the users e2e spec.

## Acceptance criteria
- **Given** more than 10 accounts, **When** `GET /api/v1/users` is called with no query parameters, **Then** it returns 10 items, `page=1`, `pageSize=10`, the total count, and the newest `createdAt` first.
- **Given** a total that leaves fewer than 10 rows on the third page, **When** `page=3` is requested, **Then** only the remaining rows are returned with `page=3`.
- **Given** `sort=name&order=asc`, **When** the list is requested, **Then** the returned items are ordered by name ascending and the envelope keeps the requested page and page size.
- **Given** `sort=createdAt&order=asc`, **When** the list is requested, **Then** the oldest account is first.
- **Given** `page=0`, `pageSize=101`, `sort=email`, or `order=sideways`, **When** the list is requested, **Then** the API returns 400 with the standard error envelope.
- **Given** a Viewer, **When** the paginated list is requested, **Then** the API still returns 403 with no data.
- **Given** any listed account, **When** the response is inspected, **Then** it still contains no credential or forced-change fields.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Should the users and categories lists paginate on the server or in the browser?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Server-side pagination through the existing list endpoints | Yes | Yes |
| B | Client-side pagination after fetching every row | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen. This question was asked once for the [FEAT-001](../features/FEAT-001-foundation-access.md)/[FEAT-002](../features/FEAT-002-asset-registry.md) planning round.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/users/dto/list-users-query.dto.ts | Created | Validated `page`, `pageSize`, `sort`, and `order` with [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) defaults (How step 1) |
| backend/src/modules/users/users.service.ts | Modified | `findAll` returns `{ items, total, page, pageSize }` using `findAndCount`, safe columns, skip/take (How step 2) |
| backend/src/modules/users/users.controller.ts | Modified | `GET /users` accepts `ListUsersQueryDto` and returns the paginated envelope (How step 3) |
| backend/test/users.e2e-spec.ts | Modified | Updated the response shape and added default-page, page-3, sort, invalid-query, and role-denial coverage (How step 4) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Default request returns 10 items, page 1, pageSize 10, total, newest first | `GET /api/v1/users pagination and sorting > returns the default page with the newest accounts first` | Pass |
| 2 | Page 3 returns only the expected remaining rows | same describe > `returns the expected rows on page 3 without duplicating or skipping them` | Pass |
| 3 | `sort=name&order=asc` orders by name ascending and keeps the envelope | same describe > `sorts by name ascending and keeps the requested envelope` | Pass |
| 4 | `sort=createdAt&order=asc` puts the oldest account first | same describe > `sorts by created date ascending with the oldest account first` | Pass |
| 5 | Invalid `page`, `pageSize`, `sort`, or `order` returns 400 | same describe > `rejects invalid ... with 400` (4 cases) | Pass |
| 6 | A Viewer still receives 403 with no data | `role denial > returns 403 with no data for a Viewer on every users endpoint` | Pass |
| 7 | Listed accounts expose no credential or forced-change fields | `GET /api/v1/users > lists accounts with timestamps and no credential fields` | Pass |

Commands run: `yarn typecheck`: passed; `yarn lint`: passed; `yarn format:check`: passed; `yarn test`: 6 suites / 29 tests passed; `yarn test:e2e test/users.e2e-spec.ts`: 1 suite / 23 tests passed; `yarn build`: passed.

### Deviations
- The e2e page-3 test creates 25 temporary viewers and verifies the page slice and ordering across pages 1-3 instead of assuming a seed count, as required by How step 4.

### Follow-ups
- None.
