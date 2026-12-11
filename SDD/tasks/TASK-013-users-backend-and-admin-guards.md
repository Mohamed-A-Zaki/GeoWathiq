# TASK-013: System Admins can manage user accounts under the last-admin and creator guards

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/modules/users/users.controller.ts` | Created | Admin-only `GET/POST/PATCH/DELETE /api/v1/users` endpoints (How steps 2–5) |
| `backend/src/modules/users/dto/create-user.dto.ts` | Created | Name, normalized unique email, role, and initial password validation (How step 3) |
| `backend/src/modules/users/dto/update-user.dto.ts` | Created | Optional name, email, and role edit fields (How step 4) |
| `backend/src/modules/users/dto/reset-user-password.dto.ts` | Created | New-password validation for admin reset (How step 5) |
| `backend/src/modules/users/users.service.ts` | Modified | List/create/update/reset/delete, Argon2id hashing, admin-row pessimistic lock, duplicate-email and creator-FK mapping; kept the auth lookups (How steps 2–5) |
| `backend/src/modules/users/users.module.ts` | Modified | Registers `UsersController` alongside the exported service (How step 1) |
| `backend/test/users.e2e-spec.ts` | Created | Supertest coverage for create, edit, reset, delete, duplicate email, last-admin delete/demotion, creator protection, and Viewer denial (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a System Admin, when they create a user with a unique email, role, and initial password, then the user is stored with an Argon2id hash and can sign in | e2e `POST /api/v1/users > creates an Argon2id account that can sign in`: 201, normalized email, `mustChangePassword=false`, stored hash verifies with Argon2id, and login returns the new account | Pass |
| 2 | Given an existing user, when the admin edits the name, email, or role, then the change persists and no password data is returned | e2e `PATCH /api/v1/users/:id > updates name, email, and role without returning password data`: 200 response and database row match; no `passwordHash`/`mustChangePassword` fields | Pass |
| 3 | Given the last active System Admin, when the admin tries to delete or demote that account, then the operation is rejected with a clear message and the admin remains | e2e `DELETE ... > blocks deleting the last System Admin with 409 LAST_ADMIN` and `last-admin demotion > blocks demoting the last System Admin with 409 LAST_ADMIN`: 409 `LAST_ADMIN`; the row and role remain | Pass |
| 4 | Given a user who created at least one asset, when the admin tries to delete them, then the response is 409 `USER_CREATED_ASSETS` | e2e `DELETE ... > blocks deleting a user who created assets with 409 USER_CREATED_ASSETS`: an inserted asset referencing the user yields 409 `USER_CREATED_ASSETS` and the user remains | Pass |
| 5 | Given a Viewer, when they call any users endpoint, then it returns 403 and no data | e2e `role denial > returns 403 with no data for a Viewer on every users endpoint`: list, create, update, reset-password, and delete all return 403 `NOT_AUTHORIZED` with no `users` data; unauthenticated list returns 401 `UNAUTHORIZED` | Pass |

Extra check: e2e `GET /api/v1/users > lists accounts with timestamps and no credential fields` confirms the list shape, ISO timestamps, and the absence of password/forced-change fields; `PATCH .../password` confirms a reset stores an Argon2id hash, leaves `must_change_password` unchanged, invalidates the old password, and accepts the new one.

Commands run:
- `yarn typecheck` → exit 0
- `yarn lint` → exit 0, no findings
- `yarn build` → `Done`
- `yarn test --runInBand` → 2 suites, 11 tests passed
- `yarn test:e2e --runInBand` → 4 suites, 36 tests passed (local PostGIS DB; created users/assets/categories removed and temporarily demoted admins restored in `afterAll`)

### Deviations
- **API contract choices (user chose):** last-admin rejection is 409 `LAST_ADMIN`; duplicate email is 409 `DUPLICATE_EMAIL`; list returns `{ users: [...] }` and single-item responses return `{ user: {...} }` (matching the auth `{ user }` shape).
- **Creator FK SQLSTATE:** PostgreSQL reports `ON DELETE RESTRICT` as SQLSTATE `23001`, not `23503`; the mapping accepts both codes for constraint `fk_assets_created_by`.
- **Concurrency lock:** update and delete lock every `system_admin` row in `id` order before counting, so concurrent demotions/deletions cannot leave zero admins; there is no soft-delete/active column, so every stored account is active.
- **List order:** `GET /users` sorts by name ascending for a stable table order; the task did not specify an order.
- **Route wiring:** `UsersController` becomes live through the `UsersModule` already imported by `AuthModule`; `AppModule` was not edited to stay inside the task's `Touches`.
- **Reset flag:** admin reset stores a new hash and leaves `must_change_password` untouched (only the seeded initial admin is forced to change, [DB-004](../DATABASE.md#db-004)).
- **Password policy:** the DTOs enforce a non-empty string only; no strength/complexity policy is defined in the Approved TDRs.

### Follow-ups
- [TASK-017](TASK-017-users-frontend.md) should consume the settled `{ users }` / `{ user }` shapes and map `DUPLICATE_EMAIL`, `LAST_ADMIN`, and `USER_CREATED_ASSETS`.
- Consider a dedicated password-strength policy decision if the product requires more than non-empty passwords.
