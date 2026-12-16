# TASK-015: Implement shared asset list and map feed queries with Arabic-normalized search, filters, sorting, and clamped pagination

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-013](TASK-013-assets-core-backend.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-013](TASK-013-assets-core-backend.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-011](../DATABASE.md#db-011), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018)
- **Touches:** backend/src/modules/assets/assets.module.ts, backend/src/modules/assets/assets-search.controller.ts, backend/src/modules/assets/assets-search.service.ts, backend/src/modules/assets/data-access/search, backend/src/modules/assets/dto/asset-query.dto.ts, backend/test/assets/search
- **Thread:** None

## What

Deliver `GET /api/v1/assets` and `GET /api/v1/assets/map` from one shared query definition applying name and number search with Arabic normalization, category, status, Riyadh-date filters, stable sorting, fixed 10-row pagination, and page clamping.

**Out of scope:** Frontend list and filter UI ([TASK-025](TASK-025-asset-list-search-ui.md)), map page ([TASK-019](TASK-019-map-page-filters-details.md)), and dashboard aggregates ([TASK-026](TASK-026-dashboard-aggregates-backend.md)).

## Why

[PRD-022](../prds/PRD-022-asset-search-and-filtering.md) defines partial case-insensitive name and asset-number search with Arabic normalization, category and status filters, and inclusive registration-date bounds; [PRD-026](../prds/PRD-026-map-search-and-filtering.md) requires the map to use the same rules without pagination. [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) fixes 10-row pagination, sorting, and out-of-range page behavior, [PRD-042](../prds/PRD-042-date-display-and-timezone.md) fixes Riyadh date interpretation, and [DB-011](../DATABASE.md#db-011) provides trigram and partial indexes.

## How

1. Define `AssetListQueryDto` shared by list and map: optional `search`, `categoryId`, `status`, `from`, and `to` in `YYYY-MM-DD`; `sort` in `asset_number|name|created_at` default `created_at`; `order` in `asc|desc` default `desc`; `page` integer at least 1 default 1; reject invalid dates, `from > to`, invalid enum values, and unknown parameters with 400.
2. Implement the approved search normalization helper and escape LIKE wildcards (`%`, `_`, `\`) so search input is normalized for matching only; match partial case-insensitive substrings on stored `name_search` and `asset_number`, never on notes or category names, and never alter stored or displayed names.
3. Implement parameterized data-access queries under `backend/src/modules/assets/data-access/search/` for both list and map: combine all filters with AND, always exclude rows with `deleted_at IS NOT NULL`, and convert `from` and `to` to inclusive Riyadh day bounds (00:00:00+03 through 23:59:59.999+03) with either bound optional.
4. Implement `GET /api/v1/assets` returning `{ items: AssetResponse[], meta: { page, pageSize: 10, total, totalPages } }`, clamping an out-of-range page to the last page, returning page 1 with `totalPages: 0` and empty items when total is zero, and using a stable id tiebreaker; register `GET /api/v1/assets/map` returning all matching non-deleted assets unpaginated with minimal fields `{ id, assetNumber, name, status, categoryId, latitude, longitude }`; allow both authenticated roles.
5. Add Jest/Supertest integration tests for Arabic variant pairs matching without changing stored names, partial case-insensitive name and number search, literal `%` and `_`, each filter alone and combined with AND, inclusive Riyadh midnight boundaries and one-sided ranges, invalid dates and inverted ranges returning 400, sorting options and defaults, page beyond last clamping, zero-result shape, soft-deleted exclusion, map returning all matches, roles, and unauthenticated 401; include plan checks that trigram and partial indexes are usable.

## Acceptance criteria

- **Given** a stored asset named `الأشجار`, **When** searching `اشجار` or a documented normalization variant, **Then** the asset matches while the stored and displayed name remains `الأشجار`.
- **Given** an asset number, **When** searching a partial case-insensitive number fragment, **Then** matching assets are returned; **When** searching `%` or `_`, **Then** they are treated literally.
- **Given** filters for category, status, and a registration-date range, **When** queried, **Then** results satisfy all conditions with date bounds inclusive in Asia/Riyadh; a `from`-only or `to`-only range is valid and `from > to` returns 400.
- **Given** 23 matching assets, **When** listing page 3 with any allowed sort, **Then** 10 rows return with the expected ordering; **When** requesting page 99, **Then** the last page is returned with adjusted `meta.page`.
- **Given** no matching assets, **When** listing, **Then** `items` is empty, `meta.page` is 1, `meta.total` is 0, and `meta.totalPages` is 0.
- **Given** soft-deleted assets matching the query, **When** listing or loading the map feed, **Then** they never appear.
- **Given** matching assets more than 10, **When** calling `GET /api/v1/assets/map` with the same filters, **Then** every matching non-deleted asset returns unpaginated with the minimal map fields.
- **Given** the assets codebase, **When** type-check, lint, and integration tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-013](TASK-013-assets-core-backend.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-015 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-015 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
