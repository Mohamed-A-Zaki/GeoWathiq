# TASK-015: Implement shared asset list and map feed queries with Arabic-normalized search, relevance ordering, filters, sorting, and clamped pagination

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-013](TASK-013-assets-core-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-011](../DATABASE.md#db-011), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018)
- **Touches:** backend/src/modules/assets/assets.module.ts, backend/src/modules/assets/assets-search.controller.ts, backend/src/modules/assets/assets-search.service.ts, backend/src/modules/assets/data-access/search, backend/src/modules/assets/dto/asset-query.dto.ts, backend/test/assets/search
- **Thread:** None
- **Issue:** [#121](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/121)

## What

Deliver `GET /api/v1/assets` and `GET /api/v1/assets/map` from one shared query definition applying name and number search with Arabic normalization, category, status, Riyadh-date filters, fixed 10-row pagination with page clamping for the list, and relevance ordering for list searches (`sort=relevance` with exact, prefix, and partial match tiers). The map feed keeps the same matching/filter rules with no pagination and no relevance/sort parameter.

**Out of scope:** Frontend list and filter UI ([TASK-025](TASK-025-asset-list-search-ui.md)), map page ([TASK-019](TASK-019-map-page-filters-details.md)), and dashboard aggregates ([TASK-026](TASK-026-dashboard-aggregates-backend.md)).

## Why

[PRD-022](../prds/PRD-022-asset-search-and-filtering.md) defines partial case-insensitive name and asset-number search with Arabic normalization, category and status filters, and inclusive registration-date bounds; [PRD-026](../prds/PRD-026-map-search-and-filtering.md) requires the map to use the same matching rules without pagination; [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) fixes 10-row pagination, sorting, and out-of-range page behavior; [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) and [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md) add `sort=relevance` match-quality ordering for the list (exact → prefix → partial, newest-first ties, `order` ignored, empty-search fallback to `created_at desc`, explicit column sort override); [PRD-042](../prds/PRD-042-date-display-and-timezone.md) fixes Riyadh date interpretation, and [DB-011](../DATABASE.md#db-011) provides trigram and partial indexes.

## How

1. Define `AssetListQueryDto` for `GET /api/v1/assets`: optional `search`, `categoryId`, `status`, `from`, and `to` in `YYYY-MM-DD`; `sort` in `asset_number|name|created_at|relevance` default `created_at`; `order` in `asc|desc` default `desc`; `page` integer at least 1 default 1; reject invalid dates, `from > to`, invalid enum values, and unknown parameters with 400. Define the map feed query DTO with the shared `search`, `categoryId`, `status`, `from`, and `to` parameters only (no `sort`, `order`, or `relevance` parameter).
2. Implement the approved search normalization helper and escape LIKE wildcards (`%`, `_`, `\`) so search input is normalized for matching only; match partial case-insensitive substrings on stored `name_search` and `asset_number`, never on notes or category names, and never alter stored or displayed names; reuse the same normalized term for relevance tiers.
3. Implement parameterized data-access queries under `backend/src/modules/assets/data-access/search/` for both list and map: combine all filters with AND, always exclude rows with `deleted_at IS NOT NULL`, and convert `from` and `to` to inclusive Riyadh day bounds (00:00:00+03 through 23:59:59.999+03) with either bound optional.
4. Implement `GET /api/v1/assets` returning `{ items: AssetResponse[], meta: { page, pageSize: 10, total, totalPages } }`, clamping an out-of-range page to the last page, returning page 1 with `totalPages: 0` and empty items when total is zero, and using a stable id tiebreaker. When `sort=relevance`, classify each matching asset by its best tier across normalized name and asset number (exact complete value = tier 1, prefix = tier 2, partial anywhere = tier 3), order tiers ascending then `created_at desc` then the stable id tiebreaker, ignore `order` for ordering while still validating it as `asc|desc`, and when `search` is missing, empty, or whitespace-only return 200 ordered `created_at desc` with active filters applied and no error. Explicit `sort=name`, `sort=asset_number`, or `sort=created_at` overrides relevance even while searching; `GET /api/v1/assets/map` keeps returning all matching non-deleted assets unpaginated with minimal fields `{ id, assetNumber, name, status, categoryId, latitude, longitude }` and no relevance/sort parameter; allow both authenticated roles.
5. Add Jest/Supertest integration tests for Arabic variant pairs matching without changing stored names, partial case-insensitive name and number search, literal `%` and `_`, each filter alone and combined with AND, inclusive Riyadh midnight boundaries and one-sided ranges, invalid dates and inverted ranges returning 400, sorting options and defaults, `sort=relevance` tier ordering (exact full name/complete asset number before prefix before partial; best tier across both fields; Arabic-normalized exact matching), same-tier ties newest-first with stable paging across page boundaries, `order=asc|desc` ignored with relevance, explicit column sort overriding relevance, empty/whitespace/missing search fallback, page beyond last clamping, zero-result shape, soft-deleted exclusion, map returning all matches without sort/relevance, roles, and unauthenticated 401; include plan checks that trigram and partial indexes are usable.

## Acceptance criteria

- **Given** a stored asset named `الأشجار`, **When** searching `اشجار` or a documented normalization variant, **Then** the asset matches while the stored and displayed name remains `الأشجار`.
- **Given** an asset number, **When** searching a partial case-insensitive number fragment, **Then** matching assets are returned; **When** searching `%` or `_`, **Then** they are treated literally.
- **Given** filters for category, status, and a registration-date range, **When** queried, **Then** results satisfy all conditions with date bounds inclusive in Asia/Riyadh; a `from`-only or `to`-only range is valid and `from > to` returns 400.
- **Given** 23 matching assets, **When** listing page 3 with any allowed sort, **Then** 10 rows return with the expected ordering; **When** requesting page 99, **Then** the last page is returned with adjusted `meta.page`.
- **Given** no matching assets, **When** listing, **Then** `items` is empty, `meta.page` is 1, `meta.total` is 0, and `meta.totalPages` is 0.
- **Given** matching assets named "Light pole 14", "Light pole 140", and "Old light pole", **When** listing with `search=Light pole 14` and `sort=relevance`, **Then** the exact name match ranks first, the prefix match second, and the partial match last; an exact complete asset-number match likewise ranks before a partial asset-number match, and an Arabic-normalized exact name match takes the exact tier without changing the stored or displayed name.
- **Given** same-tier matching assets registered on different dates, **When** listing with `sort=relevance`, **Then** they return newest registration first, paging across more than one page repeats or skips no asset, and `order=asc` or `order=desc` produces the same order; an explicit `sort=name`, `sort=asset_number` or `sort=created_at` overrides relevance while searching.
- **Given** `sort=relevance` with missing, empty, or whitespace-only `search`, **When** listing with active filters, **Then** the response is 200, includes only matching non-deleted assets, and is ordered `created_at desc` without error; invalid `sort`/`order` values still return 400.
- **Given** soft-deleted assets matching the query, **When** listing or loading the map feed, **Then** they never appear.
- **Given** matching assets more than 10, **When** calling `GET /api/v1/assets/map` with the same filters, **Then** every matching non-deleted asset returns unpaginated with the minimal map fields, with no relevance/sort parameter or relevance order applied.
- **Given** the assets codebase, **When** type-check, lint, and the quality-matrix required checks for the changed scope run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-015 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assets/assets.module.ts | Modified | Register the shared search controller, service, and repository ahead of proximity/assets routes so `/assets/map` resolves before `/assets/:id` (How steps 1, 4) |
| backend/src/modules/assets/dto/asset-query.dto.ts | Created | Shared `AssetFilterQueryDto`, `AssetListQueryDto` (`sort`, `order`, `page`), map query DTO, response/Swagger DTOs, date and date-range validators with error codes (How step 1) |
| backend/src/modules/assets/data-access/search/asset-search.query.ts | Created | Shared parameterized AND filter builder, LIKE/ILIKE wildcard escaping, Riyadh-day date bounds, count/list/map SQL builders, relevance tier expression, and `AssetsSearchRepository` (How steps 2–4) |
| backend/src/modules/assets/assets-search.service.ts | Created | Filter resolution and Arabic-normalized search term handling, list pagination clamping and zero-result shape, relevance/column sort selection, unpaginated map feed (How steps 2–4) |
| backend/src/modules/assets/assets-search.controller.ts | Created | `GET /api/v1/assets` and `GET /api/v1/assets/map` authenticated endpoints usable by both roles (How steps 1, 4) |
| backend/test/assets/search/search.e2e-spec.ts | Created | 15 PostgreSQL/PostGIS Supertest integration tests covering every acceptance criterion, including EXPLAIN usability of trigram and partial indexes (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Arabic variant search matches without altering stored/displayed name | `search.e2e-spec.ts` Arabic normalization search test | Pass |
| 2 | Partial case-insensitive asset-number search; literal `%` and `_` | `search.e2e-spec.ts` number-fragment and literal-wildcard tests | Pass |
| 3 | AND-combined category/status/date filters; inclusive Riyadh bounds; one-sided ranges; `from > to` 400 | `search.e2e-spec.ts` combined-filter, Riyadh-boundary, and invalid-query tests | Pass |
| 4 | 23 matching assets page 3 returns 10 rows; page 99 clamps to last page with adjusted `meta.page` | `search.e2e-spec.ts` pagination and clamping test | Pass |
| 5 | Zero-result shape `items: []`, `meta.page: 1`, `total: 0`, `totalPages: 0` | `search.e2e-spec.ts` zero-result assertion in pagination/sorting test | Pass |
| 6 | Relevance tiers exact > prefix > partial across name and asset number; Arabic exact match takes exact tier | `search.e2e-spec.ts` relevance ordering tests (name, number, Arabic) | Pass |
| 7 | Same-tier ties newest-first with stable id paging across pages; `order` ignored; explicit sort overrides relevance | `search.e2e-spec.ts` tie/paging/stability and override tests | Pass |
| 8 | `sort=relevance` with missing/empty/whitespace search returns 200 `created_at desc` with filters; invalid sort/order/dates 400 | `search.e2e-spec.ts` fallback and invalid-query tests | Pass |
| 9 | Soft-deleted assets excluded from list and map | `search.e2e-spec.ts` soft-delete assertions in filter and map tests | Pass |
| 10 | Map returns all matching non-deleted assets unpaginated with minimal fields and no sort/relevance parameter | `search.e2e-spec.ts` map feed test (12 matching items, unknown `sort`/`order` rejected) | Pass |
| 11 | Authenticated list/map allowed for both roles and 401 unauthenticated | `search.e2e-spec.ts` role and unauthenticated tests | Pass |
| 12 | Typed, linted, test-verified change per quality matrix | Commands below | Pass |

Quality matrix row: **Schema, migration, or data-access change** (changed scope: asset search/filter SQL data access and backend API; no schema change).

Commands run: `npm run typecheck` : Pass; `node node_modules/eslint/bin/eslint.js "{src,test}/**/*.ts"` : Pass (0 errors); `node node_modules/prettier/bin/prettier.cjs --check "src/**/*.ts" "test/**/*.ts"` : Pass; `npm run build` : Pass; `npm test -- --runInBand` : Pass (8 suites, 128 tests); `TEST_DATABASE_URL=... node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assets/jest-e2e.json --runInBand` : Pass (3 suites, 62 tests, including 15 new search tests against local PostgreSQL/PostGIS `geowathiq_test`). Checkpoint-level cross-browser E2E/performance suites are deferred to the feature checkpoint per [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md).

### Deviations
- None from the approved plan. The EXPLAIN plan test drops the competing partial `deleted_at IS NULL` indexes (`ix_assets_created_at`, `ix_assets_status`, `ix_assets_category_id`, `gix_assets_location`) inside a rolled-back transaction so PostgreSQL on the small test dataset proves both trigram GIN indexes (`gin_assets_name_search_trgm`, `gin_assets_asset_number_trgm`) can serve the real search query; regular plans assert `ix_assets_status` and `ix_assets_created_at`.

### Follow-ups
- None
