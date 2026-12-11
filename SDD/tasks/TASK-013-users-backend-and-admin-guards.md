# TASK-013: System Admins can manage user accounts under the last-admin and creator guards

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-006](TASK-006-seed-admin-and-categories.md), [TASK-012](TASK-012-guards-csrf-and-forced-change.md)
- **Blocked by:** None
- **Sources:** [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md), [DB-003](../DATABASE.md#db-003), [DB-004](../DATABASE.md#db-004), [DB-007](../DATABASE.md#db-007), [DB-009](../DATABASE.md#db-009), [ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-036](../ARCHITECTURE.md#arch-036)
- **Touches:** `backend/src/modules/users/`, `backend/test/`
- **Thread:** None
- **Issue:** [#17](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/17)

## What
The backend exposes admin-only user list, create, edit, reset-password, and delete operations that cannot remove the last admin or a user who created assets.

**Out of scope:** the users screen ([TASK-017](TASK-017-users-frontend.md)), sign-in ([TASK-011](TASK-011-backend-authentication-and-password-change.md)), and self-registration (never, per [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md)).

## Why
[PRD-002](../prds/PRD-002-admin-only-account-provisioning.md) limits account creation to System Admins, [PRD-012](../prds/PRD-012-account-core-fields.md) fixes the account fields, [PRD-009](../prds/PRD-009-minimum-one-active-admin.md) protects the last admin, and [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) protects asset creators. [ARCH-036](../ARCHITECTURE.md#arch-036) names the domain `users`. Without this task the only account is the seeded admin.

## How
1. Create `backend/src/modules/users/users.controller.ts`, `users.service.ts`, and DTOs for create, update, reset-password, and list; keep the existing entity in `users/entities/`.
2. `GET /api/v1/users` returns id, name, email, role, and created/updated timestamps for admins only; never return `password_hash` or `must_change_password` unless the UI needs it (it does not).
3. `POST /api/v1/users` accepts name, email, role, and password; lowercase and trim the email, reject a duplicate with 409, hash with Argon2id, and set `must_change_password = false`.
4. `PATCH /api/v1/users/:id` updates name, email, or role; when the role changes away from `system_admin`, re-check the admin count inside a transaction with a pessimistic lock and reject if it is the last admin.
5. `PATCH /api/v1/users/:id/password` resets the password with Argon2id and does not set the forced-change flag; `DELETE /api/v1/users/:id` re-checks the last-admin rule and maps the `assets.created_by_user_id` FK violation to 409 `USER_CREATED_ASSETS`.
6. Add tests for create, edit, reset, delete, duplicate email, last-admin delete and demotion, creator-protected delete, and Viewer denial.

## Acceptance criteria
- **Given** a System Admin, **When** they create a user with a unique email, role, and initial password, **Then** the user is stored with an Argon2id hash and can sign in.
- **Given** an existing user, **When** the admin edits the name, email, or role, **Then** the change persists and no password data is returned.
- **Given** the last active System Admin, **When** the admin tries to delete or demote that account, **Then** the operation is rejected with a clear message and the admin remains.
- **Given** a user who created at least one asset, **When** the admin tries to delete them, **Then** the response is 409 `USER_CREATED_ASSETS`.
- **Given** a Viewer, **When** they call any users endpoint, **Then** it returns 403 and no data.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
