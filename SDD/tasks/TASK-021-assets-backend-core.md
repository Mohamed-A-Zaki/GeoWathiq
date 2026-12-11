# TASK-021: The backend stores assets with a generated number, required location, and read-only dates

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-006](TASK-006-seed-admin-and-categories.md), [TASK-012](TASK-012-guards-csrf-and-forced-change.md), [TASK-019](TASK-019-categories-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-018](../prds/PRD-018-asset-deletion.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [DB-002](../DATABASE.md#db-002), [DB-005](../DATABASE.md#db-005), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-009](../DATABASE.md#db-009), [DB-010](../DATABASE.md#db-010), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-012](../ARCHITECTURE.md#arch-012), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-018](../ARCHITECTURE.md#arch-018)
- **Touches:** `backend/src/modules/assets/`, `backend/test/`
- **Thread:** None
- **Issue:** [#25](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/25)

## What
The backend creates, reads, updates, and hard-deletes assets with the eight required fields, an auto-generated number, a required geography point, and a server-set registration date.

**Out of scope:** the real photo upload ([TASK-022](TASK-022-asset-photo-storage.md)), search/filter/sort and the map feed ([TASK-023](TASK-023-asset-search-filter-and-map-feed.md)), the 50 m check ([TASK-024](TASK-024-nearby-asset-check.md)), and the asset screens ([TASK-027](TASK-027-assets-list-page.md)–[TASK-029](TASK-029-asset-form.md)).

## Why
[PRD-013](../prds/PRD-013-asset-core-data-fields.md) fixes the asset fields, [PRD-014](../prds/PRD-014-asset-statuses.md) the statuses, [PRD-017](../prds/PRD-017-asset-number-generation.md) the read-only number, [PRD-018](../prds/PRD-018-asset-deletion.md) the hard delete, [PRD-021](../prds/PRD-021-asset-location-requirement.md) the required location, and [PRD-023](../prds/PRD-023-asset-registration-date.md) the automatic date. [ARCH-005](../ARCHITECTURE.md#arch-005) and [ARCH-013](../ARCHITECTURE.md#arch-013) fix the service/repository flow, and [ARCH-016](../ARCHITECTURE.md#arch-016) places proximity SQL in `data-access/`.

## How
1. Create `backend/src/modules/assets/assets.controller.ts`, `assets.service.ts`, and DTOs for create, update, and list; reuse the entity in `assets/entities/`.
2. `POST /api/v1/assets` (admin) accepts name, categoryId, status (default `good`), location `{ lat, lng }`, notes, and `photoPath`; the number and dates are never accepted from the client. This task stores the supplied photo path; [TASK-022](TASK-022-asset-photo-storage.md) replaces that input with the multipart upload that produces it.
3. Validate the name, the existing category, the status enum, the latitude range `[-90, 90]`, the longitude range `[-180, 180]`, and the required location; store the point as `geography(Point,4326)` and read it back as `{ lat, lng }`.
4. `GET /api/v1/assets` (authenticated) returns a newest-first page using `page` and `pageSize` (default 20, maximum 100); [TASK-023](TASK-023-asset-search-filter-and-map-feed.md) adds search, filters, sort, and the map feed. `GET /api/v1/assets/:id` returns one asset.
5. `PATCH /api/v1/assets/:id` (admin) updates the editable fields and location but never the number, creator, or registration date; `DELETE /api/v1/assets/:id` (admin) hard-deletes the row.
6. Set `created_by_user_id` from the request user, return 404 for unknown ids, and add API tests for required fields, number format, status default, location bounds, update, and delete.

## Acceptance criteria
- **Given** a valid create request, **When** it is saved, **Then** the asset has an `AST-` number from the sequence, `created_at` set by the server, the chosen category/status/location, and the request user as creator.
- **Given** no location or an out-of-range latitude/longitude, **When** create or update is called, **Then** it returns 400 and nothing is saved.
- **Given** an existing asset, **When** an update includes `assetNumber` or `createdAt`, **Then** those values are ignored or rejected and the stored values stay unchanged.
- **Given** an asset, **When** it is deleted, **Then** the row is permanently removed and later reads return 404.
- **Given** a Viewer, **When** they call create, update, or delete, **Then** it returns 403.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
