# TASK-049: Require a confirmation dialog before enabling or disabling an account

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-035](TASK-035-global-visual-check.md), [TASK-048](TASK-048-table-action-tooltips.md)
- **Blocked by:** None
- **Sources:** [PRD-003](../prds/PRD-003-account-management.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-031](../design-system/README.md#ds-031), [DS-040](../design-system/README.md#ds-040), [DS-042](../design-system/README.md#ds-042), [components.md](../design-system/components.md), [ANSWERS-2026-12-19-ui-adjustments.md](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)
- **Touches:** frontend/src/features/users/components/ToggleUserStatusDialog.tsx, frontend/src/features/users/components/ToggleUserStatusDialog.test.tsx, frontend/src/features/users/pages/AccountsPage.tsx, frontend/src/features/users/pages/AccountsPage.test.tsx, frontend/src/shared/i18n/locales/ar/users.json, frontend/src/shared/i18n/locales/en/users.json
- **Thread:** None
- **Issue:** [#155](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/155)

## What

Open a token-styled confirmation dialog before enabling or disabling an account in the Accounts page, naming the account and consequence with a red destructive confirm button for disabling, a primary confirm button for enabling, and a cancel action, so status changes only happen after confirmation.

**Out of scope:** Changing backend status behavior, permissions, the self-row disabled toggle, or the last-active-admin server protection; the existing success/error toast copy and the account edit/reset-password dialogs are unchanged.

## Why

The owner asked in writing for a confirmation modal on the enable/disable action of accounts ([owner answer](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)). Currently clicking the power toggle in `AccountsPage` calls `useUpdateUser` immediately, so an accidental click disables an account and revokes its sessions without confirmation; [PRD-003](../prds/PRD-003-account-management.md) governs account status changes and [components.md](../design-system/components.md) Dialog previously listed the enable/disable toggle without a confirmation step. The owner chose red destructive confirm for disable and primary confirm for enable (option A), recorded as [DS-042](../design-system/README.md#ds-042).

## How

1. Add `frontend/src/features/users/components/ToggleUserStatusDialog.tsx` using shadcn `AlertDialog` (same shell as the other account/category confirmation dialogs and the [components.md](../design-system/components.md) Dialog spec) with props `open`, `onOpenChange`, `user`; it calls `useUpdateUser` on confirm and is keyed by user id. For an active account show a disable title, body naming the account and stating that sign-in is blocked immediately and current sessions are revoked, a destructive (red) confirm button with a loading spinner while pending; for an inactive account show an enable title, body naming the account and stating sign-in is allowed again, and a primary confirm button; both offer cancel (and close button) disabled while pending. On success show the existing `toast.success(t('toast.updated'))` and close; on error map through `usersErrorKey`/`errorText` as today, show the error toast, and keep the dialog open so the admin can cancel. Add the localized title/body/confirm strings to `frontend/src/shared/i18n/locales/ar/users.json` and `frontend/src/shared/i18n/locales/en/users.json` under a new `statusConfirm` group with the account name interpolated.
2. Update `frontend/src/features/users/pages/AccountsPage.tsx` so the table's `onToggleStatus` only opens the confirmation dialog for the selected account (replace the immediate `updateUser.mutate` handler with dialog state and render `<ToggleUserStatusDialog key={user.id} ...>`); keep `useUpdateUser` only where needed (in the dialog) and keep the existing self-row disabled toggle and success/error behavior.
3. Add `frontend/src/features/users/components/ToggleUserStatusDialog.test.tsx` covering: active account shows disable title/body supporting both languages, destructive red confirm button, and confirming calls the mutation with `{ id, status: 'inactive' }`, shows success toast, and closes; cancel/close/Escape calls no mutation; inactive account shows enable title/body and primary confirm calling `{ id, status: 'active' }`; pending disables buttons and shows spinner; mutation error shows the mapped error toast and keeps the dialog open. Update `AccountsPage.test.tsx` toggle tests so clicking enable/disable opens the dialog without mutating until confirm, and confirm triggers the status update. Run the affected tests, the full frontend unit suite, type check, lint, format check, and production build; with the local stack running, spot-check the Accounts page enable/disable dialogs in Arabic and English with the tooltip from [TASK-048](TASK-048-table-action-tooltips.md); run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** an active account row in the Accounts table and an admin who is not that account, **When** they click the disable action, **Then** a confirmation dialog opens naming the account and explaining that sign-in is blocked immediately and current sessions are revoked, with a destructive red confirm button and cancel/close, and no mutation has run yet.
- **Given** the disable confirmation dialog, **When** the admin cancels, closes, or presses Escape, **Then** the dialog closes without calling the status mutation; **When** the admin confirms, **Then** the update runs with `status: 'inactive'`, buttons disable while pending, and on success the success toast shows and the dialog closes.
- **Given** an inactive account row, **When** the admin clicks enable, **Then** the confirmation dialog names the account and states sign-in is allowed again with a primary confirm button and cancel; confirming calls the status mutation with `status: 'active'`.
- **Given** a failed status update (for example the last-active-admin protection), **When** the admin confirms, **Then** the mapped localized error toast appears and the dialog stays open without a false success.
- **Given** the current user's own active row, **When** it renders, **Then** the status toggle remains disabled and does not open the dialog.
- **Given** the new and updated tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should account enable/disable in the Accounts page require a confirmation dialog, and if so which confirm-button style should it use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Confirmation dialog showing the account name and consequence (disable blocks sign-in immediately and revokes current sessions; enable restores sign-in), with a destructive red confirm button for disable, primary confirm for enable, and cancel (Recommended) | yes | yes |
| B | Same dialog with a primary confirm button in both states | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)); recorded as [DS-042](../design-system/README.md#ds-042).

## Spec changes

- Added [DS-042](../design-system/README.md#ds-042) (account enable/disable confirmation dialog with destructive red confirm for disable and primary for enable) to [design-system/README.md](../design-system/README.md) and updated the Dialog section of [components.md](../design-system/components.md); recorded in [ANSWERS-2026-12-19-ui-adjustments.md](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md).

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/users/components/ToggleUserStatusDialog.tsx | Added | New `AlertDialog`-based status confirmation dialog with props `open`, `onOpenChange`, `user`; calls `useUpdateUser` only on confirm. Active account: disable title, body naming the account and stating sign-in is blocked immediately and current sessions are revoked, destructive confirm button with loading spinner while pending; inactive account: enable title, body naming the account and stating sign-in is allowed again, primary confirm button; both render cancel and a ghost close button disabled while pending. On success shows `toast.success(t('toast.updated'))` and closes; on error maps through `usersErrorKey` (USER_NOT_FOUND → `errors.notFound`, GENERIC → `errors.generic`, known codes through the shared `validation` namespace), shows the error toast, and keeps the dialog open. Footer uses the fixed dialog footer classes from [TASK-047](TASK-047-fix-dialog-footer-clipping.md) (How steps 1 and 2) |
| frontend/src/features/users/components/ToggleUserStatusDialog.test.tsx | Added | Tests covering disable title/body and destructive red confirm without mutating, Arabic labels, confirm calls `{ id, status: 'inactive' }` + success toast + closes, cancel/close/Escape close with no mutation, enable title/body and primary confirm calling `{ id, status: 'active' }`, pending disables all buttons with spinner and blocks confirm/close, and mapped error toast keeps the dialog open (How step 3) |
| frontend/src/features/users/pages/AccountsPage.tsx | Modified | Replaced the immediate `handleToggleStatus` `updateUser.mutate` handler and `useUpdateUser` usage with `statusUser` state; `onToggleStatus={setStatusUser}` only opens the dialog and `<ToggleUserStatusDialog key={statusUser.id} open user={statusUser} ...>` is rendered on demand; removed the now-unused `toast` import and `errorText` helper while keeping `usersErrorKey` for the list error and `tValidation` for the not-authorized alert (How step 2) |
| frontend/src/features/users/pages/AccountsPage.test.tsx | Modified | Updated toggle tests so clicking disable/enable opens the confirmation dialog without calling the mutation until confirm, confirm triggers the status update and success toast, a failed update keeps the dialog open with the mapped error toast, the self-row toggle stays disabled and opens no dialog, and an Arabic confirm/cancel test asserts RTL labels; existing tooltip and reset-password assertions preserved (How step 3) |
| frontend/src/shared/i18n/locales/en/users.json | Modified | Added the `statusConfirm` group (`disableTitle`, `disableBody`, `disableConfirm`, `enableTitle`, `enableBody`, `enableConfirm`, `close`) with the account name interpolated (How step 1) |
| frontend/src/shared/i18n/locales/ar/users.json | Modified | Added the matching Arabic `statusConfirm` group with the account name interpolated (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an active account row in the Accounts table and an admin who is not that account, When they click the disable action, Then a confirmation dialog opens naming the account and explaining that sign-in is blocked immediately and current sessions are revoked, with a destructive red confirm button and cancel/close, and no mutation has run yet. | `ToggleUserStatusDialog.test.tsx` and `AccountsPage.test.tsx` new disable-dialog tests pass; temporary Playwright check on the running stack in `en`/`ar` at 1440×900 and 390×844 opened the dialog for a non-self active row, measured title `Disable account?`/`تعطيل الحساب؟`, exact body naming the account, `data-variant="destructive"`, confirm background `rgb(185, 28, 28)` (red), one `Cancel`/`إلغاء` and one `Close`/`إغلاق` button, `dir` ltr/rtl, no mutation or toast before confirm, and no `pageErrors` (screenshots `task049/disable-dialog-en-1440.png`, `disable-dialog-ar-1440.png`) | Pass |
| 2 | Given the disable confirmation dialog, When the admin cancels, closes, or presses Escape, Then the dialog closes without calling the status mutation; When the admin confirms, Then the update runs with `status: 'inactive'`, buttons disable while pending, and on success the success toast shows and the dialog closes. | Unit tests assert cancel/close/Escape close with zero mutation calls and pending disables cancel/close/confirm with a spinner; Playwright verified Escape, Cancel, and close-button closing with no toast, and the confirm flow disabled a row (`viewer.32`), showed `Account updated.` and the Inactive status, then re-enabled it to restore the demo state | Pass |
| 3 | Given an inactive account row, When the admin clicks enable, Then the confirmation dialog names the account and states sign-in is allowed again with a primary confirm button and cancel; confirming calls the status mutation with `status: 'active'`. | `ToggleUserStatusDialog.test.tsx` enable test and `AccountsPage.test.tsx` enable test assert `{ id, status: 'active' }` and `data-variant="default"`; Playwright measured title `Enable account?`/`تفعيل الحساب؟`, exact body naming the account, confirm background `rgb(23, 107, 82)` (green primary, not red), `Cancel` and `Close` present, and the confirm flow restored the disabled row to Active (screenshots `task049/enable-dialog-en-390.png`) | Pass |
| 4 | Given a failed status update (for example the last-active-admin protection), When the admin confirms, Then the mapped localized error toast appears and the dialog stays open without a false success. | Both test files simulate an `ApiError('LAST_ACTIVE_ADMIN', ..., 409)` error: `toast.error('At least one active System Admin must remain.')` fires, `toast.success` is not called, the dialog stays open and `onOpenChange` is not called with false (existing `usersErrorKey` mapping preserved) | Pass |
| 5 | Given the current user's own active row, When it renders, Then the status toggle remains disabled and does not open the dialog. | `AccountsPage.test.tsx` self-toggle test asserts the button is disabled, clicking fires no dialog and no mutation; Playwright runs in all four locale/viewport combinations walked past the disabled self row with 0 page errors | Pass |
| 6 | Given the new and updated tests, full frontend unit suite, type check, lint, format check, and production build, When they run after the change, Then all pass. | `ToggleUserStatusDialog.test.tsx` 7/7 pass; `AccountsPage.test.tsx` 20/21 pass (the one failure is the pre-existing reset-password test); full suite 640/643 pass with only the same 3 pre-existing unrelated failures documented under Deviations; `tsc -b --noEmit`, `eslint` on the changed TS/TSX files, `prettier --write` on the changed files, and `vite build` pass | Pass (pre-existing failures noted) |

Commands run: `node node_modules/vitest/vitest.mjs run src/features/users/components/ToggleUserStatusDialog.test.tsx src/features/users/pages/AccountsPage.test.tsx`; full `node node_modules/vitest/vitest.mjs run` (640 passed, 3 failed as noted); `node node_modules/typescript/bin/tsc -b --noEmit`; `node node_modules/eslint/bin/eslint.js` on the changed TS/TSX files; `node node_modules/prettier/bin/prettier.cjs --write` on the changed files; `node node_modules/vite/bin/vite.js build`; temporary Playwright script `C:\Users\Lenovo\AppData\Local\Temp\opencode\verify_049_dialog.js` against `http://localhost:5173` verifying the Accounts enable/disable confirmation dialogs and the [TASK-048](TASK-048-table-action-tooltips.md) tooltip on row actions in `en`/`ar` at 1440×900 and 390×844 (`pageErrors: []`, 4 locale/viewport runs); `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, `index`.

### Deviations
- None. The dialog titles/bodies/confirm labels live under a new `statusConfirm` group in both `users.json` files (with `close` for the dialog close button label) while the existing `toast.updated`, `cancel`, `alerts.cannotSelfDisable`, and `errors.*` keys are reused unchanged.
- Full-suite failures are the same pre-existing unrelated ones recorded for [TASK-046](TASK-046-custom-date-picker.md), [TASK-047](TASK-047-fix-dialog-footer-clipping.md), and [TASK-048](TASK-048-table-action-tooltips.md): `env.test.ts` from the local git-ignored `frontend/.env` value `VITE_API_BASE_URL=http://localhost:3000/api/v1`, and `ResetPasswordDialog.test.tsx` + `AccountsPage.test.tsx` (the reset-password dialog test) from the pre-existing uncommitted edit in `ResetPasswordDialog.tsx` that comments out the info alert (preserved untouched).

### Follow-ups
- None.
