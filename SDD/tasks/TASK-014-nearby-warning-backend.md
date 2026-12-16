# TASK-014: Add the 10-metre same-category nearby asset lookup endpoint

- **Status:** Blocked
- **Date:** 2026-12-17
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-013](TASK-013-assets-core-backend.md)
- **Blocked by:** Dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-013](TASK-013-assets-core-backend.md); clear when each listed dependency is `Done` (see [tasks/README.md ?6](README.md#6-execution-gate)).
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

- Dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-013](TASK-013-assets-core-backend.md); each must become `Done` before this task can start (see [tasks/README.md ?6](README.md#6-execution-gate)).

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
