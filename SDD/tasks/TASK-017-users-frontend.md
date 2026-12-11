# TASK-017: System Admins can manage accounts from the users screen

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-013](TASK-013-users-backend-and-admin-guards.md), [TASK-015](TASK-015-app-shell-and-role-navigation.md), [TASK-016](TASK-016-forced-password-change-screen.md)
- **Blocked by:** None
- **Sources:** [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md), [DS-016](../design-system/README.md#ds-016), [ARCH-023](../ARCHITECTURE.md#arch-023)
- **Touches:** `frontend/src/features/users/`, `frontend/src/app/router.tsx`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#21](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/21)

## What
The users screen lets a System Admin list, create, edit, reset the password of, and delete accounts with the server's guard errors shown clearly.

**Out of scope:** the server rules ([TASK-013](TASK-013-users-backend-and-admin-guards.md)), own-password change ([TASK-016](TASK-016-forced-password-change-screen.md)), and account self-registration (not in the product).

## Why
[PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), and [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) define the account fields and the two deletion guards. [ARCH-023](../ARCHITECTURE.md#arch-023) keeps the feature components inside the feature, and the design system supplies the table, dialog, form, and badge patterns.

## How
1. Create `frontend/src/features/users/` with `api/` hooks (`useUsers`, `useCreateUser`, `useUpdateUser`, `useResetPassword`, `useDeleteUser`), types, and a public `index.ts`.
2. Build `pages/UsersPage.tsx` with a TanStack Table of name, email, role, created date, and a trailing actions menu; include loading, empty, and error states.
3. Add a create dialog with name, email, role, and initial password; an edit dialog with name, email, and role (no password); a reset-password dialog; and a delete AlertDialog that shows the account name and requires confirmation.
4. Map server errors to inline messages: duplicate email, last-admin protection, `USER_CREATED_ASSETS`, and generic failures; never display a password after saving.
5. Add the `/users` route behind the admin guard and the `users` translation namespace; ensure a Viewer is redirected by the route guard and the nav link is already hidden.

## Acceptance criteria
- **Given** a System Admin on `/users`, **When** the page loads, **Then** the accounts appear in a table without any password data.
- **Given** a unique email and valid fields, **When** the admin creates a user, **Then** the dialog closes, the list refreshes, and the new account appears.
- **Given** the last admin or an asset creator, **When** the admin tries to delete or demote them, **Then** the matching server message is shown and the account remains.
- **Given** a reset-password dialog, **When** a valid new password is saved, **Then** the password is not displayed and the user can sign in with it.
- **Given** a Viewer, **When** `/users` is opened, **Then** the app does not show the page and the server rejects any direct API call.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
