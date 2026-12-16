# TASK-013: Implement asset CRUD APIs with automatic asset number, immutable registration date, status rules, and soft delete

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-012](TASK-012-photo-storage-backend.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-012](TASK-012-photo-storage-backend.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-018](../ARCHITECTURE.md#arch-018), [ARCH-041](../ARCHITECTURE.md#arch-041), [ARCH-044](../ARCHITECTURE.md#arch-044), [DB-002](../DATABASE.md#db-002), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-008](../DATABASE.md#db-008), [DB-010](../DATABASE.md#db-010), [DB-011](../DATABASE.md#db-011), [DB-013](../DATABASE.md#db-013), [DB-015](../DATABASE.md#db-015), [DB-018](../DATABASE.md#db-018)
- **Touches:** backend/src/modules/assets/assets.module.ts, backend/src/modules/assets/assets.controller.ts, backend/src/modules/assets/assets.service.ts, backend/src/modules/assets/dto, backend/test/assets
- **Thread:** None

## What

Create the assets module with create, read, update, soft-delete, and photo attach or remove endpoints enforcing approved asset fields, automatic number and registration date immutability, free status changes, and KSA location validity.

**Out of scope:** Nearby warning query ([TASK-014](TASK-014-nearby-warning-backend.md)), list search and map feed ([TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md)), dashboard endpoint ([TASK-026](TASK-026-dashboard-aggregates-backend.md)), and asset UI ([TASK-016](TASK-016-asset-form-frontend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md), [TASK-025](TASK-025-asset-list-search-ui.md)).

## Why

[PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), and [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md) define asset fields, automatic numbering, immutable registration date, and status rules; [PRD-018](../prds/PRD-018-asset-soft-deletion.md) and [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md) make deletion soft with retained rows and photos. [PRD-014](../prds/PRD-014-asset-statuses.md) sets the default status, [PRD-020](../prds/PRD-020-asset-photo.md) makes photo optional, and [PRD-033](../prds/PRD-033-map-location-capture.md) and [PRD-021](../prds/PRD-021-asset-location-requirement.md) require an in-KSA location.

## How

1. Create `AssetsModule`, `AssetsController`, `AssetsService`, DTOs, and tests injecting `Repository<Asset>`, `CategoriesService`, and `StorageService`; expose `POST /api/v1/assets` (JSON or multipart with one optional `photo`), `GET /api/v1/assets/:id`, `PATCH /api/v1/assets/:id`, `DELETE /api/v1/assets/:id`, `POST /api/v1/assets/:id/photo`, and `DELETE /api/v1/assets/:id/photo`.
2. Implement create for System Admin only: validate trimmed name 1 to 100 code points with duplicates allowed, existing category, status enum defaulting to `good`, location within the KSA polygon, optional notes up to 1,000 code points, and optional single validated photo; generate UUID v7 id in the app, let the database default generate `asset_number` and `created_at`, record `created_by_user_id` from the session, and reject read-only fields from input.
3. Return `AssetResponse` containing id, asset number, name, category id and bilingual names, status, latitude and longitude, photo URL when a photo exists pointing to `/api/v1/photos/:key`, notes, registration timestamp as UTC ISO, and creator id; never return storage paths or hashes.
4. Implement update for System Admin only: accept name, category id, status, location, and notes with the same validation; reject or ignore asset number, registration date, deleted state, and creator changes; allow any status-to-any-status transition with no reason or history; return 404 for missing or soft-deleted assets on detail, update, delete, and photo routes.
5. Implement photo attach/replace/remove using the storage helper sequence: validate and write the new file, update `photo_path`, then delete the old file; remove the new file if the database update fails; soft delete sets `deleted_at = now()` only, returns 204, retains the row and photo, and has no restore or purge route.
6. Expose a public `AssetsService` aggregate method returning non-deleted total and counts grouped by category id and status for the dashboard module; add Jest/Supertest tests with real PostgreSQL/PostGIS for both roles, field limits, auto number format and immutability, registration date unchanged after edit, status change, and soft delete, default status, any-to-any transitions, KSA inside and outside, photo attach/replace/remove and failure cleanup, soft-delete 404 exclusions and retention, and aggregate scoping to non-deleted rows.

## Acceptance criteria

- **Given** a System Admin creates an asset without a status, **When** saved, **Then** status is `good`, `asset_number` is generated in `AST-` plus padded sequence form, and `created_at` is generated by the database.
- **Given** an existing asset, **When** `PATCH` edits name, category, status, location, or notes, **Then** `asset_number` and `created_at` stay unchanged and every status transition is accepted.
- **Given** a create or edit request includes `assetNumber`, `createdAt`, or `deletedAt`, **When** validated, **Then** the request is rejected and nothing changes.
- **Given** location coordinates outside Saudi Arabia or a missing location, **When** creating or updating, **Then** the API returns 400 with the field code and no row is written.
- **Given** an asset with a photo, **When** a replacement photo is uploaded and the database update fails, **Then** the new file is removed and the old photo remains; **When** the replacement succeeds, **Then** the old file is removed and the new URL is returned.
- **Given** a System Admin deletes an asset, **When** confirmed, **Then** the response is 204, the row and photo remain in storage, `deleted_at` is set, and detail, update, delete, and photo endpoints return 404 thereafter.
- **Given** an authenticated Viewer, **When** reading asset detail, **Then** the response is 200; **When** calling create, update, delete, or photo mutations, **Then** 403.
- **Given** the assets codebase, **When** type-check, lint, and integration tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-012](TASK-012-photo-storage-backend.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-013 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-013 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
