# TASK-012: Implement private local-disk photo storage with validation, non-guessable keys, atomic replacement, and authenticated serving

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-038](../ARCHITECTURE.md#arch-038), [DB-013](../DATABASE.md#db-013)
- **Touches:** backend/src/modules/storage, backend/test/storage
- **Thread:** None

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

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-012 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-012 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
