# TASK-017: System Admins can manage accounts from the users screen

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/users/types.ts` | Created | `User`, role union, payloads, and the shared role-label key ([PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-012](../prds/PRD-012-account-core-fields.md)) |
| `frontend/src/features/users/api/users.keys.ts` | Created | Stable TanStack Query keys for the users list |
| `frontend/src/features/users/api/users.api.ts` | Created | `GET/POST /users`, `PATCH /users/:id`, `PATCH /users/:id/password`, `DELETE /users/:id` calls through the shared API client |
| `frontend/src/features/users/api/useUsers.ts` | Created | List query with loading/error states |
| `frontend/src/features/users/api/useCreateUser.ts` | Created | Create mutation and list invalidation |
| `frontend/src/features/users/api/useUpdateUser.ts` | Created | Edit mutation and list invalidation |
| `frontend/src/features/users/api/useResetPassword.ts` | Created | Password-reset mutation and list invalidation |
| `frontend/src/features/users/api/useDeleteUser.ts` | Created | Delete mutation and list invalidation |
| `frontend/src/features/users/errorMessages.ts` | Created | Maps `DUPLICATE_EMAIL`, `LAST_ADMIN`, `USER_CREATED_ASSETS`, `USER_NOT_FOUND`, and unknown failures to message keys ([PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md)) |
| `frontend/src/features/users/components/UsersTable.tsx` | Created | TanStack Table of name, email, role badge, created date, and a row actions menu, plus a loading skeleton (How step 2, [DS-016](../design-system/README.md#ds-016)) |
| `frontend/src/features/users/components/CreateUserDialog.tsx` | Created | Create dialog with name, email, role, and initial password; duplicate-email error goes inline on the email field (How steps 3–4, [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md)) |
| `frontend/src/features/users/components/EditUserDialog.tsx` | Created | Edit dialog without a password field; role demotion surfaces the last-admin message (How steps 3–4) |
| `frontend/src/features/users/components/ResetPasswordDialog.tsx` | Created | Password-reset dialog; the value is never rendered after saving (How steps 3–4, [PRD-011](../prds/PRD-011-admin-created-initial-password.md)) |
| `frontend/src/features/users/components/DeleteUserDialog.tsx` | Created | Destructive AlertDialog that names the account and shows the last-admin and asset-creator errors (How steps 3–4, [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md)) |
| `frontend/src/features/users/pages/UsersPage.tsx` | Created | Page with loading, empty, and error states plus the four dialogs (How steps 2–4) |
| `frontend/src/features/users/index.ts` | Created | Public feature export ([ARCH-023](../ARCHITECTURE.md#arch-023)) |
| `frontend/src/app/router.tsx` | Modified | Added `/users` behind `SystemAdminRoute`, which sends a Viewer to `/403` (How step 5) |
| `frontend/src/shared/i18n/locales/en/common.json` | Modified | English users title, columns, fields, dialog, validation, and error strings |
| `frontend/src/shared/i18n/locales/ar/common.json` | Modified | Arabic users title, columns, fields, dialog, validation, and error strings ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)) |
| `frontend/package.json` | Modified | Added `@tanstack/react-table@8.21.3` (How step 2) |
| `frontend/yarn.lock` | Modified | Lockfile for the new table dependency |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a System Admin on `/users`, When the page loads, Then the accounts appear in a table without any password data | Playwright harness: the admin opened `/users`, the account row rendered, there was no `Password` column, and the table text contained no Argon2/bcrypt hash | Pass |
| 2 | Given a unique email and valid fields, When the admin creates a user, Then the dialog closes, the list refreshes, and the new account appears | Same harness: creating `viewer1@example.com` detached the dialog and the new row appeared after the refetch; a second submit with the same email showed the inline duplicate-email message | Pass |
| 3 | Given the last admin or an asset creator, When the admin tries to delete or demote them, Then the matching server message is shown and the account remains | Same harness: deleting and demoting the sole admin both showed `At least one active System Admin is required` and the admin row stayed with its role; a viewer with an inserted asset showed `This user created assets and cannot be deleted` and remained until the asset was removed | Pass |
| 4 | Given a reset-password dialog, When a valid new password is saved, Then the password is not displayed and the user can sign in with it | Same harness: reset detached the dialog, the new value never appeared in the page text, and a separate context signed in as that viewer with the new password | Pass |
| 5 | Given a Viewer, When `/users` is opened, Then the app does not show the page and the server rejects any direct API call | Same harness: the viewer context had no `Users` nav link, opening `/users` landed on the 403 page, and `GET /api/v1/users` returned 403 | Pass |

Commands run:
- `frontend`: `yarn format` → formatted the new/changed files.
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass (one React Compiler incompatibility warning on `useReactTable`, suppressed locally with a rationale).
- `frontend`: `yarn build` → pass (existing >500 kB chunk warning remains).
- Temporary Playwright harness (`chromium` via `playwright-core`, headless Chrome) against the running backend and Vite dev server → all 23 checks passed, including the five criteria above.
- The seeded admin row (`password_hash`, `must_change_password`) was snapshotted before the run and restored afterwards; the final query confirmed `must_change_password = true` and no test accounts left behind.

### Deviations
- **Translation strings reuse the `common` namespace (user choice):** the user selected "Reuse common namespace" instead of adding a new `users` namespace, so all strings live under `users.*` in `locales/{en,ar}/common.json` and `shared/i18n/index.ts` was not edited. This stays within the Touches `frontend/src/shared/i18n/locales/`.
- **Touches extended to dependency files:** How step 2 requires TanStack Table, so `frontend/package.json` and `frontend/yarn.lock` were added to Touches to add `@tanstack/react-table`.
- **Table version pinned to v8:** `@tanstack/react-table@8.21.3` is used because v9 ships a different, unstable API; the task only named "TanStack Table".
- **Select z-index workaround:** the shared `Select` portals at `--z-dropdown` (20), below the dialog overlay (30), so role selection was unclickable inside a dialog. The two dialogs apply `z-[calc(var(--z-modal)+1)]` locally; the shared component was not changed to stay within Touches.
- **React Compiler suppression:** `useReactTable` cannot be memoized by the React Compiler, so one targeted `react-hooks/incompatible-library` disable is documented above the call.
- **No success toast:** the app has no mounted Toaster, so success is shown by the refreshed table rather than a notification.

### Follow-ups
- Consider moving the Select-over-modal z-index handling into `frontend/src/shared/ui/select.tsx` (or a design token) if another dialog adds a Select; that is a shared-UI change outside this task's Touches.
- [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) adds the frontend test foundations; the users screen currently has only the temporary Playwright harness.
