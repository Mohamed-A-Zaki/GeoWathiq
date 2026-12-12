# TASK-023: Asset search, filters, pagination, sorting, and the map feed are served

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-021](TASK-021-assets-backend-core.md)
- **Blocked by:** None
- **Sources:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [DB-011](../DATABASE.md#db-011), [ARCH-018](../ARCHITECTURE.md#arch-018)
- **Touches:** `backend/src/modules/assets/assets.controller.ts`, `backend/src/modules/assets/assets.service.ts`, `backend/src/modules/assets/data-access/`, `backend/test/`
- **Thread:** None
- **Issue:** [#27](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/27)

## What
The asset API supports the shared search, category/status filters, page/pageSize, sorting, and a lightweight map feed over the same filters.

**Out of scope:** the filter bar and list UI ([TASK-026](TASK-026-shared-asset-filter-bar.md), [TASK-027](TASK-027-assets-list-page.md)), map markers ([TASK-031](TASK-031-map-markers-status-and-clustering.md)), and the dashboard aggregates ([TASK-034](TASK-034-dashboard-counts-backend.md)).

## Why
[PRD-022](../prds/PRD-022-asset-search-and-filtering.md) requires search by number/name/category and filter by category/status; [PRD-026](../prds/PRD-026-map-search-and-filtering.md) applies the same filters to map markers. [TDR-012](../tdrs/TDR-012-rest-api-openapi.md) requires pagination on list endpoints, and [DB-011](../DATABASE.md#db-011) supplies the trigram and btree indexes.

**Follow-up:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) changes the default asset page size from 20 to 10; [TASK-078](TASK-078-assets-ten-row-page-size.md) implements it. The search, filter, sort, and map rules in this task stay as recorded.

## How
1. Extend `GET /api/v1/assets` with `search`, `categoryId`, `status`, `page`, `pageSize`, `sort`, and `order`; default `page=1`, `pageSize=20`, `sort=createdAt`, `order=desc`, and cap `pageSize` at 100.
2. Search with a case-insensitive partial match on `asset_number`, `name`, and the joined category name; combine filters with AND; validate the status enum and UUID; return `{ items, total, page, pageSize }` with category name and `photoUrl`.
3. Allow only `assetNumber`, `name`, and `createdAt` for sorting, mapping them to safe column names; return 400 for any other value.
4. Add `GET /api/v1/assets/map` with the same `search`, `categoryId`, and `status` filters but no pagination; return `{ id, assetNumber, name, status, lat, lng }` for all matching assets. Declare this route before `/:id`.
5. Add tests for the first/last/over-range page, each filter, combined filters, search by number/name/category, allowed and rejected sort values, and the map feed counts.

## Acceptance criteria
- **Given** 45 matching assets, **When** page 1 with the default page size is requested, **Then** 20 items and `total=45` are returned; page 3 returns 5 items.
- **Given** a search term matching an asset number, name, or category, **When** it is applied, **Then** only matching assets are returned.
- **Given** category and status filters, **When** both are set, **Then** only assets matching both are returned.
- **Given** `sort=name&order=asc`, **When** the list is requested, **Then** items are ordered by name ascending; an unsupported sort field returns 400.
- **Given** map filters, **When** `/assets/map` is requested, **Then** all matching assets are returned with only id, number, name, status, and coordinates.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/modules/assets/dto/asset-filter-query.dto.ts` | Created | Shared `search`, `categoryId`, and `status` query fields for the list and map (How steps 1–4; [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md)) |
| `backend/src/modules/assets/dto/list-assets-query.dto.ts` | Modified | Adds the shared filters plus `sort`/`order` with the allowed fields and defaults (How steps 1, 3) |
| `backend/src/modules/assets/dto/map-assets-query.dto.ts` | Created | Map feed query: the shared filters with no pagination (How step 4) |
| `backend/src/modules/assets/assets.service.ts` | Modified | Case-insensitive search over number/name/category, AND filters, whitelisted sort, paginated envelope with `categoryName`, and the map feed (How steps 1–4) |
| `backend/src/modules/assets/assets.controller.ts` | Modified | Documents the extended list query and declares `GET /assets/map` before `/:id` (How step 4) |
| `backend/test/assets.e2e-spec.ts` | Modified | Pagination, each filter, combined filters, number/name/category search, allowed/rejected sort, and map feed tests (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given 45 matching assets, page 1 with the default page size returns 20 items and `total=45`; page 3 returns 5 items | `assets.e2e-spec.ts > GET /api/v1/assets search, filters, sort, and map (TASK-023) > returns 20 items and total=45 on page 1, 5 on page 3, and none over-range` | Pass |
| 2 | Given a search term matching an asset number, name, or category, only matching assets are returned | `... > matches the asset number, the name, or the category name` | Pass |
| 3 | Given category and status filters, only assets matching both are returned | `... > filters by category, by status, and by both together with AND` | Pass |
| 4 | Given `sort=name&order=asc`, items are ordered by name ascending; an unsupported sort field returns 400 | `... > sorts by name ascending and rejects an unsupported sort field` | Pass |
| 5 | Given map filters, `/assets/map` returns all matching assets with only id, number, name, status, and coordinates | `... > returns every matching asset from /assets/map with only marker fields`; `... > requires a session for the map feed` | Pass |

Extra checks: list rows include `categoryName` and `photoUrl`; the map route is matched before `:id`; `search`/`status` on the map returns only the matching points.

Commands run:
- `yarn typecheck` → exit 0
- `yarn lint` → exit 0, no findings
- `yarn build` → `Done`
- `yarn test --runInBand` → 3 suites, 15 tests passed
- `yarn test:e2e assets.e2e-spec` → 1 suite, 26 tests passed
- `yarn test:e2e` → 7 suites, 84 tests passed

### Deviations
- **Map feed envelope:** `GET /api/v1/assets/map` returns `{ items: [...] }`, matching the list's `items` key; the How named the item fields but not the envelope.
- **Category search without a join:** matching category names are resolved to their ids through the exported `CategoriesService` and combined with the number/name match, instead of joining `asset_categories`. This keeps the category entity out of the assets module ([ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-011](../ARCHITECTURE.md#arch-011)) with equivalent behavior.
- **No `data-access/` file:** the search/filter/sort queries use the injected asset repository's QueryBuilder ([ARCH-013](../ARCHITECTURE.md#arch-013)); [ARCH-016](../ARCHITECTURE.md#arch-016) reserves `data-access/` for the proximity SQL, which is [TASK-024](TASK-024-nearby-asset-check.md).

### Follow-ups
- The list and map resolve category names/matches by loading every category through `CategoriesService.findAll()`. This is fine for the small category set; a batched by-id/name lookup is a future refactor, related to the [TASK-021](TASK-021-assets-backend-core.md) follow-up.

