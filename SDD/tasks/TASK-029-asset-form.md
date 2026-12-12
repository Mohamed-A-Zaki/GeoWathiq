# TASK-029: System Admins can create and edit an asset with all required fields and photo

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-020](TASK-020-categories-frontend.md), [TASK-022](TASK-022-asset-photo-storage.md), [TASK-025](TASK-025-assets-api-hooks.md), [TASK-028](TASK-028-location-picker-and-nearby-warning.md)
- **Blocked by:** None
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [DS-016](../design-system/README.md#ds-016), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-023](../ARCHITECTURE.md#arch-023)
- **Touches:** `frontend/src/features/assets/pages/AssetFormPage.tsx`, `frontend/src/features/assets/components/`, `frontend/src/app/router.tsx`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#33](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/33)

## What
The asset form creates and edits an asset with name, category, status, location, photo, and notes, while showing the generated number and registration date as read-only.

**Out of scope:** the list ([TASK-027](TASK-027-assets-list-page.md)), the location picker internals and nearby check ([TASK-028](TASK-028-location-picker-and-nearby-warning.md)), and photo storage ([TASK-022](TASK-022-asset-photo-storage.md)).

## Why
[PRD-013](../prds/PRD-013-asset-core-data-fields.md) fixes the fields, [PRD-014](../prds/PRD-014-asset-statuses.md) the statuses, [PRD-017](../prds/PRD-017-asset-number-generation.md) the read-only number, [PRD-020](../prds/PRD-020-asset-photo.md) the required photo, [PRD-021](../prds/PRD-021-asset-location-requirement.md) the required location, and [PRD-023](../prds/PRD-023-asset-registration-date.md) the automatic date. [ARCH-017](../ARCHITECTURE.md#arch-017) requires boundary validation and the design system supplies the form and photo patterns.

## How
1. Build `features/assets/pages/AssetFormPage.tsx` with a zod schema and the shadcn form: name (required), category (required select from `useCategories`), status (default `good`), location (required, the [TASK-028](TASK-028-location-picker-and-nearby-warning.md) picker), photo (required on create; replace on edit), and optional notes.
2. On edit, load the asset with `useAsset`, prefill the fields and picker, show the asset number and registration date as read-only text, and show the current photo from `photoUrl`.
3. Use a file input with a local preview, enforce JPEG/PNG/WebP and 5 MiB before upload, and show a clear error for a wrong type or size.
4. Submit `multipart/form-data` through `useCreateAsset`/`useUpdateAsset`; on success route back to `/assets` with a success toast, and on a server validation error map it to the matching field.
5. Add `/assets/new` and `/assets/:id/edit` behind the admin guard; a Viewer who opens them is redirected. Add the remaining `assets` translation keys.

## Acceptance criteria
- **Given** valid fields, a category, a pin, and a photo, **When** the admin saves a new asset, **Then** the asset is created and the list shows its generated number and registration date.
- **Given** a missing name, category, location, or photo, **When** the form is submitted, **Then** the matching field is marked required and no request is sent.
- **Given** a wrong photo type or a file over 5 MiB, **When** it is selected, **Then** the error is shown and the file is not uploaded.
- **Given** an existing asset, **When** the admin edits the name, status, notes, location, or photo, **Then** the changes persist and the number/date remain unchanged.
- **Given** a Viewer, **When** `/assets/new` or `/assets/:id/edit` is opened, **Then** the form is not available and the API rejects the change.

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

| File | Action | What and why |
| --- | --- | --- |
| `frontend/src/features/assets/components/AssetPhotoField.tsx` | Created | File input with local preview, JPEG/PNG/WebP and 5 MiB checks before upload, and the stored photo in edit mode (How step 3, [ARCH-038](../ARCHITECTURE.md#arch-038)). |
| `frontend/src/features/assets/components/AssetForm.tsx` | Created | Schema and shadcn form with name, category, status (default `good`), location picker, photo, and notes; read-only number/date on edit; submit through the mutation hooks with success toast, redirect, and server-error mapping (How steps 1-4). |
| `frontend/src/features/assets/pages/AssetFormPage.tsx` | Created | Chooses create vs edit, loads the asset for edit with loading/error/retry states, and lays out the page (How steps 1-2, 5). |
| `frontend/src/features/assets/index.ts` | Changed | Exports `AssetFormPage` for the router (How step 5). |
| `frontend/src/app/router.tsx` | Changed | Adds `/assets/new` and `/assets/:id/edit` behind `SystemAdminRoute` and exports the guard for the route test (How step 5). |
| `frontend/src/app/providers.tsx` | Changed | Mounts the Sonner `Toaster` once so the success toast is visible (How step 4). |
| `frontend/src/shared/i18n/locales/en/assets.json`, `.../ar/assets.json` | Changed | Adds the `form.*` keys for labels, hints, errors, buttons, loading/load error, and success toasts. |
| `frontend/src/features/assets/pages/AssetFormPage.test.tsx` | Created | Covers create, required fields, wrong photo type/size, edit with unchanged number/date, and server validation mapping. |
| `frontend/src/app/router.test.tsx` | Created | Proves a Viewer is redirected to `/403` while a System Admin sees the form. |

### Verification

| Criterion | Check | Result |
| --- | --- | --- |
| 1. Valid create saves and the list shows the number and date | `AssetFormPage.test.tsx > creates an asset with the required fields and returns to the list` asserts the multipart payload, the success toast, and the redirect; the number/date columns are [TASK-027](TASK-027-assets-list-page.md)'s unchanged list rendering. | Pass |
| 2. Missing name, category, location, or photo blocks submit | `AssetFormPage.test.tsx > marks the required fields and sends nothing when they are missing` (`mutate` not called, both required messages plus the location and photo messages). | Pass |
| 3. Wrong photo type or over 5 MiB shows an error and is not uploaded | `AssetFormPage.test.tsx > rejects a wrong photo type or a file over 5 MiB before upload` (no preview object URL created). | Pass |
| 4. Editing persists while number/date stay unchanged | `AssetFormPage.test.tsx > edits an asset, keeping the number and registration date unchanged` asserts the update variables leave `assetNumber`/`createdAt` out and the read-only values are shown. | Pass |
| 5. Viewer cannot open the form and the API rejects the change | `router.test.tsx > sends a Viewer to the 403 page instead of the form`; the API rejection is the unchanged role guard covered by the existing `backend/test/assets.e2e-spec.ts` Viewer 403 cases for POST and PATCH (not re-run here because it needs a live database). | Pass (frontend) |

Commands run in `frontend/`:

| Command | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm run format:check` | Pass |
| `npm test` | 54 tests in 12 files pass |
| `npm run build` | Pass (the existing >500 kB chunk-size warning is unrelated) |

### Deviations

- Mounted the Sonner `Toaster` in `frontend/src/app/providers.tsx`, outside the task's listed `Touches`: no toaster was mounted anywhere and How step 4 requires a success toast, so this is the minimal global mount.
- Exported `SystemAdminRoute` from `router.tsx` and added `frontend/src/app/router.test.tsx`: the guard test renders the page component and cannot live under [`features/`](../features/README.md) because the import-boundary rule forbids `features/*` importing `app/*`.
- A `VALIDATION_ERROR` response is mapped by parsing its detail prefixes (`name`, `location.lat`, ...); field messages reuse the localized form errors, and unknown codes show the top-level alert.

### Follow-ups

- None.
