# TASK-022: Asset photos are validated, stored per asset, served, and cleaned up

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/modules/storage/storage.service.ts` | Created | Local-disk `saveAssetPhoto`, `deleteAssetPhoto`, `resolveAssetPhoto`, and `openAssetPhoto` behind the storage boundary (How step 1; [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](../ARCHITECTURE.md#arch-038)) |
| `backend/src/modules/storage/storage.module.ts` | Created | Exports `StorageService` to the assets module (How step 1) |
| `backend/src/modules/storage/asset-photo.service.ts` | Created | 5 MiB/JPEG-PNG-WebP rules, magic-byte check, Multer options, content interceptor, and named upload error mapping (How step 2; [ARCH-038](../ARCHITECTURE.md#arch-038)) |
| `backend/src/modules/assets/assets.controller.ts` | Modified | `FileInterceptor('photo')` on create/replace, authenticated photo stream endpoint, multipart OpenAPI docs, and `photoUrl` responses (How steps 3–4) |
| `backend/src/modules/assets/assets.service.ts` | Modified | Writes the photo before the row, rolls it back on failure, replaces then removes the old file, and removes the file after delete while logging cleanup failures (How step 3; [DB-013](../DATABASE.md#db-013)) |
| `backend/src/modules/assets/assets.module.ts` | Modified | Imports `StorageModule` |
| `backend/src/modules/assets/dto/create-asset.dto.ts` | Modified | Removed the client `photoPath` input and parses the multipart `location` JSON string |
| `backend/src/modules/assets/dto/update-asset.dto.ts` | Modified | Removed the client `photoPath` input and parses the multipart `location` JSON string |
| `backend/.gitignore` | Modified | Ignores local `uploads/` and test `test-uploads/` files |
| `backend/package.json`, `backend/yarn.lock` | Modified | Added `multer` and `@types/multer` (How step 1) |
| `backend/test/assets.e2e-spec.ts` | Modified | Existing CRUD tests now send multipart create requests with a real photo |
| `backend/test/asset-photos.e2e-spec.ts` | Created | Upload validation, storage, replacement/delete cleanup, and photo endpoint coverage (How step 5) |
| `backend/test/fixtures/photos.ts` | Created | Small JPEG/PNG/WebP fixtures plus wrong-type, mismatched-byte, and over-limit files |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a JPEG/PNG/WebP under 5 MiB, When an asset is created, Then the file is stored under `assets/<asset-id>/` and the row's `photo_path` points to it | `asset-photos.e2e-spec.ts > stores each accepted image type under assets/<asset-id>/ with a photoUrl`; `assets.e2e-spec.ts > POST ... creates an asset with a generated number...` | Pass |
| 2 | Given a wrong MIME type or a file over 5 MiB, When it is uploaded, Then the request is rejected with a named error and no file or row is created | `asset-photos.e2e-spec.ts > rejects a wrong MIME type with 415 INVALID_PHOTO_TYPE and saves nothing`; `> rejects a file whose bytes do not match its MIME type with 415`; `> rejects a file over 5 MiB with 413 PHOTO_TOO_LARGE and saves nothing` (row and asset-folder counts unchanged) | Pass |
| 3 | Given an asset with a photo, When a new photo replaces it, Then the row points to the new file and the old file is removed | `asset-photos.e2e-spec.ts > removes the previous file when a photo is replaced` | Pass |
| 4 | Given an asset with a photo, When the asset is deleted, Then the file is removed from disk | `asset-photos.e2e-spec.ts > removes the stored file when the asset is deleted` | Pass |
| 5 | Given an authenticated request to `/assets/:id/photo`, When the file exists, Then it is returned with the correct content type; a missing file returns 404 | `asset-photos.e2e-spec.ts > returns the stored photo with its content type`; `> requires a session and returns 404 for an unknown asset`; `> returns 404 PHOTO_NOT_FOUND when the stored file is missing` | Pass |

Extra checks: a create without a photo returns 400 `PHOTO_REQUIRED` and saves nothing; a Viewer is still blocked from create/replace; the existing asset CRUD suite (19 tests) still passes with multipart create requests.

Commands run:
- `yarn typecheck` → pass.
- `yarn lint` → pass, no findings.
- `yarn format:check` → pass.
- `yarn build` → `Done`.
- `yarn test --runInBand` → 3 suites, 15 tests passed.
- `yarn test:e2e assets.e2e-spec` → 1 suite, 19 tests passed.
- `yarn test:e2e asset-photos.e2e-spec` → 1 suite, 10 tests passed.
- `yarn test:e2e` → 7 suites, 77 tests passed.

### Deviations
- **`photoUrl` shape:** responses return the API-relative `/assets/<id>/photo` (relative to `/api/v1`), matching the frontend API base (`frontend/src/shared/config/env.ts`) and the acceptance wording `/assets/:id/photo`. [TASK-029](TASK-029-asset-form.md) can combine it with `env.apiUrl`.
- **Multipart location:** `location` arrives as text in `multipart/form-data`, so the create/update DTOs parse it from a JSON string into `AssetLocationDto`; the `{ lat, lng }` contract is unchanged.
- **Named upload errors:** `PHOTO_REQUIRED` (400), `INVALID_PHOTO_TYPE` (415), `PHOTO_TOO_LARGE` (413), and `INVALID_PHOTO_UPLOAD` (400) are returned in the approved error envelope.
- **`photoPath` retained:** asset responses keep the internal `photoPath` and add `photoUrl`; [TASK-029](TASK-029-asset-form.md) uses `photoUrl` for display.
- **Test and ignore files beyond the How list:** the existing `assets.e2e-spec.ts` had to move to multipart because `photoPath` is no longer a client input, and `backend/.gitignore` now ignores upload directories.
- **`.env.example` unchanged:** `UPLOADS_DIR` was already documented; no new environment variable was needed.

### Follow-ups
- None.
