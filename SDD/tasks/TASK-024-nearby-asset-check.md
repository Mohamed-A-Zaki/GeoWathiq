# TASK-024: The backend reports existing assets within 50 metres of a point

- **Status:** Done
- **Date:** 2026-12-12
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

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/modules/assets/data-access/proximity.query.ts` | Created | PostGIS proximity query using `ST_DWithin` (50 m inclusive) and `ST_Distance`, nearest first, with optional exclusion ([ARCH-016](../ARCHITECTURE.md#arch-016), [DB-006](../DATABASE.md#db-006)) |
| `backend/src/modules/assets/dto/nearby-assets-query.dto.ts` | Created | Validates `lat` `[-90, 90]`, `lng` `[-180, 180]`, and the optional `excludeId` UUID (How step 2) |
| `backend/src/modules/assets/assets.service.ts` | Modified | Added `findNearby` and the `NearbyAsset`/`NearbyAssetsResponse` types (How step 3) |
| `backend/src/modules/assets/assets.controller.ts` | Modified | Added `GET /api/v1/assets/nearby` before `:id`, authenticated (How step 2) |
| `backend/test/assets.e2e-spec.ts` | Modified | Boundary, exclusion, ordering, no-neighbour, validation, and session tests (How step 4) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an existing asset exactly 50 metres from the point, when `/assets/nearby` is called, then it is returned with a distance at or below 50 | `assets.e2e-spec.ts > GET /api/v1/assets/nearby (TASK-024) > returns assets at 0 m and exactly 50 m, excludes 50.1 m, and orders by distance` (asserts inclusion and `distanceMeters ≈ 50`) | Pass |
| 2 | Given the nearest asset is 50.1 metres away, when the endpoint is called, then it is not returned | Same test (asserts the 50.1 m asset id is absent) | Pass |
| 3 | Given several nearby assets, when the endpoint returns, then the list is ordered by distance ascending | Same test (asserts 0 m before 50 m and non-decreasing distances) | Pass |
| 4 | Given an asset being edited, when `excludeId` is that asset, then it is omitted from the result | `assets.e2e-spec.ts > ... > omits the asset being edited when excludeId is that asset` | Pass |
| 5 | Given an out-of-range latitude or longitude, when the endpoint is called, then it returns 400 | `assets.e2e-spec.ts > ... > rejects out-of-range or missing coordinates and a non-UUID excludeId with 400` | Pass |

Extra checks: `... > returns an empty list for a point with no neighbours`; `... > requires a session` (401 `UNAUTHORIZED`); reads work for a Viewer session.

Commands run:
- `yarn typecheck` → exit 0
- `yarn lint` → exit 0, no findings
- `yarn build` → `Done`
- `yarn test --runInBand` → 3 suites, 15 tests passed
- `yarn test:e2e assets.e2e-spec` → 1 suite, 31 tests passed
- `yarn test:e2e` → 7 suites, 89 tests passed

### Deviations
- **Collection envelope:** the endpoint returns `{ items: NearbyAsset[] }`, matching the existing `/assets/map` shape in the same module; the How fixes the per-item fields and the ordering, and the envelope keeps the asset responses consistent for the next hooks task.
- **Exact boundary fixture:** tests build the 0 m/50 m/50.1 m points with PostGIS `ST_Project`, so the 50 m inclusive boundary is exact rather than approximated in JavaScript.

### Follow-ups
- None.

