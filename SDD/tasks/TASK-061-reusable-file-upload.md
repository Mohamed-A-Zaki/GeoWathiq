# TASK-061: Reusable styled file upload

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-058](TASK-058-asset-photo-url.md), [TASK-060](TASK-060-reusable-form-controls-and-focus.md)
- **Blocked by:** None
- **Sources:** [PRD-020](../prds/PRD-020-asset-photo.md), [DS-016](../design-system/README.md#ds-016), [DS-018](../design-system/README.md#ds-018), [ARCH-038](../ARCHITECTURE.md#arch-038)
- **Touches:** `frontend/src/shared/ui/file-upload.tsx`, `frontend/src/features/assets/components/AssetPhotoField.tsx`
- **Thread:** None
- **Issue:** [#67](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/67)

## What
A reusable, styled file-upload component (dropzone, preview, clear, limits) is added to `shared/ui` and the asset photo field is rebuilt on top of it.

**Out of scope:** the API photo endpoint, the photo validation rules, and any non-photo upload.

## Why
The asset photo field uses a bare native `<input type="file">`, which looks different from the rest of the design system and is duplicated behavior. [DS-016](../design-system/README.md#ds-016) defines the photo upload component and [PRD-020](../prds/PRD-020-asset-photo.md) fixes the one-photo, type, and size rules. A reusable component gives consistent styling and one place for the uploader UI.

## How
1. Create `frontend/src/shared/ui/file-upload.tsx` exporting `FileUpload`: a labelled dashed dropzone that opens a hidden `<input type="file">`, supports drag-and-drop, shows a preview `<img>` (file or existing URL), a clear button, a hint, and an error message. Props: `id`, `value`, `onChange`, `accept`, `disabled`, `existingUrl`, `label`, `required`, `hint`, `error`, `chooseText`, `replaceText`, `clearText`, `previewAlt`. It is presentational only (no validation) and uses `FieldLabel`/`RequiredMark` from [TASK-060](TASK-060-reusable-form-controls-and-focus.md).
2. Rewrite `AssetPhotoField.tsx` to keep the existing type/size validation and translations but render `FileUpload`, passing the localized strings, accepted types, disabled state, and error.
3. Ensure the hidden input keeps the same accessible label so existing tests (`getByLabelText(/^Photo/)`) still pass.
4. Run `tsc -b --noEmit`, `vitest run`, and `vite build`.

## Acceptance criteria
- **Given** the asset form, **When** no photo is chosen, **Then** a styled dropzone with the label, required marker, and type/size hint is shown.
- **Given** a chosen or existing photo, **When** the field renders, **Then** a preview and a clear/replace action are shown.
- **Given** a drag-and-drop or file-picker selection, **When** the file is accepted, **Then** `onChange` receives it; when rejected, **Then** the same type/size error as before is shown.
- **Given** the hidden input, **When** a test queries `getByLabelText(/^Photo/)`, **Then** it resolves.
- **Given** the frontend, **When** `tsc -b --noEmit`, `vitest run`, and `vite build` execute, **Then** they pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should the upload be presented?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Reusable `FileUpload` dropzone with preview and clear | ✅ | ✅ |
| B | Keep the native file input | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A.

## Implementation record

### Result
Added the shared `FileUpload` dropzone and rebuilt `AssetPhotoField` on it, keeping the type/size validation and the `getByLabelText(/^Photo/)` contract. Added `choose`/`replace` strings in both locales.

### Verification
| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `vitest run` (frontend, 95 tests) | Pass |
| `npm run build` | Pass |

## Spec changes
None.
