# TASK-009: Implement System Admin account management APIs with self and last-active-admin protection

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-003](../prds/PRD-003-account-management.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-018](../ARCHITECTURE.md#arch-018), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-036](../ARCHITECTURE.md#arch-036), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-041](../ARCHITECTURE.md#arch-041), [DB-003](../DATABASE.md#db-003), [DB-004](../DATABASE.md#db-004), [DB-009](../DATABASE.md#db-009), [DB-016](../DATABASE.md#db-016)
- **Touches:** backend/src/modules/users, backend/test/users
- **Thread:** None
- **Issue:** [#115](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/115)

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

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-009 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-17
- **Finished:** 2026-12-17
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/users/users.module.ts | Modified | Registers `UsersController` alongside the existing `UsersService` boundary (How step 1) |
| backend/src/modules/users/users.controller.ts | Created | System Admin routes for list, create, get, edit, and reset, protected by `@Roles('system_admin')`, with UUID validation, 204 reset, and OpenAPI metadata (How steps 1 and 4) |
| backend/src/modules/users/users.service.ts | Modified | Account list, create, get, edit, and password-reset logic; Argon2id hashing through `PasswordHasher`; case-insensitive username conflict mapping; serializable admin-safety protection; security event logging; keeps the existing `AccountRecord` methods used by auth (How steps 1-5) |
| backend/src/modules/users/dto/create-user.dto.ts | Created | Create validation DTO using [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) decorators (How step 2) |
| backend/src/modules/users/dto/update-user.dto.ts | Created | Edit DTO limited to name, username, role, and status; password and unknown fields rejected by the global whitelist pipe (How step 2) |
| backend/src/modules/users/dto/reset-password.dto.ts | Created | Separate reset payload with `newPassword` (How steps 2 and 4) |
| backend/src/modules/users/dto/list-users-query.dto.ts | Created | Shared list query validation for `page`, `sort`, `order`, and `lang` (How step 3) |
| backend/src/modules/users/dto/account-response.dto.ts | Created | OpenAPI response definitions for credential-free accounts and list metadata (How steps 2 and 3) |
| backend/src/modules/auth/auth.module.ts | Modified | Marks `AuthModule` `@Global()` so the exported `PasswordHasher` can be injected into `UsersService` without a circular module import (approved deviation) |
| backend/package.json | Modified | Adds the `test:users` script for the new Jest/Supertest suite (adjacent deviation) |
| backend/test/users/jest-e2e.json | Created | Jest configuration for the users API suite (How step 6) |
| backend/test/users/env.setup.ts | Created | Test environment mapping `TEST_DATABASE_URL` to the app database for the suite |
| backend/test/users/helpers/users-test-database.ts | Created | Resets the disposable test database to a freshly migrated schema |
| backend/test/users/users.e2e-spec.ts | Created | 26 Jest/Supertest tests against real PostgreSQL covering create, list, pagination/sorting/clamp, get, edit, reset, duplicate usernames, validation, authorization, self-protection, last-active-admin protection including concurrent updates, and log redaction (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a System Admin, When creating an account with valid fields, Then the response is 201 with `id`, `name`, `username`, `role`, `status` defaulting to `active`, and no password or hash. | `users.e2e-spec.ts > POST /api/v1/users > creates an active account with trimmed text, an Argon2id hash, and no credentials or secrets in the response or logs` | Pass |
| 2 | Given an existing username differing only by letter case or belonging to a disabled account, When another account uses it, Then the API returns 409 `USERNAME_TAKEN`. | `users.e2e-spec.ts > POST /api/v1/users > rejects duplicate usernames case-insensitively for active and inactive accounts with 409 USERNAME_TAKEN` and `PATCH /api/v1/users/:id > rejects a username edit that collides case-insensitively, including with a disabled account, without partial changes` | Pass |
| 3 | Given a 25-account list, When requesting page 99 with `sort=created_at&order=desc`, Then the last page is returned with at most 10 items and `meta.page` adjusted. | `users.e2e-spec.ts > GET /api/v1/users > clamps page 99 with sort=created_at&order=desc to the last page and adjusts meta.page`; related sorting, empty-list, and invalid-query tests in the same suite | Pass |
| 4 | Given an account edit request, When `PATCH` changes name or role, Then the stored password hash is unchanged; When `PATCH` includes a password field, Then the request is rejected. | `users.e2e-spec.ts > PATCH /api/v1/users/:id > keeps the password hash and creation time unchanged on name-only and role-only edits`, `... edits name, username, role, and status without changing the password hash or creation time`, and `... rejects password and unknown fields with UNKNOWN_FIELD and keeps the stored hash unchanged` | Pass |
| 5 | Given a reset-password request, When it succeeds, Then the response is 204, the new password verifies, all other account fields are unchanged, and the password appears nowhere in the response or logs. | `users.e2e-spec.ts > POST /api/v1/users/:id/reset-password > resets with 204, changes only the password hash and updatedAt, verifies the new password, and never leaks it` and `... validates the reset payload, rejects unknown fields, and leaves the hash unchanged` | Pass |
| 6 | Given a System Admin tries to disable or change the role of their own account, When saving, Then the API returns 409 `SELF_ACTION_NOT_ALLOWED`. | `users.e2e-spec.ts > PATCH /api/v1/users/:id > blocks self-disable and self-role-change when another active admin remains, while allowing harmless self-edits` | Pass |
| 7 | Given exactly one active System Admin, When any update would leave zero active System Admins, Then the API returns 409 `LAST_ACTIVE_ADMIN` and the transaction changes nothing. | `users.e2e-spec.ts > PATCH /api/v1/users/:id > returns 409 LAST_ACTIVE_ADMIN for the only active admin before self-protection and changes nothing` and `... serializes concurrent updates so two admins cannot disable each other and leave zero active admins` | Pass |
| 8 | Given a Viewer or unauthenticated caller, When calling any `/api/v1/users` endpoint, Then the response is 403 or 401 respectively; all tests, type-check, and lint pass. | `users.e2e-spec.ts > authorization and route surface > returns 401 UNAUTHORIZED for unauthenticated calls to every users endpoint`, `... returns 403 NOT_AUTHORIZED when a Viewer calls any users endpoint`, plus build/typecheck/lint/format and test runs below | Pass |

Commands run: `yarn build` : passed (nest build); `yarn typecheck` : passed (tsc --noEmit); `yarn lint` : passed (0 errors); `yarn format:check` : passed (all matched files use Prettier style); `yarn test` : passed (8 suites, 128 tests); `yarn test:auth` : passed (1 suite, 18 tests); `yarn test:common` : passed (3 suites, 31 tests); `yarn test:users` with `TEST_DATABASE_URL` pointing at local PostgreSQL/PostGIS database `geowathiq_test` : passed (1 suite, 26 tests); `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` then `check` : 0 errors, 0 warnings. [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) quality matrix row: Cross-cutting change (auth, security, validation, shared contracts) - changed scope: backend account endpoints, role authorization, validation DTOs, and admin-safety transactions; checks run: build, strict typecheck, lint/format, backend unit suite, auth API suite, common validation/logging suite, and users API + real-PostgreSQL integration suite, all pass.

### Deviations
- `backend/src/modules/auth/auth.module.ts`: added `@Global()` to `AuthModule` so `UsersService` can inject the exported `PasswordHasher`; importing `AuthModule` from `UsersModule` would create a circular module import because `AuthModule` already imports `UsersModule`. User chose "Make AuthModule global" on 2026-12-17.
- `backend/package.json`: added the `test:users` script outside `Touches`, mirroring `test:auth`/`test:common`, so the required Jest/Supertest suite runs through the standard script (How step 6).
- When a self-action would also leave zero active System Admins, `LAST_ACTIVE_ADMIN` takes precedence over `SELF_ACTION_NOT_ALLOWED` (user choice, 2026-12-17).
- Last-active-admin protection uses a PostgreSQL `SERIALIZABLE` transaction with up to five retries on SQLSTATE `40001` instead of an explicit row lock; How step 5 allows "row lock or serializable check".
- Detail codes not fixed by the specs were chosen inside the task: an empty `PATCH` body returns 400 `VALIDATION_FAILED` with detail `{ field: 'body', code: 'AT_LEAST_ONE_FIELD_REQUIRED' }`, and a non-UUID `:id` returns 400 `VALIDATION_FAILED` with `{ field: 'id', code: 'ID_INVALID' }`. Security events are named `account_created`, `account_updated`, and `account_password_reset` with actor, target, action, request, and client fields per the logging contract in [PROJECT-TECHNICAL-SPEC.md](../engineering-plan/PROJECT-TECHNICAL-SPEC.md#5-technical-and-security-logging).

### Follow-ups
- `backend/test/users/helpers/users-test-database.ts` drops a fixed list of tables, sequences, and enum types that mirrors the seed test helper; when future migrations add schema objects, both helpers must be updated or consolidated.
- If the frontend needs to localize `AT_LEAST_ONE_FIELD_REQUIRED` or `ID_INVALID`, consider adding those detail codes to the shared validation contract owned by [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md).
