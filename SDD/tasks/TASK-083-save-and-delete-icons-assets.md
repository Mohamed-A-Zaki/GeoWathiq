# TASK-083: The asset and category save and delete actions show leading icons

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-018](../prds/PRD-018-asset-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [DS-016](../design-system/README.md#ds-016), [DS-027](../design-system/README.md#ds-027), [ARCH-023](../ARCHITECTURE.md#arch-023)
- **Touches:** `frontend/src/features/assets/components/AssetForm.tsx`, `frontend/src/features/categories/components/CategoryDialog.tsx`, `frontend/src/features/assets/components/DeleteAssetDialog.tsx`, `frontend/src/features/categories/components/DeleteCategoryDialog.tsx`, `frontend/src/features/assets/pages/AssetFormPage.test.tsx`, `frontend/src/features/categories/pages/CategoriesPage.test.tsx`
- **Thread:** None
- **Issue:** [#89](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/89)

## What
The asset form, category dialog, and asset/category destructive-confirm actions show their [DS-027](../design-system/README.md#ds-027) leading icon while keeping their labels.

**Out of scope:** the users/auth screens ([TASK-081](TASK-081-save-and-delete-icons-foundation.md)), the page-header back control ([TASK-082](TASK-082-shared-page-header-and-back-control.md)), and the row-menu icons, which stay unchanged.

## Why
[DS-027](../design-system/README.md#ds-027) requires save/submit actions to carry a leading `check` icon and destructive confirms a leading `trash-2` icon, with the label kept. The asset form, category dialog, and the two delete dialogs currently show only the pending spinner, so they do not satisfy the Approved action-icon rule. [DS-016](../design-system/README.md#ds-016) defines the button and confirm-dialog states that the icons must fit.

## How
1. In `frontend/src/features/assets/components/AssetForm.tsx` and `frontend/src/features/categories/components/CategoryDialog.tsx`, import `Check` from `lucide-react` next to `Loader2` and render `<Check className="size-4" aria-hidden="true" />` in the idle branch of the submit button. Keep the `Loader2` spinner in the pending branch, the label `<span>`, and every `disabled`/`aria-disabled`/`aria-busy` prop.
2. In `frontend/src/features/assets/components/DeleteAssetDialog.tsx` and `frontend/src/features/categories/components/DeleteCategoryDialog.tsx`, import `Trash2` and render `<Trash2 className="size-4" aria-hidden="true" />` in the idle branch of the destructive confirm button. Keep the cancel action text-only.
3. Do not change the accessible names, the label text, the button variants, or the icon size. The shared `Button` base already provides `gap-2` ([DS-027](../design-system/README.md#ds-027) `button.icon.gap`).
4. Extend `frontend/src/features/assets/pages/AssetFormPage.test.tsx` to assert the idle "Save asset" and "Save changes" buttons contain an `svg` icon before the label.
5. Extend `frontend/src/features/categories/pages/CategoriesPage.test.tsx` to assert the idle category submit button contains an `svg` icon and that Cancel does not; cover the asset and category delete confirms the same way if the existing row-menu helpers allow it.
6. Run the frontend type check, lint, format check, and test suite.

## Acceptance criteria
- **Given** the asset create form is idle, **When** it renders, **Then** the "Save asset" button shows a `check` icon before the label.
- **Given** the asset edit form is idle, **When** it renders, **Then** the "Save changes" button shows a `check` icon before the label.
- **Given** the category create/edit dialog is idle, **When** it renders, **Then** its submit button shows a `check` icon before the label.
- **Given** the asset or category delete confirm is idle, **When** it renders, **Then** the destructive confirm button shows a `trash-2` icon before the label and Cancel has no icon.
- **Given** any of these actions is pending, **When** the request runs, **Then** the spinner replaces the leading icon and the label and busy state remain.
- **Given** the change is complete, **When** type check, lint, format check, and tests run, **Then** they all pass and the existing accessible names are unchanged.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The icon choice, label retention, and cancel treatment are the Approved [DS-027](../design-system/README.md#ds-027) values.

## Spec changes
None.
## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/assets/components/AssetForm.tsx | Modified | Idle submit renders a leading `Check`; pending keeps `Loader2` (How step 1) |
| frontend/src/features/categories/components/CategoryDialog.tsx | Modified | Create/edit submit renders a leading `Check`; pending keeps `Loader2` (How step 1) |
| frontend/src/features/assets/components/DeleteAssetDialog.tsx | Modified | Idle destructive confirm renders a leading `Trash2`; Cancel stays text-only (How step 2) |
| frontend/src/features/categories/components/DeleteCategoryDialog.tsx | Modified | Idle destructive confirm renders a leading `Trash2`; Cancel stays text-only (How step 2) |
| frontend/src/features/assets/pages/AssetFormPage.test.tsx | Modified | Idle create/edit check assertions plus a pending spinner test (How step 4) |
| frontend/src/features/categories/pages/CategoriesPage.test.tsx | Modified | Create/edit check, delete trash, Cancel icon-free, and pending spinner tests (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the asset create form is idle, When it renders, Then "Save asset" shows a `check` icon before the label. | `AssetFormPage.test.tsx > creates an asset...` asserts `svg.lucide-check`; browser check at 1280x800: `Save asset` with `lucide-check size-4` as the first child. | Pass |
| 2 | Given the asset edit form is idle, When it renders, Then "Save changes" shows a `check` icon before the label. | `AssetFormPage.test.tsx > edits an asset...` asserts the check on `Save changes`. | Pass |
| 3 | Given the category create/edit dialog is idle, When it renders, Then its submit button shows a `check` icon before the label. | `CategoriesPage.test.tsx > shows a leading check on the category create action...` and `...edit action`; browser check: `Create category` with `lucide-check` first. | Pass |
| 4 | Given the asset or category delete confirm is idle, When it renders, Then the destructive confirm shows a `trash-2` icon before the label and Cancel has no icon. | `CategoriesPage.test.tsx > shows a leading trash icon on the category delete confirm` asserts `svg.lucide-trash-2` and zero Cancel icons; browser check confirms the same on the real delete dialog. The asset dialog shares the identical idle/pending branch. | Pass |
| 5 | Given any of these actions is pending, When the request runs, Then the spinner replaces the leading icon and the label and busy state remain. | `AssetFormPage.test.tsx > replaces the save check with the spinner while pending` and `CategoriesPage.test.tsx > replaces the category check with the spinner while pending`: disabled, `aria-busy="true"`, label kept, no `check`, `svg.animate-spin` present. | Pass |
| 6 | Given the change is complete, When type check, lint, format check, and tests run, Then they all pass and accessible names are unchanged. | Commands below; all tests query the same accessible names as before. | Pass |

Commands run: `yarn typecheck` (pass), `yarn lint` (pass), `yarn format:check` (pass after Prettier), `yarn test` (21 files, 130 tests passed), `yarn build` (pass; pre-existing chunk-size warning only). One first full-suite run timed out in the unrelated `AssetListPage > writes search and filters...` under load; it passed alone and the full suite passed on rerun.

### Deviations
- Added the pending-state tests for the asset save and category submit beyond How steps 4-5, to prove acceptance criterion 5; no production behavior changed beyond the icon branches.

### Follow-ups
- None.
