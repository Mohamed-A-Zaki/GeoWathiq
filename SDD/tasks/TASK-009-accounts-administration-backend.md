# TASK-009: Implement System Admin account management APIs with self and last-active-admin protection

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-003](../prds/PRD-003-account-management.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-018](../ARCHITECTURE.md#arch-018), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-036](../ARCHITECTURE.md#arch-036), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-041](../ARCHITECTURE.md#arch-041), [DB-003](../DATABASE.md#db-003), [DB-004](../DATABASE.md#db-004), [DB-009](../DATABASE.md#db-009), [DB-016](../DATABASE.md#db-016)
- **Touches:** backend/src/modules/users, backend/test/users
- **Thread:** None

## What

Deliver System Admin account APIs to list, create, edit, enable or disable, and reset passwords for accounts without deleting them or editing passwords through profile updates.

**Out of scope:** Sign-in and session issuance ([TASK-002](TASK-002-auth-and-session-backend.md)), account administration UI ([TASK-020](TASK-020-accounts-administration-frontend.md)), and seed accounts ([TASK-010](TASK-010-bootstrap-and-demo-seeds.md)).

## Why

[PRD-003](../prds/PRD-003-account-management.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), and [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) define account lifecycle: no deletion, full name and username fields, role and status, separate password reset, and protection of self and the last active System Admin. [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) fixes list pagination and sorting, while [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md) restricts provisioning to System Admins.

## How

1. Create `UsersModule`, `UsersController`, and `UsersService` in `backend/src/modules/users/` protected by the auth guard and System Admin role guard, exposing `GET /api/v1/users`, `POST /api/v1/users`, `GET /api/v1/users/:id`, `PATCH /api/v1/users/:id`, and `POST /api/v1/users/:id/reset-password`.
2. Define DTOs with [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) validators: create requires name, username, role, and initial password with status default `active`; update accepts name, username, role, and status only and rejects password or unknown fields; reset accepts `newPassword`; responses omit password and hash.
3. Implement list pagination with fixed pageSize 10, `page`, `sort=name|created_at`, `order=asc|desc` defaulting to `created_at desc`, clamping pages beyond the last page, and returning `{ items, meta }`; translate database unique violations to 409 `USERNAME_TAKEN` across all accounts including disabled ones.
4. Hash initial and reset passwords with Argon2id through the auth module; reset updates only the password hash and returns 204; PATCH never changes the password; there is no DELETE route and account rows are never removed.
5. Enforce self-protection (no self-disable or own role change, 409 `SELF_ACTION_NOT_ALLOWED`) and last-admin protection inside a transaction with row lock or serializable check so any update leaving zero active System Admins returns 409 `LAST_ACTIVE_ADMIN` ([PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [ARCH-041](../ARCHITECTURE.md#arch-041)).
6. Add Jest/Supertest tests for create/edit/list/reset, pagination and sorting including out-of-range clamp, duplicate username cases, edit leaving password unchanged, reset changing only the password, no password hash in responses, self actions blocked, last-active-admin race protection, Viewer 403, unauthenticated 401, and unknown id 404.

## Acceptance criteria

- **Given** a System Admin, **When** creating an account with valid fields, **Then** the response is 201 with `id`, `name`, `username`, `role`, `status` defaulting to `active`, and no password or hash.
- **Given** an existing username differing only by letter case or belonging to a disabled account, **When** another account uses it, **Then** the API returns 409 `USERNAME_TAKEN`.
- **Given** a 25-account list, **When** requesting page 99 with `sort=created_at&order=desc`, **Then** the last page is returned with at most 10 items and `meta.page` adjusted.
- **Given** an account edit request, **When** `PATCH` changes name or role, **Then** the stored password hash is unchanged; **When** `PATCH` includes a password field, **Then** the request is rejected.
- **Given** a reset-password request, **When** it succeeds, **Then** the response is 204, the new password verifies, all other account fields are unchanged, and the password appears nowhere in the response or logs.
- **Given** a System Admin tries to disable or change the role of their own account, **When** saving, **Then** the API returns 409 `SELF_ACTION_NOT_ALLOWED`.
- **Given** exactly one active System Admin, **When** any update would leave zero active System Admins, **Then** the API returns 409 `LAST_ACTIVE_ADMIN` and the transaction changes nothing.
- **Given** a Viewer or unauthenticated caller, **When** calling any `/api/v1/users` endpoint, **Then** the response is 403 or 401 respectively; all tests, type-check, and lint pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-009 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-009 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
