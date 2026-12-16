# TASK-008: Centralize shared validation limits, localized field error codes, and the Saudi Arabia boundary check

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-003](TASK-003-frontend-platform-foundation.md)
- **Blocked by:** Q1 task-planning approval not recorded; Product Design / linked DS visual approval not recorded; dependencies not Done: [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-003](TASK-003-frontend-platform-foundation.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028), [DB-006](../DATABASE.md#db-006), [DB-009](../DATABASE.md#db-009), [DB-011](../DATABASE.md#db-011), [DS-023](../design-system/README.md#ds-023), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036)
- **Touches:** backend/src/common/validation, backend/src/common/location, backend/test/validation, frontend/src/shared/validation, frontend/src/shared/i18n/locales/ar/validation.json, frontend/src/shared/i18n/locales/en/validation.json
- **Thread:** None

## What

Create the shared validation constants, backend DTO decorators and field codes, mirrored frontend validators, and Saudi Arabia boundary check used by feature modules and forms.

**Out of scope:** Applying these limits inside specific DTOs and forms ([TASK-009](TASK-009-accounts-administration-backend.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-016](TASK-016-asset-form-frontend.md), [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-021](TASK-021-categories-administration-frontend.md)) and Arabic search normalization queries ([TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md)).

## Why

[PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), and [PRD-033](../prds/PRD-033-map-location-capture.md) require category, photo, and location rules, and [PRD-046](../prds/PRD-046-security-requirements-baseline.md) requires server-authoritative validation; [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) proposes the exact limits and length-counting rules. Having one backend constants source and one frontend mirror prevents endpoints and forms from drifting, while [ARCH-028](../ARCHITECTURE.md#arch-028) requires consistent field error codes.

## How

1. Define backend constants in `backend/src/common/validation/limits.ts` matching [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md): username trimmed 3 to 50 ASCII `A-Z a-z 0-9 . _ -` without whitespace, full name trimmed 1 to 100 code points, password 8 to 128 printable characters never trimmed, category Arabic name trimmed 1 to 100, category English name trimmed 1 to 100, category description optional trimmed up to 500, asset name trimmed 1 to 100, asset notes optional up to 1,000 code points, photo maximum 5,242,880 bytes, and allowed JPEG/PNG magic bytes and extensions.
2. Implement class-validator decorators and validators under `backend/src/common/validation/` returning the field codes in PROJECT-TECHNICAL-SPEC Validation and input limits (`USERNAME_REQUIRED/LENGTH/CHARACTERS`, `PASSWORD_REQUIRED/LENGTH/CHARACTERS`, `CATEGORY_NAME_AR_REQUIRED/LENGTH`, `CATEGORY_NAME_EN_REQUIRED/LENGTH`, `ASSET_NAME_REQUIRED/LENGTH`, `ASSET_NOTES_LENGTH`, photo codes, location codes), treating whitespace-only required values as missing and counting Unicode code points.
3. Define the Saudi Arabia boundary polygon for the approved KSA boundary rule and `isPointInsideKsa(latitude, longitude)` in `backend/src/common/location/ksa-boundary.ts`; mirror the same polygon, bounds, and finite-number checks in `frontend/src/shared/validation/ksa-bounds.ts` for the map initial view and picker validation.
4. Add frontend validators for each field mirroring backend limits and error codes, and add Arabic and English `validation.json` message keys covering validation, duplicate, in-use, auth, location, and photo error codes.
5. Add Jest and Vitest tests for minimum minus one, minimum, maximum, and maximum plus one code-point lengths; whitespace-only rejection; username ASCII allowlist; password case preservation and no trimming; photo byte threshold at 5,242,880 and 5,242,881 bytes; boundary points inside and outside KSA; and matching backend/frontend boundary decisions on fixed sample points.

## Acceptance criteria

- **Given** whitespace-only input for any required field, **When** validated, **Then** it fails with the field's required code on both backend and frontend.
- **Given** text lengths at the boundary (for example 100 and 101 code points for an asset name), **When** validated, **Then** the valid length passes and one over fails with the field length code; multi-byte Arabic text is counted as code points.
- **Given** a username containing a space, Arabic letter, or `@`, **When** validated, **Then** it fails with `USERNAME_CHARACTERS`; **When** it matches the 3 to 50 ASCII pattern, **Then** it passes.
- **Given** a password with leading or trailing spaces and mixed case, **When** validated, **Then** it passes within 8 to 128 printable characters and is never trimmed.
- **Given** a photo of exactly 5,242,880 bytes, **When** validated, **Then** it passes the size check; **Given** 5,242,881 bytes, **Then** it fails with the size error code.
- **Given** coordinates inside Saudi Arabia, **When** checked, **Then** they pass; **Given** coordinates outside the polygon or non-finite numbers, **Then** the check fails with the location code.
- **Given** the validation codebases, **When** type-check, lint, and tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Product Design visual approval not recorded: the linked design-system decisions remain `Not approved` until the client records written visual approval ([product-design/README.md](../product-design/README.md)).
- Dependencies not Done: [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-003](TASK-003-frontend-platform-foundation.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-008 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-008 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
