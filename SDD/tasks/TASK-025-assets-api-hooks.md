# TASK-025: The assets feature has typed API hooks for all asset operations

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-020](TASK-020-categories-frontend.md), [TASK-021](TASK-021-assets-backend-core.md), [TASK-023](TASK-023-asset-search-filter-and-map-feed.md), [TASK-024](TASK-024-nearby-asset-check.md)
- **Blocked by:** None
- **Sources:** [TDR-006](../tdrs/TDR-006-tanstack-query.md), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-032](../ARCHITECTURE.md#arch-032)
- **Touches:** `frontend/src/features/assets/api/`, `frontend/src/features/assets/types.ts`, `frontend/src/shared/lib/query/keys.ts`
- **Thread:** None
- **Issue:** [#29](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/29)

## What
The assets feature exposes typed TanStack Query hooks for listing, reading, creating, updating, deleting, the map feed, and the nearby check.

**Out of scope:** the list and form screens ([TASK-027](TASK-027-assets-list-page.md)–[TASK-029](TASK-029-asset-form.md)) and the filter bar ([TASK-026](TASK-026-shared-asset-filter-bar.md)).

## Why
[TDR-006](../tdrs/TDR-006-tanstack-query.md) requires server state through TanStack Query, [ARCH-030](../ARCHITECTURE.md#arch-030) places the Axios calls and per-feature query keys in the feature API folder, and [ARCH-019](../ARCHITECTURE.md#arch-019) duplicates the request/response types per app. Without this layer the screens would call Axios directly and invalidate inconsistently.

**Follow-up:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) changes the default asset page size in the assets query keys from 20 to 10; [TASK-078](TASK-078-assets-ten-row-page-size.md) implements it.

## How
1. Add `frontend/src/features/assets/types.ts` for asset summaries, details, list params/result, create/update payloads, map points, and nearby results.
2. Add `features/assets/api/assets.keys.ts` with a stable key factory for lists (including params), details, map feeds, and nearby results.
3. Add `features/assets/api/assets.api.ts` with functions for `GET /assets`, `GET /assets/:id`, `POST /assets` (multipart with `photo`), `PATCH /assets/:id` (multipart when a photo is supplied), `DELETE /assets/:id`, `GET /assets/map`, and `GET /assets/nearby`.
4. Add hooks `useAssets`, `useAsset`, `useCreateAsset`, `useUpdateAsset`, `useDeleteAsset`, `useMapAssets`, and `useNearbyAssets`; invalidate list, detail, map, and dashboard keys on mutations, and debounce the nearby hook at the call site.
5. Export the hooks through the feature's public `index.ts` and keep the types aligned with the OpenAPI responses.

## Acceptance criteria
- **Given** the assets feature, **When** a screen imports a hook, **Then** it comes through the feature's public entry and is fully typed.
- **Given** a create or update with a photo, **When** the mutation runs, **Then** it sends `multipart/form-data` with the file and the fields.
- **Given** a successful create, update, or delete, **When** the mutation resolves, **Then** the list, detail, map, and dashboard queries are invalidated.
- **Given** the nearby hook, **When** the coordinates change, **Then** only the latest request is used and the result is typed as a distance list.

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
| `frontend/src/shared/lib/query/keys.ts` | Created | Shared `dashboardKeys` root so an asset mutation can invalidate dashboard queries cross-feature (How step 4) |
| `frontend/src/features/assets/types.ts` | Created | Asset, list item/params/result, map point, nearby, and create/update payload types mirrored from the API (How step 1, [ARCH-019](../ARCHITECTURE.md#arch-019)) |
| `frontend/src/features/assets/api/assets.keys.ts` | Created | Stable list, detail, map, and nearby key factory with normalized params (How step 2) |
| `frontend/src/features/assets/api/assets.api.ts` | Created | List, read, multipart create/update, delete, map feed, and nearby API calls (How step 3) |
| `frontend/src/features/assets/api/assets.invalidation.ts` | Created | One invalidation helper for every asset view plus the dashboard (How step 4) |
| `frontend/src/features/assets/api/useAssets.ts` | Created | Paginated list query hook (How step 4) |
| `frontend/src/features/assets/api/useAsset.ts` | Created | Single-asset detail query hook (How step 4) |
| `frontend/src/features/assets/api/useCreateAsset.ts` | Created | Create mutation with invalidation (How step 4) |
| `frontend/src/features/assets/api/useUpdateAsset.ts` | Created | Update mutation with invalidation (How step 4) |
| `frontend/src/features/assets/api/useDeleteAsset.ts` | Created | Delete mutation with invalidation (How step 4) |
| `frontend/src/features/assets/api/useMapAssets.ts` | Created | Map feed query hook (How step 4) |
| `frontend/src/features/assets/api/useNearbyAssets.ts` | Created | Nearby query hook keyed by coordinates (How step 4) |
| `frontend/src/features/assets/index.ts` | Created | Public export for all hooks and types (How step 5) |
| `frontend/src/features/assets/api/assets.api.test.ts` | Created | API and multipart coverage |
| `frontend/src/features/assets/api/useAssetMutations.test.tsx` | Created | Invalidation coverage for create, update, and delete |
| `frontend/src/features/assets/api/useNearbyAssets.test.tsx` | Created | Latest-coordinates and distance-list typing coverage |
| `frontend/src/features/assets/api/public-entry.test.ts` | Created | Public-entry export coverage |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the assets feature, when a screen imports a hook, then it comes through the feature's public entry and is fully typed | `public-entry.test.ts > exposes every asset hook through the feature index`; `yarn typecheck` | Pass |
| 2 | Given a create or update with a photo, when the mutation runs, then it sends `multipart/form-data` with the file and the fields | `assets.api.test.ts > creates an asset as multipart with the photo and fields`; `... > updates an asset as multipart and omits fields that were not sent` (asserts `FormData` fields and `Content-Type: multipart/form-data`) | Pass |
| 3 | Given a successful create, update, or delete, when the mutation resolves, then the list, detail, map, and dashboard queries are invalidated | `useAssetMutations.test.tsx > invalidates the list, detail, map, and dashboard after create/update/delete` (asserts invalidation of `assetsKeys.all` and `dashboardKeys.all`) | Pass |
| 4 | Given the nearby hook, when the coordinates change, then only the latest request is used and the result is typed as a distance list | `useNearbyAssets.test.tsx > keeps only the latest coordinates and returns a typed distance list` (delayed old response cannot replace the latest data; `expectTypeOf` asserts `NearbyAsset[]`) | Pass |

Commands run:
- `yarn typecheck` (frontend): exit 0
- `yarn test` (frontend): 6 test files, 20 tests passed
- `yarn lint` (frontend): exit 0, no findings
- `yarn format:check` (frontend): all matched files pass
- `yarn build` (frontend): exit 0 (only the existing chunk-size warning)

### Deviations
- The dashboard key root lives in the shared query-keys file named in **Touches** because the dashboard feature is not built yet; the asset hooks invalidate that root, and the list/detail/map keys stay per-feature ([ARCH-030](../ARCHITECTURE.md#arch-030)).

### Follow-ups
- [TASK-035](TASK-035-dashboard-frontend.md) must key its summary query under `dashboardKeys.all` (`['dashboard']`) from `frontend/src/shared/lib/query/keys.ts`, so asset mutations refresh the dashboard ([TDR-006](../tdrs/TDR-006-tanstack-query.md)).
