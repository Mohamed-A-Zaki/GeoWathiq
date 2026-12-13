# TASK-087: Successful account create, edit, password reset, and delete show a toast

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md), [DS-016](../design-system/README.md#ds-016), [components.md (Toast and Alert)](../design-system/components.md)
- **Touches:** `frontend/src/features/users/components/CreateUserDialog.tsx`, `frontend/src/features/users/components/EditUserDialog.tsx`, `frontend/src/features/users/components/ResetPasswordDialog.tsx`, `frontend/src/features/users/components/DeleteUserDialog.tsx`, `frontend/src/shared/i18n/locales/en/common.json`, `frontend/src/shared/i18n/locales/ar/common.json`, `frontend/src/features/users/pages/UsersPage.test.tsx`
- **Thread:** None
- **Issue:** [#93](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/93)

## What
Each successful account create, edit, password reset, and delete on the users screen shows a success toast.

**Out of scope:** the failure feedback, which stays as the existing inline `Alert` inside the open dialog; the backend and its guards; and the category/asset toasts of [TASK-088](TASK-088-asset-registry-action-success-toasts.md).

## Why
The design system requires a toast for transient save/delete results and reserves inline `Alert` for persistent in-page messages ([components.md](../design-system/components.md), "Toast and Alert"; [DS-016](../design-system/README.md#ds-016) component states). The users dialogs currently only close on success, so they never satisfy that Approved rule, and [TASK-017](TASK-017-users-frontend.md) recorded "No success toast" as a deviation. The product rules themselves ([PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md)) do not change.

## How
1. In `frontend/src/features/users/components/CreateUserDialog.tsx`, `EditUserDialog.tsx`, `ResetPasswordDialog.tsx`, and `DeleteUserDialog.tsx`, import `toast` from `sonner`.
2. In each mutation `onSuccess` handler, before `onOpenChange(false)`, call `toast.success(...)` with the matching key: create → `users.toast.created`, edit → `users.toast.updated`, reset password → `users.toast.passwordReset`, delete → `users.toast.deleted`.
3. Add a `toast` object under `users` in `frontend/src/shared/i18n/locales/en/common.json` with `created`, `updated`, `passwordReset`, and `deleted`, and the matching Arabic values in `frontend/src/shared/i18n/locales/ar/common.json`. Follow the existing "Asset created." wording pattern already used by the asset form (`form.toast.*` in `assets.json`).
4. Keep every inline `Alert` error branch unchanged; a failed mutation must not fire a success toast.
5. In `frontend/src/features/users/pages/UsersPage.test.tsx`, add `vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))`, mock `useUpdateUser`, `useResetPassword`, and `useDeleteUser`, and assert `toast.success` is called with the localized message after each successful submit; add one failed-mutation case that asserts no success toast and the inline error remains.
6. Run `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn test` in `frontend/`.

## Acceptance criteria
- **Given** the admin fills a valid create form, **When** the account is created, **Then** `toast.success` shows "User created." and the dialog closes.
- **Given** a valid edit, **When** the account is saved, **Then** `toast.success` shows "User updated." and the dialog closes.
- **Given** a valid new password, **When** the reset is saved, **Then** `toast.success` shows "Password reset." and the dialog closes.
- **Given** a deletable account, **When** the admin confirms deletion, **Then** `toast.success` shows "User deleted." and the dialog closes.
- **Given** any of these mutations fails, **When** the server rejects it, **Then** no success toast appears and the matching inline `Alert` stays visible.
- **Given** the change is complete, **When** type check, lint, format check, and tests run, **Then** they all pass and the existing accessible names are unchanged.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Which account actions show a success toast?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | All actions, including password reset | ✅ | ✅ |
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
| A | One Fix task per feature (this task covers [FEAT-001](../features/FEAT-001-foundation-access.md)) | ✅ | ✅ |
| B | One Fix task for every screen across both features | | |
| C | One Fix task per screen | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen; [TASK-088](TASK-088-asset-registry-action-success-toasts.md) covers [FEAT-002](../features/FEAT-002-asset-registry.md).

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/users/components/CreateUserDialog.tsx` | Modified | Fire `toast.success(t('users.toast.created'))` before closing (How step 2). |
| `frontend/src/features/users/components/EditUserDialog.tsx` | Modified | Fire `toast.success(t('users.toast.updated'))` before closing. |
| `frontend/src/features/users/components/ResetPasswordDialog.tsx` | Modified | Fire `toast.success(t('users.toast.passwordReset'))` before closing. |
| `frontend/src/features/users/components/DeleteUserDialog.tsx` | Modified | Fire `toast.success(t('users.toast.deleted'))` before closing. |
| `frontend/src/shared/i18n/locales/en/common.json` | Modified | Added `users.toast.created/updated/passwordReset/deleted`. |
| `frontend/src/shared/i18n/locales/ar/common.json` | Modified | Added the matching Arabic toast messages. |
| `frontend/src/features/users/pages/UsersPage.test.tsx` | Modified | Mocked `sonner` and the three mutation hooks; added four success-toast tests and one failed-create test. |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Valid create shows "User created." and closes the dialog | `UsersPage.test.tsx > shows a success toast after creating an account` | Pass |
| 2 | Valid edit shows "User updated." and closes the dialog | `UsersPage.test.tsx > shows a success toast after editing an account` | Pass |
| 3 | Valid reset shows "Password reset." and closes the dialog | `UsersPage.test.tsx > shows a success toast after resetting a password` | Pass |
| 4 | Deletable account shows "User deleted." and closes the dialog | `UsersPage.test.tsx > shows a success toast after deleting an account` | Pass |
| 5 | Failed mutation shows no success toast and the inline `Alert` stays | `UsersPage.test.tsx > keeps the inline error and shows no success toast when create fails` | Pass |
| 6 | Type check, lint, format check, and tests pass with unchanged accessible names | `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test` | Pass |

Commands run: `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed after Prettier formatted the test file; `yarn test` -> 21 files / 139 tests passed (UsersPage 16/16).

### Deviations
- None. In the new tests the inputs are located by placeholder instead of label text because the required marker is part of the label text; no production behavior differs.

### Follow-ups
- The concurrent design-system change that introduced [DS-031](../design-system/README.md#ds-031) (superseding [DS-023](../design-system/README.md#ds-023)) is not covered by a task and leaves stale [DS-023](../design-system/README.md#ds-023) references in `tasks/README.md` and four records; it needs separate triage, not part of this task.
