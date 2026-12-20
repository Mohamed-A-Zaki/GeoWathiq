# TASK-008: Centralize shared validation limits, localized field error codes, and the Saudi Arabia boundary check

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-003](TASK-003-frontend-platform-foundation.md)
- **Blocked by:** None
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028), [DB-006](../DATABASE.md#db-006), [DB-009](../DATABASE.md#db-009), [DB-011](../DATABASE.md#db-011), [DS-023](../design-system/README.md#ds-023), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036)
- **Touches:** backend/src/common/validation, backend/src/common/location, backend/test/validation, frontend/src/shared/validation, frontend/src/shared/i18n/locales/ar/validation.json, frontend/src/shared/i18n/locales/en/validation.json
- **Thread:** None
- **Issue:** [#114](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/114)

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

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-008 be executed as planned in the approved Engineering Planning package?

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
| backend/src/common/validation/limits.ts | Created | Approved [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) limits and patterns, 5,242,880-byte photo cap, JPEG/PNG extensions and magic bytes, and SCREAMING_SNAKE error-code unions (`ValidationErrorCode`, `PhotoValidationErrorCode`, `PhotoFileValidationErrorCode`, `LocationValidationErrorCode`) (How 1, 2). |
| backend/src/common/validation/rules.ts | Created | `countCodePoints` and framework-agnostic field error getters for username, full name, password, category names/description, asset name/notes, and asset location; trims where required, counts code points, and keeps passwords and notes untrimmed (How 1-3). |
| backend/src/common/validation/photo.ts | Created | Extension (case-insensitive), JPEG/PNG magic-byte, size-threshold, photo-count, and upload validation; supports optional uploads through `{ required: false }` (How 1, 2). |
| backend/src/common/validation/decorators.ts | Created | class-validator property decorators `IsValidUsername`, `IsValidFullName`, `IsValidPassword`, `IsValidCategoryNameAr`, `IsValidCategoryNameEn`, `IsValidCategoryDescription`, `IsValidAssetName`, `IsValidAssetNotes`, `IsValidAssetLocation`, `IsValidAssetPhoto`, `IsValidAssetPhotoUpload`; `defaultMessage` returns the computed field code for `validation-error.mapper.ts` (How 2). |
| backend/src/common/validation/index.ts | Created | Validation barrel exported for DTOs and tests (How 2). |
| backend/src/common/location/ksa-boundary.ts | Created | `KSA_BOUNDARY_BOUNDS`, 73-vertex closed `KSA_BOUNDARY_POLYGON`, `KSA_BOUNDARY_GEOJSON`, finite-number/bounds fast reject, and ray-casting `isPointInsideKsa(latitude, longitude)` (How 3). |
| backend/src/common/validation/rules.spec.ts | Created | Backend rules tests for code points, min/max boundaries, whitespace-only required input, ASCII username allowlist, untrimmed spaced passwords, optional notes, and KSA location codes (How 5; AC1-AC4, AC6). |
| backend/src/common/validation/photo.spec.ts | Created | Backend photo tests for extension/magic-byte checks, exact 5,242,880/5,242,881-byte threshold, counts, and upload lists (How 5; AC5). |
| backend/src/common/validation/decorators.spec.ts | Created | Tests that every decorator emits the required, length, character, location, and photo codes through class-validator and the mapper (How 2, 5; AC1-AC6). |
| backend/src/common/location/ksa-boundary.spec.ts | Created | Fixed inside/outside KSA sample points and non-finite coordinate tests (How 5; AC6). |
| backend/test/validation/validation-error-contract.spec.ts | Created | Nest `ValidationPipe` envelope contract: field-level codes, password non-echo, location/photo codes, and unknown-field fallback (How 2, 5; AC1, AC4, AC6). |
| backend/test/validation/jest.config.json | Created | Jest config for the cross-cutting validation error contract suite under `backend/test/validation` (How 5). |
| frontend/src/shared/validation/limits.ts | Created | Mirrored [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) constants, patterns, magic bytes, MIME types, and error-code unions including `PhotoFileValidationErrorCode` (How 4). |
| frontend/src/shared/validation/rules.ts | Created | Mirrored `countCodePoints` and field error getters with identical codes and boundary behavior to backend (How 4; AC1-AC4, AC6). |
| frontend/src/shared/validation/photo.ts | Created | Mirrored extension, magic-byte, MIME-type, count, and upload validation including optional photos (How 4; AC5). |
| frontend/src/shared/validation/ksa-bounds.ts | Created | Identical bounds, polygon, GeoJSON, and finite-aware `isPointInsideKsa` for map bounds and picker validation (How 3, 4; AC6). |
| frontend/src/shared/validation/index.ts | Created | Frontend validation barrel exported for forms and tests (How 4). |
| frontend/src/shared/i18n/locales/ar/validation.json | Created | Arabic validation messages keyed by SCREAMING_SNAKE error code for field, duplicate/in-use, auth/session, location, photo, status, and CSRF codes (How 4). |
| frontend/src/shared/i18n/locales/en/validation.json | Created | Matching English messages for every Arabic key (How 4). |
| frontend/src/shared/i18n/config.ts | Modified | Registered the ar/en `validation` namespace in bundled resources and `ns`, preserving parallel [TASK-006](TASK-006-bilingual-app-shell-rtl.md) `shell` additions (How 4; out-of-Touches edit). |
| frontend/src/shared/validation/rules.test.ts | Created | Frontend rules tests mirroring backend boundaries for all fields and location (How 5; AC1-AC4, AC6). |
| frontend/src/shared/validation/photo.test.ts | Created | Frontend photo tests for exact byte threshold, extensions, magic bytes/MIME, counts, and upload lists (How 5; AC5). |
| frontend/src/shared/validation/ksa-bounds.test.ts | Created | Frontend boundary tests on the same fixed inside/outside sample points, non-finite values, bounds, and closed GeoJSON polygon (How 5; AC6). |
| frontend/src/shared/validation/locales.test.ts | Created | Asserts ar/en key-set parity, distinct non-empty messages for every required validation code, and expected key coverage (How 4, 5). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given whitespace-only input for any required field, When validated, Then it fails with the field's required code on both backend and frontend. | `backend/src/common/validation/decorators.spec.ts > shared validation decorators > emits required codes for missing or whitespace-only values`, `... > emits language-specific category codes and allows empty descriptions`, `... > emits asset field, notes, and location codes`; `backend/src/common/validation/rules.spec.ts > shared validation rules (TDR-022) > username/full name/password/category names/asset name/asset location` required-input cases; `backend/test/validation/validation-error-contract.spec.ts > validation error contract > maps class-validator failures to the approved field-level envelope`; frontend mirrors `frontend/src/shared/validation/rules.test.ts > shared frontend validation rules (TDR-022) >` (`USERNAME_REQUIRED`, `FULL_NAME_REQUIRED`, `PASSWORD_REQUIRED`, `CATEGORY_NAME_AR_REQUIRED`, `CATEGORY_NAME_EN_REQUIRED`, `ASSET_NAME_REQUIRED`, `LOCATION_REQUIRED`). | Pass |
| 2 | Given text lengths at the boundary (for example 100 and 101 code points for an asset name), When validated, Then the valid length passes and one over fails with the field length code; multi-byte Arabic text is counted as code points. | `backend/src/common/validation/rules.spec.ts > shared validation rules (TDR-022) > counts Unicode code points rather than UTF-16 code units`, `full name > accepts 1 and 100 code points including multi-byte Arabic and emoji`, `full name > returns FULL_NAME_LENGTH above 100 code points`, `category names > accepts 1 and 100 code points and rejects 101 with the language code`, `category description > accepts 500 trimmed code points and rejects 501`, `asset name > accepts 1 and 100 code points and rejects 101`, `asset notes > counts exact text including line breaks without trimming`; `backend/src/common/validation/decorators.spec.ts > shared validation decorators > emits field-specific length and character codes`; frontend mirrors `frontend/src/shared/validation/rules.test.ts > shared frontend validation rules (TDR-022) >` same boundary cases. | Pass |
| 3 | Given a username containing a space, Arabic letter, or `@`, When validated, Then it fails with `USERNAME_CHARACTERS`; When it matches the 3 to 50 ASCII pattern, Then it passes. | `backend/src/common/validation/rules.spec.ts > shared validation rules (TDR-022) > username > returns USERNAME_CHARACTERS for ...` and `accepts the 3 and 50 character boundaries and allowed ASCII characters`; `backend/src/common/validation/decorators.spec.ts > shared validation decorators > emits field-specific length and character codes`; frontend mirrors `frontend/src/shared/validation/rules.test.ts > shared frontend validation rules (TDR-022) > username > returns USERNAME_CHARACTERS for ...` and `accepts the 3 and 50 character boundaries and allowed ASCII characters`. | Pass |
| 4 | Given a password with leading or trailing spaces and mixed case, When validated, Then it passes within 8 to 128 printable characters and is never trimmed. | `backend/src/common/validation/rules.spec.ts > shared validation rules (TDR-022) > password > accepts 8 and 128 printable characters and preserves leading/trailing spaces`, `... > returns PASSWORD_LENGTH at 7 and 129 code points without trimming`, `... > returns PASSWORD_CHARACTERS for non-printable control characters in ...`; `backend/src/common/validation/decorators.spec.ts > shared validation decorators > passes valid account values including mixed-case spaced passwords and trimmed names`; `backend/test/validation/validation-error-contract.spec.ts > validation error contract > never echoes a rejected password and reports location and photo codes through the mapper`; frontend mirrors `frontend/src/shared/validation/rules.test.ts > shared frontend validation rules (TDR-022) > password > ...`. | Pass |
| 5 | Given a photo of exactly 5,242,880 bytes, When validated, Then it passes the size check; Given 5,242,881 bytes, Then it fails with the size error code. | `backend/src/common/validation/photo.spec.ts > shared photo validation (TDR-022) > uses the approved 5,242,880 byte threshold`, `... > passes exactly 5,242,880 bytes and rejects 5,242,881 as too large`; `backend/src/common/validation/decorators.spec.ts > shared validation decorators > emits photo size, type, and count codes`; frontend mirrors `frontend/src/shared/validation/photo.test.ts > shared frontend photo validation (TDR-022) > uses the approved 5,242,880 byte threshold`, `... > passes exactly 5,242,880 bytes and rejects 5,242,881 as too large`. | Pass |
| 6 | Given coordinates inside Saudi Arabia, When checked, Then they pass; Given coordinates outside the polygon or non-finite numbers, Then the check fails with the location code. | `backend/src/common/location/ksa-boundary.spec.ts > Saudi Arabia boundary check` (10 inside city points, 18 outside points, non-finite latitude/longitude); `backend/src/common/validation/rules.spec.ts > shared validation rules (TDR-022) > asset location > accepts fixed inside-KSA sample points` and `rejects points outside the polygon, non-finite, and non-number coordinates`; `backend/src/common/validation/decorators.spec.ts > shared validation decorators > emits asset field, notes, and location codes`; frontend `frontend/src/shared/validation/ksa-bounds.test.ts > frontend Saudi Arabia boundary check` covers the same fixed sample points and its polygon/bounds were verified byte-for-byte equal to backend with a Node comparison; `frontend/src/shared/validation/rules.test.ts > shared frontend validation rules (TDR-022) > asset location > accepts fixed inside-KSA sample points` and `rejects points outside the polygon, non-finite, and non-number coordinates` (`LOCATION_OUTSIDE_KSA`). | Pass |
| 7 | Given the validation codebases, When type-check, lint, and tests run, Then all pass. | Backend `yarn typecheck`, `yarn lint`, `yarn format:check` all pass; `yarn test --runInBand src/common/validation src/common/location` 4 suites / 90 tests pass; `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/validation/jest.config.json --runInBand` 1 suite / 3 tests pass. Frontend `yarn typecheck`, `yarn lint`, `yarn format:check` pass; `yarn test` 37 test files / 319 tests pass. Full backend `yarn test --runInBand` has 9/10 suites (128 tests) pass with parallel [TASK-004](TASK-004-postgis-typeorm-foundation.md)'s `seed.spec.ts` unable to load without `DATABASE_URL` (unrelated to TASK-008; see Follow-ups). | Pass |

Commands run: backend `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed; `yarn test --runInBand src/common/validation src/common/location` -> 4 suites / 90 tests passed; `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/validation/jest.config.json --runInBand` -> 1 suite / 3 tests passed; full `yarn test --runInBand` -> 9/10 suites and 128 tests passed, with `src/database/seeds/seed.spec.ts` failing at import because parallel [TASK-004](TASK-004-postgis-typeorm-foundation.md)'s `src/database/data-source.ts` requires `DATABASE_URL` (not a TASK-008 regression). Frontend `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed; `yarn test` -> 37 test files / 319 tests passed. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is shared backend validation/error-contract modules and mirrored frontend validators and locale data; ran the affected backend Jest suites, the validation contract suite, and the full frontend Vitest suite plus typecheck, lint, and format checks; cross-browser E2E, accessibility, and performance suites remain for checkpoints.

### Deviations
- **Out-of-Touches namespace registration (How 4).** `validation.json` is bundled through i18next, so `frontend/src/shared/i18n/config.ts` (not listed in Touches) was edited to add only the ar/en `validation` imports, resources, and `ns` entry; the parallel [TASK-006](TASK-006-bilingual-app-shell-rtl.md) `shell` entries were preserved. Recorded as an adjacent out-of-Touches edit.
- **Flat code-key locale layout (How 4).** Both `validation.json` files are flat objects keyed directly by the SCREAMING_SNAKE error code (no wrapper section), so downstream UI can resolve `details[].code` with `t(code, { ns: 'validation' })`.
- **Photo file-code narrowing (How 2).** Added `PhotoFileValidationErrorCode` (`PHOTO_REQUIRED | PHOTO_TOO_LARGE | PHOTO_TYPE_INVALID`) to both `limits.ts` modules so single-photo validation and `IsValidAssetPhoto` narrow away from `PHOTO_COUNT_INVALID`, while upload-list validation uses `PHOTO_TOO_LARGE | PHOTO_TYPE_INVALID | PHOTO_COUNT_INVALID`.

### Follow-ups
- Full backend test suite has an external failure: `backend/src/database/seeds/seed.spec.ts` cannot load without `DATABASE_URL` because parallel [TASK-004](TASK-004-postgis-typeorm-foundation.md)'s `src/config/env.validation.ts` / `src/database/data-source.ts` validates it at import time. Resolve inside [TASK-004](TASK-004-postgis-typeorm-foundation.md) (test environment setup) before the feature checkpoint; it is unrelated to TASK-008.
- Downstream tasks must wire the exported decorators/validators and `validation` namespace into DTOs, forms, and pickers: [TASK-009](TASK-009-accounts-administration-backend.md), [TASK-011](TASK-011-categories-backend.md), [TASK-012](TASK-012-photo-storage-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md), [TASK-016](TASK-016-asset-form-frontend.md), [TASK-017](TASK-017-map-foundation-markers-clustering.md), [TASK-018](TASK-018-asset-location-picker-frontend.md), [TASK-019](TASK-019-map-page-filters-details.md), [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-021](TASK-021-categories-administration-frontend.md), and [TASK-025](TASK-025-asset-list-search-ui.md). No existing frontend module reads `validation.json` or `shared/validation` yet, and `localizeDetailCode` still maps `common.errors.details.*` until those tasks wire the new namespace.
- `validation-error.mapper.ts` maps decorator constraint messages directly to `details[].code`; downstream DTOs should use the exported decorators (or return the same SCREAMING_SNAKE codes) to keep the field-level envelope contract.
