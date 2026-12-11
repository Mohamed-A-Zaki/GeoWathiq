# TASK-024: The backend reports existing assets within 50 metres of a point

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-021](TASK-021-assets-backend-core.md)
- **Blocked by:** None
- **Sources:** [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [DB-006](../DATABASE.md#db-006), [ARCH-016](../ARCHITECTURE.md#arch-016)
- **Touches:** `backend/src/modules/assets/data-access/proximity.query.ts`, `backend/src/modules/assets/assets.controller.ts`, `backend/src/modules/assets/assets.service.ts`, `backend/test/`
- **Thread:** None
- **Issue:** [#28](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/28)

## What
A protected endpoint returns the existing assets within 50 metres of a chosen point, with their distance, so the form can warn before saving.

**Out of scope:** the form warning UI ([TASK-028](TASK-028-location-picker-and-nearby-warning.md)) and blocking duplicate registration (the warning is advisory).

## Why
[PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) fixes the 50 m inclusive threshold and the warn-only behavior; [DB-006](../DATABASE.md#db-006) stores the location as geography with a GiST index, and [ARCH-016](../ARCHITECTURE.md#arch-016) places the proximity SQL in the assets `data-access/` folder. Without this endpoint the duplicate warning cannot be computed.

## How
1. Add `backend/src/modules/assets/data-access/proximity.query.ts` with a query using `ST_DWithin(location, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, 50)` and `ST_Distance` for ordering.
2. Add `GET /api/v1/assets/nearby?lat=&lng=&excludeId=` for authenticated users; validate the coordinate ranges and the optional UUID.
3. Return `{ id, assetNumber, name, status, distanceMeters }` sorted by distance ascending; exclude `excludeId` so an edited asset does not warn against itself.
4. Add tests with points at 0 m, exactly 50 m, 50.1 m, and a point with no neighbours; verify the inclusive boundary, the exclusion, and the ordering.

## Acceptance criteria
- **Given** an existing asset exactly 50 metres from the point, **When** `/assets/nearby` is called, **Then** it is returned with a distance at or below 50.
- **Given** the nearest asset is 50.1 metres away, **When** the endpoint is called, **Then** it is not returned.
- **Given** several nearby assets, **When** the endpoint returns, **Then** the list is ordered by distance ascending.
- **Given** an asset being edited, **When** `excludeId` is that asset, **Then** it is omitted from the result.
- **Given** an out-of-range latitude or longitude, **When** the endpoint is called, **Then** it returns 400.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
