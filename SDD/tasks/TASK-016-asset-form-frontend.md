# TASK-016: Build the create and edit asset form with validation, read-only fields, photo handling, and location-picker integration

- **Status:** Blocked
- **Date:** 2026-12-18
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md)
- **Blocked by:** Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md); clear when each listed dependency is `Done` (see [tasks/README.md ?6](README.md#6-execution-gate)).
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-010](../ARCHITECTURE.md#arch-010), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-021](../ARCHITECTURE.md#arch-021), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-038](../ARCHITECTURE.md#arch-038), [ARCH-042](../ARCHITECTURE.md#arch-042), [ARCH-043](../ARCHITECTURE.md#arch-043), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-028](../design-system/README.md#ds-028), [DS-032](../design-system/README.md#ds-032), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/assets/pages/asset-form-page.tsx, frontend/src/features/assets/components/form, frontend/src/features/assets/api/asset-mutations.ts, frontend/src/features/assets/routes-form.ts, frontend/src/shared/i18n/locales/ar/asset-form.json, frontend/src/shared/i18n/locales/en/asset-form.json
- **Thread:** None
- **Issue:** [#122](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/122)

## What

Create the System Admin asset create and edit form pages with mirrored field validation, automatic read-only fields, optional photo upload preview, and integration of the shared location picker and nearby warning.

**Out of scope:** Location picker canvas and nearby-query hook internals ([TASK-018](TASK-018-asset-location-picker-frontend.md)), asset list/search/delete screens ([TASK-025](TASK-025-asset-list-search-ui.md)), and backend asset endpoints ([TASK-013](TASK-013-assets-core-backend.md)).

## Why

[PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), and [PRD-042](../prds/PRD-042-date-display-and-timezone.md) define asset fields, automatic asset number, optional photo, required in-KSA location, immutable registration date, and free status changes; [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) fixes validation limits. The form must mirror backend validation while keeping automatic fields read-only and letting a nearby warning remain non-blocking.

## How

1. Export System Admin route manifests from `frontend/src/features/assets/routes-form.ts` for `/assets/new` and `/assets/:id/edit`, consumed by the feature-manifest router from [TASK-007](TASK-007-signin-and-route-guards-frontend.md); render loading and 403/not-authorized states from the shared guards.
2. Create TanStack mutation hooks in `frontend/src/features/assets/api/asset-mutations.ts` for create (JSON or multipart with one optional `photo`), update (JSON), photo attach/replace, and photo remove; parse the shared error envelope, map field `details[].code` to form fields, and invalidate `['assets']`, `['assets','map']`, `['assets','detail',id]`, and `['dashboard']` queries on success.
3. Build `AssetForm` under `frontend/src/features/assets/components/form/` with name input (required trimmed 1–100 code points, live counter), category select fed by `GET /api/v1/asset-categories/options` (complete list, required), status select defaulting to `good` with all three fixed options, notes textarea (optional up to 1,000 code points, `0/1000` counter), and the shared `LocationPicker` from [TASK-018](TASK-018-asset-location-picker-frontend.md) with nearby warning; never offer inputs for asset number or registration date.
4. For edit mode, load `GET /api/v1/assets/:id`, display read-only asset number and Riyadh Gregorian `DD/MM/YYYY` registration date in the page header, prefill editable fields, and keep status changes any-to-any with no reason field; prevent navigation away from dirty unsaved fields only through a simple confirm or allow cancel back to `/assets`.
5. Handle the optional single photo locally: accept only JPEG/PNG, show a preview using a revoked object URL, reject files over 5,242,880 bytes or wrong type with localized field messages before upload, support replace and remove in edit mode, and only send photo mutations when the photo selection changed; keep all entered values visible when a request fails.
6. Wire client validation from [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) on blur and submit, focus the first invalid field, disable save while submitting, show localized server field errors inline, redirect 401 to `/login`, show a localized 403 view, and show a success toast after save with navigation to `/assets`; add Arabic and English form message files plus Vitest/RTL tests for default status, boundaries, read-only fields, photo checks and preview cleanup, field-error mapping, mutation invalidation, edit loading, cancel, and save flows.
7. Apply [DS-040](../design-system/README.md#ds-040) visual parity to the form against the approved prototype's Asset form screen (excluding demo-only elements): back link and page header with cancel/save actions, two-column `.form-layout` (`1.25fr .85fr`) collapsing at ≤980px, basic/location/media cards with section titles, photo drop and preview styles, coordinate readout boxes, nearby warning/info side cards, create-mode registration-date hint, and PRD product copy winning over shorter demo labels. Real Leaflet location picker and GPS are used; demo toast/controls are not implemented.

## Acceptance criteria

- **Given** a System Admin opens `/assets/new`, **When** the form loads, **Then** status defaults to Good, category options include every category from the options endpoint, and asset number and registration date inputs do not exist.
- **Given** an asset name of 100 code points, **When** submitted, **Then** validation passes; **Given** 101 code points or whitespace only, **Then** the localized field error blocks submission and the first invalid field receives focus.
- **Given** notes text longer than 1,000 code points, **When** typed, **Then** the counter shows the over-limit state and submission is blocked with the notes length message; **Given** valid notes, **Then** the `0/1000` counter updates.
- **Given** edit mode for an existing asset, **When** loaded, **Then** the asset number and `DD/MM/YYYY` Riyadh registration date appear read-only, fields are prefilled, and changing only status saves through `PATCH` without any asset-number or date field in the request.
- **Given** a selected photo of 5,242,880 bytes or less in JPEG/PNG, **When** selected, **Then** a preview appears and the file is submitted once; **Given** a 5,242,881-byte or wrong-type file, **Then** a localized error appears and no upload request is sent.
- **Given** the nearby warning returns matching assets or fails, **When** the form is displayed, **Then** the warning or notice is shown without disabling the save button, and normal validation governs saving.
- **Given** a create or edit save succeeds, **When** the response arrives, **Then** asset, map, detail, and dashboard query keys are invalidated and the user is returned to `/assets`; **Given** a 401 response, **Then** the app redirects to `/login`; **Given** a 403 response, **Then** the localized not-authorized view appears.
- **Given** the Asset form screen under [DS-040](../design-system/README.md#ds-040), **When** compared with the approved prototype in Arabic and English at desktop (>980px) and ≤980px/≤640px widths, **Then** layout, ordering, colors, photo drop/preview, nearby warning card, and form components match the prototype excluding demo-only elements, while validation and PRD copy remain intact.
- **Given** the form code, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

- Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md); each must become `Done` before this task can start (see [tasks/README.md ?6](README.md#6-execution-gate)).

## Open questions

None

## Planning decisions

**Q1:** Should TASK-016 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None
