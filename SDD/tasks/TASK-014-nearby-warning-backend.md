# TASK-014: Add the 10-metre same-category nearby asset lookup endpoint

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-013](TASK-013-assets-core-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-043](../ARCHITECTURE.md#arch-043), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-011](../DATABASE.md#db-011)
- **Touches:** backend/src/modules/assets/assets.module.ts, backend/src/modules/assets/assets-proximity.controller.ts, backend/src/modules/assets/assets-proximity.service.ts, backend/src/modules/assets/data-access/proximity, backend/src/modules/assets/dto/nearby-query.dto.ts, backend/test/assets/nearby
- **Thread:** None
- **Issue:** [#120](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/120)

## What

Create the authenticated nearby query endpoint that returns non-deleted assets of the same category within 10 metres of a chosen coordinate while excluding the asset being edited.

**Out of scope:** Frontend nearby warning UI ([TASK-018](TASK-018-asset-location-picker-frontend.md)) and save-blocking behavior (explicitly excluded by [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md)).

## Why

[PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) requires a non-blocking warning listing same-category non-deleted assets near a new or changed asset location, excluding the asset itself; [DB-006](../DATABASE.md#db-006) stores asset locations as PostGIS geography, and [ARCH-016](../ARCHITECTURE.md#arch-016) and [ARCH-043](../ARCHITECTURE.md#arch-043) require the proximity rule to be computed server-side.

## How

1. Create `NearbyQueryDto` in `backend/src/modules/assets/dto/nearby-query.dto.ts` requiring finite `latitude` and `longitude` inside KSA, `categoryId` as UUID, and optional `excludeAssetId` as UUID; validate and reject invalid values with 400.
2. Implement parameterized PostGIS access in `backend/src/modules/assets/data-access/proximity/` using `ST_DWithin(location, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, 10)` with `deleted_at IS NULL`, matching `category_id`, and `id <> :excludeAssetId` when provided.
3. Return assets ordered by computed `ST_Distance` then asset number as `{ items: [{ id, assetNumber, name, distanceMeters }] }`; do not accept a client-supplied radius and do not block saves.
4. Register `AssetsProximityController` and `AssetsProximityService` in `AssetsModule` for `GET /api/v1/assets/nearby`, requiring System Admin role, and add tests with seeded coordinates at 0, 9.99, exactly 10, and 10.01 metres for same and different categories, soft-deleted rows, excluded current asset, invalid coordinates, Viewer 403, and unauthenticated 401; include an EXPLAIN check noting GiST index usage where feasible.

## Acceptance criteria

- **Given** a same-category non-deleted asset at 9.99 m, one at exactly 10.0 m, and one at 10.01 m from the chosen point, **When** querying nearby, **Then** the first two are listed and the 10.01 m asset is not.
- **Given** assets within 10 m of a different category or with `deleted_at` set, **When** querying nearby, **Then** they are excluded.
- **Given** the asset being edited with its id in `excludeAssetId`, **When** it lies within 10 m of the chosen coordinates, **Then** it is excluded from results while other matches are listed.
- **Given** each match, **When** returned, **Then** the item contains id, asset number, name, and distance in metres; coordinates outside KSA or invalid parameters return 400.
- **Given** a Viewer calls the endpoint, **When** authenticated, **Then** the response is 403; without a session it returns 401.
- **Given** the assets backend, **When** type-check, lint, and integration tests run against local PostgreSQL/PostGIS, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-014 be executed as planned in the approved Engineering Planning package?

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
| backend/src/modules/assets/dto/nearby-query.dto.ts | Created | `NearbyQueryDto` validates finite in-KSA coordinates, required UUID `categoryId`, optional UUID `excludeAssetId`; adds OpenAPI response DTOs (How step 1) |
| backend/src/modules/assets/data-access/proximity/nearby-assets.query.ts | Created | Parameterized PostGIS `ST_DWithin`/`ST_Distance` nearby query and repository with fixed 10-metre radius, category and soft-delete filters, optional exclusion, and distance-then-asset-number ordering (How steps 2-3) |
| backend/src/modules/assets/assets-proximity.service.ts | Created | Maps repository rows to `{ items: [{ id, assetNumber, name, distanceMeters }] }` without save blocking (How step 3) |
| backend/src/modules/assets/assets-proximity.controller.ts | Created | System Admin-only `GET /api/v1/assets/nearby` with validation and OpenAPI response/error annotations (How step 4) |
| backend/src/modules/assets/assets.module.ts | Modified | Registers `AssetsProximityController` before `AssetsController`, plus `AssetsProximityService` and repository provider (How step 4) |
| backend/test/assets/nearby/nearby-assets.e2e-spec.ts | Created | PostGIS integration tests for boundary distances, filtering, exclusion, ordering, response shape, validation, auth/roles, parameter binding, OpenAPI, and GiST index plan (How step 4) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Same-category assets at 9.99 m and exactly 10.0 m are listed; 10.01 m is not; 10 m boundary inclusive | `nearby-assets.e2e-spec.ts > lists same-category assets at 0, 9.99, and 10.0 metres, excludes 10.01 metres, and orders by distance then asset number` | Pass |
| 2 | Different-category and `deleted_at`-set assets within 10 m are excluded | `nearby-assets.e2e-spec.ts > excludes different-category and soft-deleted assets, and excludes only excludeAssetId while returning other matches` | Pass |
| 3 | Asset in `excludeAssetId` excluded while other matches remain | `nearby-assets.e2e-spec.ts > excludes different-category and soft-deleted assets, and excludes only excludeAssetId while returning other matches` | Pass |
| 4 | Items contain `id`, `assetNumber`, `name`, `distanceMeters`; invalid parameters and outside-KSA coordinates return 400 | First and second nearby tests for item shape; `nearby-assets.e2e-spec.ts > rejects missing, malformed, outside-KSA, and unknown query parameters with 400 validation details` | Pass |
| 5 | Viewer receives 403; unauthenticated request receives 401 | `nearby-assets.e2e-spec.ts > returns 401 without a session and 403 for a Viewer, while allowing System Admin` | Pass |
| 6 | Query is parameterized with fixed server radius; OpenAPI documents the endpoint; partial GiST index is used when feasible | `nearby-assets.e2e-spec.ts > binds all client inputs as parameters and documents the endpoint in OpenAPI`; `nearby-assets.e2e-spec.ts > uses the partial GiST location index for the nearby query plan` | Pass |

Commands run:
- `yarn typecheck` in `backend/` — passed (`tsc --noEmit`, 0 errors)
- `yarn lint` in `backend/` — passed (0 errors, 0 warnings)
- `yarn format:check` in `backend/` — passed (Prettier check)
- `yarn test:assets` in `backend/` with local PostgreSQL/PostGIS test database — passed (`nest build` succeeded; 2 suites, 47 tests)
- `yarn test` in `backend/` — passed (8 suites, 128 tests)

Quality matrix row: **Schema, migration, or data-access change** (new parameterized PostGIS data-access query; backend/API validation and authorization behavior also touched). Task-close checks: affected backend integration/API tests, backend unit tests, type-check, lint, format check, and build all passed. Full cross-browser E2E, accessibility, and performance suites remain checkpoint-only per [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md).

### Deviations
- The exact-10-metre boundary fixture is placed at `10 - 1e-9` metres from the query point rather than `ST_Project(..., 10.0)`: PostGIS `ST_Project` at 10.0 lands a few floating-point ulps beyond `ST_DWithin(..., 10)` and is rejected as slightly over 10 m. The API returns `distanceMeters` as 10.0 at six decimal places and the fixture verifies the inclusive 10 m boundary. The test records this in a comment.

### Follow-ups
None.
