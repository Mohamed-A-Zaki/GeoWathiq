# TASK-025: The assets feature has typed API hooks for all asset operations

- **Status:** Ready
- **Date:** 2026-12-11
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
