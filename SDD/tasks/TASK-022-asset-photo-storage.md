# TASK-022: Asset photos are validated, stored per asset, served, and cleaned up

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-021](TASK-021-assets-backend-core.md)
- **Blocked by:** None
- **Sources:** [PRD-020](../prds/PRD-020-asset-photo.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-038](../ARCHITECTURE.md#arch-038), [DB-013](../DATABASE.md#db-013)
- **Touches:** `backend/src/modules/storage/`, `backend/src/modules/assets/`, `backend/.env.example`, `backend/test/`
- **Thread:** None
- **Issue:** [#26](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/26)

## What
The asset create/replace endpoints accept exactly one JPEG, PNG, or WebP photo up to 5 MiB, store it under the asset's folder, serve it, and remove the previous file on replace or delete.

**Out of scope:** the photo form and preview ([TASK-029](TASK-029-asset-form.md)), browser image editing, and object storage.

## Why
[PRD-020](../prds/PRD-020-asset-photo.md) requires exactly one photo per asset and [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md) chose local disk storage. [ARCH-038](../ARCHITECTURE.md#arch-038) fixes the accepted types, size, path, and cleanup, and [DB-013](../DATABASE.md#db-013) records the file lifecycle. Without this task an asset cannot satisfy its required-photo rule.

## How
1. Install `multer` and `@types/multer`; create `backend/src/modules/storage/storage.service.ts` with `saveAssetPhoto(assetId, file)`, `deleteAssetPhoto(path)`, and `resolveAssetPhoto(path)`.
2. Enforce the limits at the interceptor: `multipart/form-data` field `photo`, 5 MiB maximum, MIME JPEG/PNG/WebP, and a magic-byte check that rejects a mismatched file; store at `<UPLOADS_DIR>/assets/<asset-id>/<randomUUID>.<ext>`.
3. Change `POST /api/v1/assets` and `PATCH /api/v1/assets/:id` to use `FileInterceptor('photo')`; on create save the file before the row and delete it if the insert fails; on replace save the new file, update the row, then delete the previous file; on asset delete remove the row and then the file, logging a cleanup failure without restoring the deleted asset.
4. Add authenticated `GET /api/v1/assets/:id/photo` that streams the stored file with its content type and 404 when missing; include a `photoUrl` in asset responses.
5. Add tests with small fixtures for a valid upload, a wrong type, a file over 5 MiB, replacement cleanup, delete cleanup, and the photo endpoint.

## Acceptance criteria
- **Given** a JPEG/PNG/WebP under 5 MiB, **When** an asset is created, **Then** the file is stored under `assets/<asset-id>/` and the row's `photo_path` points to it.
- **Given** a wrong MIME type or a file over 5 MiB, **When** it is uploaded, **Then** the request is rejected with a named error and no file or row is created.
- **Given** an asset with a photo, **When** a new photo replaces it, **Then** the row points to the new file and the old file is removed.
- **Given** an asset with a photo, **When** the asset is deleted, **Then** the file is removed from disk.
- **Given** an authenticated request to `/assets/:id/photo`, **When** the file exists, **Then** it is returned with the correct content type; a missing file returns 404.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
