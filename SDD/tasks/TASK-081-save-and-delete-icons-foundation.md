# TASK-081: The foundation save and delete actions show leading icons

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md), [PRD-035](../prds/PRD-035-forced-initial-password-change.md), [DS-016](../design-system/README.md#ds-016), [DS-027](../design-system/README.md#ds-027), [ARCH-023](../ARCHITECTURE.md#arch-023)
- **Touches:** `frontend/src/features/users/components/CreateUserDialog.tsx`, `frontend/src/features/users/components/EditUserDialog.tsx`, `frontend/src/features/users/components/ResetPasswordDialog.tsx`, `frontend/src/features/users/components/DeleteUserDialog.tsx`, `frontend/src/features/auth/pages/ChangePasswordPage.tsx`, `frontend/src/features/users/pages/UsersPage.test.tsx`
- **Thread:** None
- **Issue:** [#87](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/87)

## What
The save, reset-password, change-password, and account-deletion actions on the foundation screens show their [DS-027](../design-system/README.md#ds-027) leading icon while keeping their labels.

**Out of scope:** the login submit button (answered in Planning decisions Q1), the asset and category actions ([TASK-083](TASK-083-save-and-delete-icons-assets.md)), the page-header back control ([TASK-082](TASK-082-shared-page-header-and-back-control.md)), and the row-menu icons, which stay unchanged.

## Why
[DS-027](../design-system/README.md#ds-027) requires every save action to carry a leading `check` icon and every destructive confirm a leading `trash-2` icon, with the label kept, so the primary action is recognizable before the label is read. The foundation dialogs and the forced password-change screen currently show only the pending spinner, so they do not satisfy the Approved action-icon rule. [DS-016](../design-system/README.md#ds-016) defines the button and dialog states that the icons must fit.

## How
1. In `frontend/src/features/users/components/CreateUserDialog.tsx`, `EditUserDialog.tsx`, and `ResetPasswordDialog.tsx`, import `Check` from `lucide-react` next to `Loader2` and change the idle branch of the submit button from `null` to `<Check className="size-4" aria-hidden="true" />`. Keep the `Loader2` spinner in the pending branch, the label `<span>`, and every `disabled`/`aria-busy` prop.
2. In `frontend/src/features/users/components/DeleteUserDialog.tsx`, import `Trash2` and render `<Trash2 className="size-4" aria-hidden="true" />` in the idle branch of the destructive confirm button. Keep the cancel action text-only.
3. In `frontend/src/features/auth/pages/ChangePasswordPage.tsx`, render `<Check className="size-4" aria-hidden="true" />` in the idle branch of the submit button. Do not change `frontend/src/features/auth/pages/LoginPage.tsx`: the user chose data-save forms only.
4. Do not change the accessible names, the label text, the pending spinner, the `aria-busy` state, the button variants, or the icon size. The shared `Button` base already provides `gap-2` ([DS-027](../design-system/README.md#ds-027) `button.icon.gap`).
5. Extend `frontend/src/features/users/pages/UsersPage.test.tsx` with a focused case that opens the create dialog and asserts the idle submit button contains an `svg` icon and that Cancel does not. Cover the edit, reset-password, and delete dialogs the same way if the existing row-menu helpers allow it; otherwise assert the rendered create dialog and rely on the shared ternary for the other dialogs.
6. Run the frontend type check, lint, format check, and test suite.

## Acceptance criteria
- **Given** the create-account dialog is idle, **When** it renders, **Then** the submit button shows a `check` icon before the label.
- **Given** the edit-account and reset-password dialogs are idle, **When** they render, **Then** their submit buttons show a `check` icon before the label.
- **Given** the delete-account confirm dialog is idle, **When** it renders, **Then** the destructive confirm button shows a `trash-2` icon before the label and Cancel has no icon.
- **Given** the forced change-password screen is idle, **When** it renders, **Then** the submit button shows a `check` icon before the label.
- **Given** any of these actions is pending, **When** the request runs, **Then** the spinner replaces the leading icon and the label and `aria-busy` remain.
- **Given** the login screen, **When** it renders, **Then** its submit button stays text-only.
- **Given** the change is complete, **When** type check, lint, format check, and tests run, **Then** they all pass and the existing accessible names are unchanged.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Does the login submit button also get the `check` icon?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Data-save forms only: create/edit/reset-password/change-password get `check`; "Sign in" stays text-only | ✅ | ✅ |
| B | Every submit including "Sign in" | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen. The login submit button is unchanged.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/users/components/CreateUserDialog.tsx | Modified | Import `Check`; idle submit shows the leading check (How step 1) |
| frontend/src/features/users/components/EditUserDialog.tsx | Modified | Import `Check`; idle submit shows the leading check (How step 1) |
| frontend/src/features/users/components/ResetPasswordDialog.tsx | Modified | Import `Check`; idle submit shows the leading check (How step 1) |
| frontend/src/features/users/components/DeleteUserDialog.tsx | Modified | Import `Trash2`; idle destructive confirm shows the leading trash icon (How step 2) |
| frontend/src/features/auth/pages/ChangePasswordPage.tsx | Modified | Import `Check`; idle submit shows the leading check (How step 3) |
| frontend/src/features/users/pages/UsersPage.test.tsx | Modified | Create/edit/reset/delete icon coverage and a create pending-state case (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the create-account dialog is idle, When it renders, Then the submit button shows a `check` icon before the label. | `UsersPage.test.tsx > shows a leading check on the create action and no icon on Cancel`: submit contains `svg.lucide-check`, label "Create user" still present. | Pass |
| 2 | Given the edit-account and reset-password dialogs are idle, When they render, Then their submit buttons show a `check` icon before the label. | `UsersPage.test.tsx > shows the leading icons in the edit, reset-password, and delete dialogs`: "Save changes" and "Reset password" submits contain `svg.lucide-check`. | Pass |
| 3 | Given the delete-account confirm dialog is idle, When it renders, Then the destructive confirm button shows a `trash-2` icon before the label and Cancel has no icon. | Same test: confirm "Delete" contains `svg.lucide-trash-2`; AlertDialog Cancel has no `svg`. | Pass |
| 4 | Given the forced change-password screen is idle, When it renders, Then the submit button shows a `check` icon before the label. | Manual browser check (Chromium, `/change-password`, mocked `/auth/me`): submit has 1 `svg`, class `lucide-check`, first child `svg`, label "تغيير كلمة المرور", `aria-busy="false"`. | Pass |
| 5 | Given any of these actions is pending, When the request runs, Then the spinner replaces the leading icon and the label and `aria-busy` remain. | `UsersPage.test.tsx > replaces the create check with the spinner while pending` (no check, `svg.animate-spin`, label, `aria-busy="true"`); browser check of change-password with a delayed `PATCH /auth/password` (spinner, no check, label, `aria-busy="true"`, disabled); edit/reset/delete use the same ternary (code review). | Pass |
| 6 | Given the login screen, When it renders, Then its submit button stays text-only. | Browser check (`/login`): submit has 0 `svg`, label "تسجيل الدخول", `aria-busy="false"`. | Pass |
| 7 | Given the change is complete, When type check, lint, format check, and tests run, Then they all pass and the existing accessible names are unchanged. | Commands below; tests query the buttons by their accessible names ("Create user", "Save changes", "Reset password", "Delete", "Cancel"). | Pass |

Commands run: `yarn typecheck` (pass), `yarn lint` (pass), `yarn format:check` (pass), `yarn test` (20 files, 121 tests passed), `yarn build` (pass; pre-existing chunk-size warning only).

### Deviations
- `UsersPage.test.tsx` also adds a pending-state case (mocking `useCreateUser`) beyond the idle create assertion in How step 5, and opens the edit, reset-password, and delete dialogs through the existing row menu as step 5 allowed. This adds proof for criteria 2, 3, and 5 without changing app behavior.

### Follow-ups
- `ChangePasswordPage` has no unit test file; its idle and pending icon states were verified in the browser only. If regression coverage is wanted, plan a test task. Not a task yet.
- Edit, reset-password, and delete pending states are covered by the shared ternary and code review, not by individual pending tests. Not a task yet.
