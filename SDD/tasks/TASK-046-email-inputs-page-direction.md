# TASK-046: Email inputs follow the page direction

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-014](TASK-014-login-session-and-route-guard.md), [TASK-017](TASK-017-users-frontend.md)
- **Blocked by:** None
- **Sources:** [DS-023](../design-system/README.md#ds-023) (superseded by [DS-031](../design-system/README.md#ds-031)), [DS-016](../design-system/README.md#ds-016), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)
- **Touches:** `frontend/src/features/auth/pages/LoginPage.tsx`, `frontend/src/features/users/components/CreateUserDialog.tsx`, `frontend/src/features/users/components/EditUserDialog.tsx`
- **Thread:** None
- **Issue:** [#52](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/52)

## What
The login and user-management email inputs inherit the page direction instead of forcing `dir="ltr"`, so their Arabic placeholder and typed text align to the inline-start.

**Out of scope:** changing the placeholder wording ([TASK-047](TASK-047-localized-email-placeholder.md)), the read-only email display in `UsersTable` and other non-input LTR data (asset numbers, coordinates), and the inputs' `type`, `inputMode`, `autoComplete`, validation, or error behavior.

## Why
[DS-023](../design-system/README.md#ds-023) makes editable text inputs, including email fields, follow the page direction, and [DS-016](../design-system/README.md#ds-016) aligns input text to `dir`; [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) requires the layout direction to match the active language. Without this, the email fields force LTR in Arabic, so their label and placeholder point in opposite directions.

## How
1. In `frontend/src/features/auth/pages/LoginPage.tsx`, remove `dir="ltr"` from the email `Input` only; the password `Input` already inherits the page direction.
2. In `frontend/src/features/users/components/CreateUserDialog.tsx`, remove `dir="ltr"` from the email `Input`.
3. In `frontend/src/features/users/components/EditUserDialog.tsx`, remove `dir="ltr"` from the email `Input`.
4. Keep `type="email"`, `inputMode="email"`, `autoComplete`, the placeholder, field ids, and validation behavior unchanged.
5. Keep the `UsersTable` email cell LTR, because it is read-only data isolated per [DS-023](../design-system/README.md#ds-023), not an editable input.

## Acceptance criteria
- **Given** Arabic is active, **When** the login, create-user, or edit-user email input renders, **Then** its resolved direction is `rtl` and its placeholder/typed text aligns to the inline-start (right).
- **Given** English is active, **When** the same email inputs render, **Then** their resolved direction is `ltr`.
- **Given** Arabic is active, **When** the user types an email, **Then** the value is retained and the email validation still rejects invalid formats.
- **Given** the users table email column, **When** it renders in Arabic, **Then** the email value stays LTR-isolated.
- **Given** the original [TASK-014](TASK-014-login-session-and-route-guard.md) and [TASK-017](TASK-017-users-frontend.md) acceptance criteria, **When** this task is verified, **Then** they still pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The direction scope (all app email inputs) was chosen during the [DS-023](../design-system/README.md#ds-023) change flow.

## Spec changes
[DS-023](../design-system/README.md#ds-023) (new) supersedes the "emails remain LTR" guideline under [DS-018](../design-system/README.md#ds-018) for editable inputs; read-only email/URL data stays LTR-isolated.

## Implementation record

### Result
Removed the forced `dir="ltr"` from the email `Input` in `LoginPage.tsx`, `CreateUserDialog.tsx`, and `EditUserDialog.tsx`. The email inputs now inherit the page direction (`rtl` in Arabic, `ltr` in English) while `type="email"`, `inputMode="email"`, `autoComplete`, placeholders, and validation are unchanged. The read-only email cell in `UsersTable` keeps `dir="ltr"`.

### Verification
| Check | Result |
| --- | --- |
| `yarn typecheck` (frontend) | Pass |
| `yarn lint` (frontend) | Pass |
| `yarn prettier --check` on the three changed files | Pass |
| `yarn build` (frontend) | Pass |
| Browser — Arabic login email resolved direction `rtl`, no forced `dir`, `type`/`inputMode` kept | Pass |
| Browser — Arabic login password resolved direction `rtl` | Pass |
| Browser — Arabic create-user and edit-user email inputs resolved direction `rtl`, no forced `dir` | Pass |
| Browser — English login and create-user email inputs resolved direction `ltr`, no forced `dir` | Pass |
| Browser — Arabic users table email stays `ltr`-isolated | Pass |
| Browser — sign-in succeeds, session survives reload, anonymous `/users` redirects to `/login` ([TASK-014](TASK-014-login-session-and-route-guard.md) smoke) | Pass |
| Browser total | 15/15 checks |

Verification ran against the local backend and a Vite server on the allowed origin (`http://localhost:5173`) using a temporary non-must-change System Admin, which was removed afterwards.

### Follow-ups
None.
