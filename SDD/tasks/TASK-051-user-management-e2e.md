# TASK-051: Browser e2e for user management and protected deletions

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md)
- **Blocked by:** None
- **Sources:** [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/users.spec.ts`
- **Thread:** None
- **Issue:** [#57](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/57)

## What
A browser e2e spec proves an admin can create, edit, reset, and delete accounts, while the last-admin and asset-creator deletions are refused in the UI.

**Out of scope:** Backend-only user tests; role denial for Viewers ([TASK-050](TASK-050-viewer-access-e2e.md)); changing server rules or seed data.

## Why
[PRD-002](../prds/PRD-002-admin-only-account-provisioning.md) and [PRD-012](../prds/PRD-012-account-core-fields.md) require admin-managed accounts, [PRD-011](../prds/PRD-011-admin-created-initial-password.md) requires an initial password and reset, [PRD-009](../prds/PRD-009-minimum-one-active-admin.md) keeps at least one active admin, and [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) protects users who created assets. The users screen and dialogs have Vitest coverage, but no browser spec proves the full dialog flow or that both protected-delete errors reach the user.

## How
1. Create `e2e/users.spec.ts` with `useEnglish(page)` in `test.beforeEach` and `const cleanup = createCleanup()` per test.
2. Sign in as the admin, open `/users`, and read `GET /users` through `api(page)`. Only when the admin is the sole `system_admin`, open the admin row's `Actions` menu, choose `Delete`, confirm, and expect `At least one active System Admin is required.` with the row still present. If another admin exists, `test.skip` this case with a message so the local database is never changed.
3. Create a Viewer through `Add user`: unique full name and email, role `Viewer`, and an initial password. Submit `Create user` and expect the row with the email. Track the new user ID from `GET /users`.
4. Edit that row: `Actions` -> `Edit`, change the full name, save `Save changes`, and expect the new name in the row.
5. Reset the Viewer password: `Actions` -> `Reset password`, set a new password, submit, sign out, and sign in as the Viewer with the new password; expect the main navigation. Sign out and sign back in as the admin.
6. Delete the Viewer: `Actions` -> `Delete`, confirm, and expect the row to disappear. Then attempt to sign in with the Viewer's email and reset password and expect `Sign-in failed`.
7. Creator protection: create a second `system_admin` through `api(page)`, create a unique category, sign in as the second admin, create a unique asset with `photoFile()` through `api(page)`, then sign back in as the original admin. Open the second admin's `Actions` -> `Delete` and confirm; expect `This user created assets and cannot be deleted.` and keep the row.
8. In `finally`, call `cleanup.run(page)` to delete the asset, category, second admin, and any remaining temporary Viewer. Run `npx playwright test e2e/users.spec.ts` and then `npm run test:e2e`.

## Acceptance criteria
- **Given** the signed-in admin is the only System Admin, **When** they confirm deleting that account, **Then** the dialog shows `At least one active System Admin is required.` and the row remains.
- **Given** the admin creates a Viewer through the dialog, **When** they edit the account, **Then** the updated full name appears in the users table.
- **Given** the admin resets the Viewer password, **When** the Viewer signs in with the new password, **Then** the main navigation appears.
- **Given** an eligible Viewer, **When** the admin confirms deletion, **Then** the row disappears and the deleted credentials no longer sign in.
- **Given** a second admin who created an asset, **When** the original admin confirms deletion, **Then** the dialog shows `This user created assets and cannot be deleted.` and the row remains.
- **Given** the spec finishes or fails, **When** cleanup runs, **Then** the temporary asset, photo, category, admin, and Viewer are removed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Which user-management rules should the browser e2e cover?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Cover both the last-admin rule and the asset-creator protection | ✅ | ✅ |
| B | Cover only the normal create/edit/delete flow | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen. The last-admin UI case is skipped when the local database already has more than one admin, so the spec never deletes a real account.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/users.spec.ts | Created | Two browser scenarios: last-admin refusal and full create/edit/reset/delete plus asset-creator protection (How steps 1-8) |
| SDD/tasks/TASK-051-user-management-e2e.md | Updated | Status and this record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the signed-in admin is the only System Admin, when they confirm deleting that account, then the dialog shows `At least one active System Admin is required.` and the row remains | `npm run test:e2e -- e2e/users.spec.ts` -> last-admin test filters `GET /users`, skips when more than one admin exists, otherwise confirms delete, sees the error, cancels, and finds the row again | Pass |
| 2 | Given the admin creates a Viewer through the dialog, when they edit the account, then the updated full name appears in the users table | Same spec -> `Add user` dialog creates a unique Viewer with role `Viewer`, `Actions` -> `Edit`, `Save changes`, then the updated name is visible | Pass |
| 3 | Given the admin resets the Viewer password, when the Viewer signs in with the new password, then the main navigation appears | Same spec -> `Actions` -> `Reset password`, sign out, sign in with the reset password, `Main navigation` visible | Pass |
| 4 | Given an eligible Viewer, when the admin confirms deletion, then the row disappears and the deleted credentials no longer sign in | Same spec -> `Actions` -> `Delete` -> confirm, row count 0, sign-out then a sign-in attempt returns `failed` | Pass |
| 5 | Given a second admin who created an asset, when the original admin confirms deletion, then the dialog shows `This user created assets and cannot be deleted.` and the row remains | Same spec -> second admin created through `api(page)`, category and asset created, delete error shown, dialog cancelled, row still present | Pass |
| 6 | Given the spec finishes or fails, when cleanup runs, then the temporary asset, photo, category, admin, and Viewer are removed | Both tests call `cleanup.run(page)` in `finally`; the main test then confirms the asset, category, second admin, and Viewer are absent through the API | Pass |

Commands run: `npm run test:e2e -- e2e/users.spec.ts` -> 2 passed; `npm run test:e2e` -> 8 passed. The first run failed only because an open Radix AlertDialog hides background rows from the accessibility tree; the tests now cancel the dialog before re-checking the row. Cleanup logs an expected 404 for the Viewer already deleted through the UI.

### Deviations
- The last-admin case is a separate test so it can skip cleanly when the local database has more than one System Admin; the main scenario still covers all normal and protected flows.
- `npx playwright ...` remains unusable in this environment; `npm run test:e2e -- <spec>` is the working equivalent and loads the env files.

### Follow-ups
- None.
