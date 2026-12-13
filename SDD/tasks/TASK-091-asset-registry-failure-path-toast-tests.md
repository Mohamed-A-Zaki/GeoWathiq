# TASK-091: Asset-registry failure-path toast tests

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-018](../prds/PRD-018-asset-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [DS-016](../design-system/README.md#ds-016), [components.md](../design-system/components.md)
- **Touches:** `frontend/src/features/categories/pages/CategoriesPage.test.tsx`, `frontend/src/features/assets/pages/AssetListPage.test.tsx`
- **Thread:** None
- **Issue:** [#97](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/97)

## What
The category-create and asset-delete failure tests run the failing mutation on submit/confirm and prove that no success toast appears while the inline error stays visible.

**Out of scope:** production dialogs, toast copy, translations, the category delete-failure branch (no test exists and the review did not flag it), and the duplicate-name/in-use backend branches.

## Why
The review of [TASK-088](TASK-088-asset-registry-action-success-toasts.md) found that the category failure test only presets the hook error and the asset not-found test opens the dialog without confirming. Neither would catch a success toast moved onto the submit/confirm path, so they do not protect the [DS-016](../design-system/README.md#ds-016) failure rule.

## How
1. In `frontend/src/features/categories/pages/CategoriesPage.test.tsx`, inside `keeps the inline error and shows no success toast when create fails`, fill a valid category name, make `useCreateCategory`'s `mutate` call the callbacks' `onError` (never `onSuccess`), submit, and assert that the inline error Alert is shown and `toast.success` was not called.
2. In `frontend/src/features/assets/pages/AssetListPage.test.tsx`, inside `shows the mapped not-found message when the asset is already gone`, override `deleteMutate` so it does not call `onSuccess`, click the dialog's confirm Delete button, and assert that the inline "The asset no longer exists." message is shown and `toast.success` was not called.
3. Run `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn test` in `frontend/`.

## Acceptance criteria
- **Given** a category create attempt fails, **When** the dialog submits, **Then** the mocked mutation runs, no success toast is shown, and the inline error Alert remains.
- **Given** an asset delete attempt fails, **When** the user confirms deletion, **Then** the mocked mutation runs, no success toast is shown, and the not-found message remains.
- **Given** a success toast is moved onto the submit/confirm path, **When** these tests run, **Then** they fail.
- **Given** the change is complete, **When** type check, lint, format check, and tests run in `frontend/`, **Then** all pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Which failure paths are exercised?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Submit/confirm the failing create and delete mutations (category create, asset delete) | ✅ | ✅ |
| B | Keep the preset hook error and the open dialog without confirming | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen.

## Spec changes
None. This is a test-only fix for the review of [TASK-088](TASK-088-asset-registry-action-success-toasts.md).

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/categories/pages/CategoriesPage.test.tsx | Modified | The create-failure test now fills and submits the form with a failing mutation that calls `onError` and never `onSuccess`, then asserts the inline Alert stays and no success toast is shown (How step 1). |
| frontend/src/features/assets/pages/AssetListPage.test.tsx | Modified | The not-found test now confirms the delete with a mutation that never calls `onSuccess`, then asserts the inline message stays and no success toast is shown (How step 2). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a category create attempt fails, When the dialog submits, Then the mocked mutation runs, no success toast is shown, and the inline error Alert remains. | `CategoriesPage.test.tsx > keeps the inline error and shows no success toast when create fails` | Pass |
| 2 | Given an asset delete attempt fails, When the user confirms deletion, Then the mocked mutation runs, no success toast is shown, and the not-found message remains. | `AssetListPage.test.tsx > shows the mapped not-found message when the asset is already gone` | Pass |
| 3 | Given a success toast is moved onto the submit/confirm path, When these tests run, Then they fail. | Temporarily added `toast.success('x')` to `CategoryDialog.onError` and to `DeleteAssetDialog.confirm()`; both tests failed with `expected "vi.fn()" to not be called at all, but actually been called 1 times`; reverted both temporary changes. | Pass |
| 4 | Given the change is complete, When type check, lint, format check, and tests run in `frontend/`, Then all pass. | `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test` | Pass |

Commands run: `yarn test ...CategoriesPage.test.tsx -t "..."` : 1 passed; `yarn test ...AssetListPage.test.tsx -t "..."` : 1 passed; `yarn typecheck` : passed; `yarn lint` : passed; `yarn format:check` : passed; `yarn test` : 21 files, 143 tests passed.

The first full run reported two unrelated 5-second timeouts (`AssetFormPage.test.tsx`, `UsersPage.test.tsx` icons); re-running those two files passed 25/25, and the following full run passed 143/143.

### Deviations
- None.

### Follow-ups
- None.
