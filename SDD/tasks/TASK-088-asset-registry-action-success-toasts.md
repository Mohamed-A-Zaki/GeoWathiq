# TASK-088: Successful category create/edit/delete and asset delete show a toast

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-018](../prds/PRD-018-asset-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [DS-016](../design-system/README.md#ds-016), [components.md (Toast and Alert)](../design-system/components.md)
- **Touches:** `frontend/src/features/categories/components/CategoryDialog.tsx`, `frontend/src/features/categories/components/DeleteCategoryDialog.tsx`, `frontend/src/features/assets/components/DeleteAssetDialog.tsx`, `frontend/src/shared/i18n/locales/en/categories.json`, `frontend/src/shared/i18n/locales/ar/categories.json`, `frontend/src/shared/i18n/locales/en/assets.json`, `frontend/src/shared/i18n/locales/ar/assets.json`, `frontend/src/features/categories/pages/CategoriesPage.test.tsx`, `frontend/src/features/assets/pages/AssetListPage.test.tsx`
- **Thread:** None
- **Issue:** [#94](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/94)

## What
Each successful category create, edit, and delete, plus a successful asset delete, shows a success toast.

**Out of scope:** the asset create/edit toast, which already exists from [TASK-029](TASK-029-asset-form.md); the failure feedback, which stays as the existing inline `Alert`; the backend; and the account toasts of [TASK-087](TASK-087-users-action-success-toasts.md).

## Why
The design system requires a toast for transient save/delete results and reserves inline `Alert` for persistent in-page messages ([components.md](../design-system/components.md), "Toast and Alert"; [DS-016](../design-system/README.md#ds-016) component states). The category create/edit/delete actions and the asset delete confirm currently only close the dialog, so they never satisfy that Approved rule even though the asset form already fires a success toast. The product rules ([PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-018](../prds/PRD-018-asset-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md)) do not change.

## How
1. In `frontend/src/features/categories/components/CategoryDialog.tsx`, import `toast` from `sonner` and, in its `onSuccess`, before `onOpenChange(false)`, call `toast.success(...)` with `t('toast.created')` when creating and `t('toast.updated')` when editing.
2. In `frontend/src/features/categories/components/DeleteCategoryDialog.tsx`, import `toast` and call `toast.success(t('toast.deleted'))` in its `onSuccess`.
3. In `frontend/src/features/assets/components/DeleteAssetDialog.tsx`, import `toast` and call `toast.success(t('toast.deleted'))` in its `onSuccess`.
4. Add a top-level `toast` object with `created`, `updated`, and `deleted` to `frontend/src/shared/i18n/locales/en/categories.json` and `.../ar/categories.json`; add a top-level `toast.deleted` to `frontend/src/shared/i18n/locales/en/assets.json` and `.../ar/assets.json`. Leave the existing `form.toast.created`/`form.toast.updated` asset keys untouched.
5. Keep every inline `Alert` error branch unchanged; a failed mutation must not fire a success toast.
6. In `frontend/src/features/categories/pages/CategoriesPage.test.tsx`, add `vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))`, mock `useUpdateCategory` and `useDeleteCategory`, and assert `toast.success` is called after each successful create, edit, and delete; add one failed-mutation case that asserts no success toast. In `frontend/src/features/assets/pages/AssetListPage.test.tsx`, add the same `sonner` mock and assert "Asset deleted." after the existing confirmed-delete success.
7. Run `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn test` in `frontend/`.

## Acceptance criteria
- **Given** a valid category name, **When** the admin creates it, **Then** `toast.success` shows "Category created." and the dialog closes.
- **Given** a category edit, **When** it is saved, **Then** `toast.success` shows "Category updated." and the dialog closes.
- **Given** a deletable category, **When** the admin confirms deletion, **Then** `toast.success` shows "Category deleted." and the dialog closes.
- **Given** an asset, **When** the admin confirms deletion, **Then** `toast.success` shows "Asset deleted." and the dialog closes.
- **Given** any of these mutations fails, **When** the server rejects it, **Then** no success toast appears and the matching inline `Alert` stays visible.
- **Given** the change is complete, **When** type check, lint, format check, and tests run, **Then** they all pass and the existing asset create/edit toast still works.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Which actions show a success toast?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | All save/delete actions, including password reset | ✅ | ✅ |
| B | Create, edit, and delete only | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen.

**Q2:** What happens to failure feedback?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep the existing inline `Alert`; add success toasts only | ✅ | ✅ |
| B | Add an error toast in addition to the inline `Alert` | | |
| C | Replace the inline `Alert` with an error toast | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen.

**Q3:** How is the fix split into tasks?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | One Fix task per feature (this task covers [FEAT-002](../features/FEAT-002-asset-registry.md)) | ✅ | ✅ |
| B | One Fix task for every screen across both features | | |
| C | One Fix task per screen | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen; [TASK-087](TASK-087-users-action-success-toasts.md) covers [FEAT-001](../features/FEAT-001-foundation-access.md).

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/categories/components/CategoryDialog.tsx` | Modified | Fire `toast.success` with `toast.created`/`toast.updated` before closing (How step 1). |
| `frontend/src/features/categories/components/DeleteCategoryDialog.tsx` | Modified | Fire `toast.success(t('toast.deleted'))` before closing. |
| `frontend/src/features/assets/components/DeleteAssetDialog.tsx` | Modified | Fire `toast.success(t('toast.deleted'))` before closing. |
| `frontend/src/shared/i18n/locales/en/categories.json` | Modified | Added top-level `toast.created/updated/deleted`. |
| `frontend/src/shared/i18n/locales/ar/categories.json` | Modified | Added the matching Arabic category toast messages. |
| `frontend/src/shared/i18n/locales/en/assets.json` | Modified | Added top-level `toast.deleted`; `form.toast.*` untouched. |
| `frontend/src/shared/i18n/locales/ar/assets.json` | Modified | Added the matching Arabic asset-deleted message. |
| `frontend/src/features/categories/pages/CategoriesPage.test.tsx` | Modified | Mocked `sonner` and the update/delete hooks; added three success-toast tests and one failed-create test. |
| `frontend/src/features/assets/pages/AssetListPage.test.tsx` | Modified | Mocked `sonner`; asserted "Asset deleted." on success and no success toast on the not-found failure. |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Valid category name shows "Category created." and closes the dialog | `CategoriesPage.test.tsx > shows a success toast after creating a category` | Pass |
| 2 | Category edit shows "Category updated." and closes the dialog | `CategoriesPage.test.tsx > shows a success toast after editing a category` | Pass |
| 3 | Deletable category shows "Category deleted." and closes the dialog | `CategoriesPage.test.tsx > shows a success toast after deleting a category` | Pass |
| 4 | Asset delete shows "Asset deleted." and closes the dialog | `AssetListPage.test.tsx > deletes after confirmation and closes the dialog` | Pass |
| 5 | Failed mutation shows no success toast and the inline `Alert` stays | `CategoriesPage.test.tsx > keeps the inline error and shows no success toast when create fails`; `AssetListPage.test.tsx > shows the mapped not-found message when the asset is already gone` | Pass |
| 6 | Type check, lint, format check, tests pass; asset create/edit toast still works | `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test` (includes the existing `AssetFormPage` toast tests) | Pass |

Commands run: `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed after Prettier formatted `CategoriesPage.test.tsx`; `yarn test` -> 21 files / 143 tests passed (CategoriesPage 15/15, AssetListPage 12/12).

### Deviations
- None.

### Follow-ups
- None.
