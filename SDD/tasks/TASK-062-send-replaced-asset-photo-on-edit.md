# TASK-062: Send a replaced asset photo on edit

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Fix
- **Depends on:** [TASK-061](TASK-061-reusable-file-upload.md)
- **Blocked by:** None
- **Sources:** [PRD-020](../prds/PRD-020-asset-photo.md), [ARCH-038](../ARCHITECTURE.md#arch-038)
- **Touches:** `frontend/src/features/assets/components/AssetForm.tsx`, `frontend/src/features/assets/lib/photo-url.ts`, `frontend/src/features/map/components/AssetDetailsPanel.tsx`, `frontend/src/features/assets/pages/AssetFormPage.test.tsx`, `frontend/src/features/map/components/AssetDetailsPanel.test.tsx`, `frontend/src/features/map/pages/MapPage.test.tsx`
- **Thread:** None
- **Issue:** [#68](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/68)

## What
Saving the asset edit form after selecting a replacement photo sends the new photo to `PATCH /assets/:id`, so the preview and the stored photo change.

**Out of scope:** the backend update endpoint (it already accepts an optional photo), the upload UI, photo validation, and the photo read URL.

## Why
`AssetForm.onSubmit` builds the update payload from name, category, status, location, and notes only, then calls `updateAsset.mutate({ id, ...payload })` without `photo`. A selected replacement file stays in the form but is never uploaded, so the edit appears to do nothing to the photo ([PRD-020](../prds/PRD-020-asset-photo.md) requires a replace to persist).

## How
1. In the edit branch of `AssetForm.onSubmit`, include the selected file: `updateAsset.mutate({ id: asset.id, ...payload, photo: values.photo ?? undefined }, options)`.
2. Confirm `toFormData` skips `undefined`, so an unchanged photo is still omitted and only a new file is appended.
3. Add a regression test that opens the edit form, uploads a new photo, saves, and asserts `updateMutate` receives the `photo` file (and that the create path still sends it).
4. Version the resolved photo URL with the asset `updatedAt` so the browser fetches the replaced image instead of a cached one (the photo endpoint sends no cache headers).

## Acceptance criteria
- **Given** the edit form for an existing asset, **When** the admin selects a new photo and saves, **Then** `updateAsset.mutate` receives `photo` set to the new `File`.
- **Given** the edit form, **When** no new photo is selected, **Then** the update payload contains no `photo` key.
- **Given** the edit form, **When** the replacement photo is selected, **Then** the preview shows the new file before saving.
- **Given** a saved replacement, **When** the edit form or the details panel renders again, **Then** the photo URL includes a `v=` version from `updatedAt` so the new image is fetched.
- **Given** the frontend, **When** `tsc -b --noEmit`, `vitest run`, `eslint`, and `vite build` execute, **Then** they pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should a replaced photo travel?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Send only when a new file is selected (multipart `photo`) | ✅ | ✅ |
| B | Always resend the existing photo | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A.

## Implementation record

### Result
The edit branch of `AssetForm.onSubmit` now spreads `photo` into the update payload only when a new file is selected, so a replacement is uploaded and an unchanged photo is still omitted. `resolveAssetPhotoUrl` appends a `v=<updatedAt>` cache-busting query used by the edit preview and the details panel. Added a regression test for the edit-with-new-photo path.

### Verification
| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `vitest run` (frontend, 96 tests) | Pass |
| `npm run build` | Pass |

## Spec changes
None.
