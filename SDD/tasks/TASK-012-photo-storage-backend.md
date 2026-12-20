# TASK-012: Implement private local-disk photo storage with validation, non-guessable keys, atomic replacement, and authenticated serving

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** None
- **Sources:** [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-038](../ARCHITECTURE.md#arch-038), [DB-013](../DATABASE.md#db-013)
- **Touches:** backend/src/modules/storage, backend/test/storage
- **Thread:** None
- **Issue:** [#118](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/118)

## What

Create the storage module that validates optional JPG and PNG photos, stores them privately outside the web root under non-guessable keys, replaces them atomically, and serves them only to authenticated requests.

**Out of scope:** Attaching photo operations to asset endpoints ([TASK-013](TASK-013-assets-core-backend.md)) and photo input UI ([TASK-016](TASK-016-asset-form-frontend.md)).

## Why

[PRD-020](../prds/PRD-020-asset-photo.md) makes one photo optional and limits it to JPG or PNG at most 5 MB; [PRD-025](../prds/PRD-025-map-asset-details.md) requires the map details panel to show photos. [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md) selects local disk behind a storage abstraction with private directory, non-guessable keys, authenticated serving, and atomic replacement, while [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) fixes the byte threshold.

## How

1. Define a `StorageService` interface and `LocalDiskStorageAdapter` under `backend/src/modules/storage/` using `UPLOADS_DIR`; ensure the directory exists and is writable at startup, reject paths outside it, and never statically serve it.
2. Implement `PhotoValidator`: accept at most one file, allow extensions `.jpg`, `.jpeg`, and `.png`, verify magic bytes match JPEG (`FF D8 FF`) or PNG (`89 50 4E 47 0D 0A 1A 0A`), enforce size at most 5,242,880 bytes, and return `PHOTO_TOO_LARGE` 413, `PHOTO_TYPE_INVALID` 415, `PHOTO_REQUIRED` 400, or `PHOTO_COUNT_INVALID` 400.
3. Implement storage operations that ignore the client filename, generate a cryptographically random key plus validated extension, write the buffer to a temporary file inside the uploads directory and atomically rename it, and expose remove-by-key.
4. Implement replacement helpers so the new file is written first, the database update happens next, and the previous file is deleted only after the update succeeds; if the database update fails, delete the new file and keep the old photo intact.
5. Add `GET /api/v1/photos/:key` in the storage module requiring an authenticated session, validating key format against non-guessable stored names with no path traversal, streaming stored bytes with the stored content type and `X-Content-Type-Options: nosniff`, returning 401 unauthenticated and 404 for unknown or invalid keys.
6. Add tests using a temporary uploads directory for valid JPEG and PNG, a file of exactly 5,242,880 bytes accepted and one extra byte rejected, mismatched magic bytes or extension, multiple files rejected, traversal-like filename rejected without writing outside the directory, atomic replacement failure keeping the old file, authenticated serving, anonymous 401, unknown key 404, and redaction of file bytes from logs.

## Acceptance criteria

- **Given** a single valid JPEG or PNG of at most 5,242,880 bytes, **When** stored, **Then** a random key filename is created inside `UPLOADS_DIR` and the original client filename is not used.
- **Given** a file of 5,242,881 bytes, **When** validated, **Then** storage rejects it with 413 `PHOTO_TOO_LARGE` and writes nothing.
- **Given** a file whose extension is `.jpg` but whose bytes are not JPEG, or an unsupported extension, **When** validated, **Then** storage rejects it with 415 `PHOTO_TYPE_INVALID`.
- **Given** more than one uploaded file, **When** validated, **Then** it is rejected with 400 `PHOTO_COUNT_INVALID`.
- **Given** an asset's photo is replaced and the database update fails, **When** the failure occurs, **Then** the new file is removed and the previously stored file remains readable.
- **Given** an authenticated request for a stored key, **When** `GET /api/v1/photos/:key` is called, **Then** the image bytes and correct content type return with `nosniff`; **Given** no session, **Then** 401; **Given** an unknown key, **Then** 404.
- **Given** a traversal string in a key or client filename, **When** processed, **Then** no file outside `UPLOADS_DIR` is read or written.
- **Given** the storage codebase, **When** type-check, lint, and tests run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-012 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-17
- **Finished:** 2026-12-17
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/storage/storage.service.ts | Modified | `STORAGE_SERVICE` token, `StorageService` interface (`savePhoto`, `openPhoto`, `removePhoto`, `replacePhoto`), stored-key validation, and content-type helpers replacing the v1 service (How 1, 3-5; [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](../ARCHITECTURE.md#arch-038)). |
| backend/src/modules/storage/photo-validator.service.ts | Created | `PhotoValidator` applying the shared limits/magic-byte validation and mapping failures to `PHOTO_TOO_LARGE` 413, `PHOTO_TYPE_INVALID` 415, `PHOTO_REQUIRED` 400, and `PHOTO_COUNT_INVALID` 400; client filenames with path syntax are rejected (How 2; [PRD-020](../prds/PRD-020-asset-photo.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)). |
| backend/src/modules/storage/local-disk-storage.adapter.ts | Created | `LocalDiskStorageAdapter` implementing `StorageService` and `OnModuleInit`: creates and verifies writable `UPLOADS_DIR` at startup, writes a temporary file and atomically renames it under a 256-bit random hex key plus validated extension, ignores the client filename, confines keys to `UPLOADS_DIR`, and runs write new -> database update -> delete old with cleanup on update failure (How 1, 3, 4; [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](../ARCHITECTURE.md#arch-038), [DB-013](../DATABASE.md#db-013)). |
| backend/src/modules/storage/photos.controller.ts | Created | Authenticated `GET /api/v1/photos/:key` streaming stored bytes with the stored content type, `Content-Length`, `X-Content-Type-Options: nosniff`, and `Cache-Control: private, max-age=300`; unknown or invalid keys return 404 (How 5; [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md)). |
| backend/src/modules/storage/storage.module.ts | Modified | Registers `PhotosController`, `PhotoValidator`, `LocalDiskStorageAdapter`, and the `STORAGE_SERVICE` alias; exports `STORAGE_SERVICE` and `PhotoValidator` for downstream modules (How 1). |
| backend/src/modules/storage/asset-photo.service.ts | Deleted | Obsolete v1 storage service with no remaining imports, replaced by the v2 abstraction (How 1). |
| backend/src/app.module.ts | Modified | Registers `StorageModule` in the application module while preserving the parallel `CategoriesModule` import (out-of-Touches wiring; How 1). |
| backend/test/storage/env.setup.ts | Created | Test environment defaults using temporary `UPLOADS_DIR` and `LOG_DIR` (How 6). |
| backend/test/storage/jest.config.json | Created | Jest configuration for the storage suite under `backend/test/storage` (How 6). |
| backend/test/storage/photo-storage.spec.ts | Created | Unit tests for startup directory handling, validation codes and thresholds, random-key storage, traversal rejection, open/remove, atomic replacement success and failure, and log redaction (How 1-4, 6; AC1-AC5, AC7, AC8). |
| backend/test/storage/photos-endpoint.spec.ts | Created | HTTP tests for authenticated JPEG/PNG streaming and headers, 401 without or with an invalid session, 404 for unknown, invalid, and traversal keys, and request-log redaction (How 5, 6; AC6-AC8). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a single valid JPEG or PNG of at most 5,242,880 bytes, When stored, Then a random key filename is created inside `UPLOADS_DIR` and the original client filename is not used. | `backend/test/storage/photo-storage.spec.ts > photo validation and local-disk storage > LocalDiskStorageAdapter save and serve operations > stores a valid JPEG under a random key inside UPLOADS_DIR and ignores the client filename`, `... > stores a valid PNG and a .jpeg upload with the matching content type`, `... > accepts a JPEG of exactly 5,242,880 bytes and stores the full file`; `... > PhotoValidator > validates one JPEG or PNG with allowed extensions and matching magic bytes`. | Pass |
| 2 | Given a file of 5,242,881 bytes, When validated, Then storage rejects it with 413 `PHOTO_TOO_LARGE` and writes nothing. | `backend/test/storage/photo-storage.spec.ts > photo validation and local-disk storage > PhotoValidator > accepts exactly 5,242,880 bytes and rejects 5,242,881 bytes with 413 PHOTO_TOO_LARGE`; `... > LocalDiskStorageAdapter save and serve operations > rejects 5,242,881 bytes with 413 PHOTO_TOO_LARGE and writes nothing`. | Pass |
| 3 | Given a file whose extension is `.jpg` but whose bytes are not JPEG, or an unsupported extension, When validated, Then storage rejects it with 415 `PHOTO_TYPE_INVALID`. | `backend/test/storage/photo-storage.spec.ts > photo validation and local-disk storage > PhotoValidator > rejects mismatched magic bytes for a JPG, JPEG, or PNG extension`, `... > rejects an unsupported or missing extension with 415 PHOTO_TYPE_INVALID`; `... > LocalDiskStorageAdapter save and serve operations > rejects mismatched magic bytes and unsupported extensions with 415 and writes nothing`. | Pass |
| 4 | Given more than one uploaded file, When validated, Then it is rejected with 400 `PHOTO_COUNT_INVALID`. | `backend/test/storage/photo-storage.spec.ts > photo validation and local-disk storage > PhotoValidator > rejects more than one file with 400 PHOTO_COUNT_INVALID`; `... > LocalDiskStorageAdapter save and serve operations > rejects multiple files with 400 PHOTO_COUNT_INVALID and writes nothing`. | Pass |
| 5 | Given an asset's photo is replaced and the database update fails, When the failure occurs, Then the new file is removed and the previously stored file remains readable. | `backend/test/storage/photo-storage.spec.ts > photo validation and local-disk storage > atomic photo replacement > keeps the old photo and removes the new file when the database update fails`, `... > keeps the old photo and removes the new file when validation of the replacement fails`, `... > removes the previous file only after the database update succeeds`, `... > writes the new photo when replacing an asset that had no previous photo`. | Pass |
| 6 | Given an authenticated request for a stored key, When `GET /api/v1/photos/:key` is called, Then the image bytes and correct content type return with `nosniff`; Given no session, Then 401; Given an unknown key, Then 404. | `backend/test/storage/photos-endpoint.spec.ts > GET /api/v1/photos/:key > streams stored JPEG bytes to an authenticated request with safe headers`, `... > streams stored PNG bytes with the stored image content type`, `... > returns 401 UNAUTHORIZED without a valid session`, `... > returns 404 PHOTO_NOT_FOUND for an unknown key, invalid key, and traversal attempt`. | Pass |
| 7 | Given a traversal string in a key or client filename, When processed, Then no file outside `UPLOADS_DIR` is read or written. | `backend/test/storage/photo-storage.spec.ts > photo validation and local-disk storage > PhotoValidator > rejects traversal-like client filenames as invalid photos`; `... > LocalDiskStorageAdapter save and serve operations > rejects a traversal-like client filename without writing outside UPLOADS_DIR`, `... > never reads or removes files outside UPLOADS_DIR through key traversal`; `backend/test/storage/photos-endpoint.spec.ts > GET /api/v1/photos/:key > returns 404 PHOTO_NOT_FOUND for an unknown key, invalid key, and traversal attempt`; `backend/test/storage/photo-storage.spec.ts > ... > log redaction of photo bytes > redacts uploaded file bytes and client filenames from structured logs`. | Pass |
| 8 | Given the storage codebase, When type-check, lint, and tests run, Then all pass. | Backend `yarn typecheck`, `yarn lint`, `yarn format:check` all pass; storage suite `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/storage/jest.config.json --runInBand` 2 suites / 31 tests pass; `yarn test --runInBand` 8 suites / 128 tests pass; `yarn test:common` build and 3 e2e suites / 31 tests pass. | Pass |

Commands run: backend `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed; `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/storage/jest.config.json --runInBand` -> 2 suites / 31 tests passed; `yarn test --runInBand` -> 8 suites / 128 tests passed; `yarn test:common` -> build and 3 suites / 31 tests passed. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is the backend private photo storage module, photo controller, module wiring, and storage tests; ran the storage Jest suite, full backend unit suites, common e2e suite, build, typecheck, lint, and format checks; cross-browser E2E, accessibility, and performance suites remain for checkpoints.

### Deviations
- **Out-of-Touches app wiring.** `backend/src/app.module.ts` (outside the listed Touches) was edited to import `StorageModule` so the API actually exposes `GET /api/v1/photos/:key`; the parallel [TASK-011](TASK-011-categories-backend.md) `CategoriesModule` registration was preserved.
- **Stricter client-filename traversal rejection.** Client filenames containing `/`, `\`, NUL, or a drive prefix are rejected with 415 `PHOTO_TYPE_INVALID` instead of being silently ignored, while still never being used in paths (How 3, AC7).
- **Key error code.** Unknown or invalid keys return 404 with `{ code: 'PHOTO_NOT_FOUND', message: 'Photo not found' }`; the task fixed the 404 status and the project error envelope requires a code.

### Follow-ups
- [TASK-013](TASK-013-assets-core-backend.md) must inject `STORAGE_SERVICE` and `PhotoValidator`, persist returned keys in `assets.photo_path` ([DB-013](../DATABASE.md#db-013)), use `savePhoto(file, { required: false })` for optional photos, use `replacePhoto(previousKey, file, update)` for atomic replacement, and render photo URLs as `/api/v1/photos/:key`.
- [TASK-022](TASK-022-backup-restore-and-log-operations.md) listed [TASK-012](TASK-012-photo-storage-backend.md) as its last not-Done dependency; with TASK-012 Done, re-check its gate and clear its `Blocked by` before marking it `Ready` (this skill does not edit other task files). [TASK-013](TASK-013-assets-core-backend.md) remains blocked by [TASK-011](TASK-011-categories-backend.md) still being In progress.
