# TASK-039: Admin password reset cannot resurrect or overwrite an account

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-011](../prds/PRD-011-admin-created-initial-password.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [DB-007](../DATABASE.md#db-007)
- **Touches:** `backend/src/modules/users/users.service.ts`, `backend/src/modules/users/users.service.spec.ts`
- **Thread:** None
- **Issue:** [#43](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/43)

## What
The admin password-reset path writes only the new Argon2id hash, so a concurrent delete cannot recreate the account and a concurrent edit cannot be overwritten.

**Out of scope:** Changing the reset endpoint's request/response shape or its `must_change_password` behavior, both fixed by [TASK-013](TASK-013-users-backend-and-admin-guards.md); a password-strength policy, recorded as a [TASK-013](TASK-013-users-backend-and-admin-guards.md) follow-up.

## Why
[TASK-013](TASK-013-users-backend-and-admin-guards.md) review finding #1. [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) requires an eligible account to be permanently removed and unable to sign in, [PRD-011](../prds/PRD-011-admin-created-initial-password.md) requires a reset to replace the password, and [DB-007](../DATABASE.md#db-007) keeps account deletion hard. The current `findById` + `save` in `UsersService.resetPassword` reads a stale entity; TypeORM `save` upserts a missing row and writes stale fields, so a concurrent delete can insert the account back with the new password and a concurrent role/email edit can be reverted.

## How
1. In `backend/src/modules/users/users.service.ts`, replace the `findById` + `save` in `resetPassword` with `this.users.update({ id }, { passwordHash: await hashPassword(dto.password) })`.
2. If the update affects 0 rows, throw the existing `userNotFound()` helper instead of inserting.
3. Reload the account with `findById` for `toUserResponse`; if it is gone, throw `userNotFound()`.
4. Write no other column: leave `name`, `email`, `role`, and `must_change_password` unchanged, per the [TASK-013](TASK-013-users-backend-and-admin-guards.md) reset decision.
5. Add `backend/src/modules/users/users.service.spec.ts` (colocated Jest unit test, [ARCH-033](../ARCHITECTURE.md#arch-033)) with a mocked repository and data source:
   - assert the write is `update({ id }, { passwordHash })` and contains no other account field;
   - assert `save` is not called;
   - assert `affected === 0` returns 404 `USER_NOT_FOUND` without creating a row;
   - assert a successful reset returns the reloaded user without credential fields.
6. Run `yarn test`, `yarn test:e2e --runInBand`, `yarn typecheck`, `yarn lint`, and `yarn build`.

## Acceptance criteria
- **Given** an existing account, **When** an admin resets its password, **Then** the database stores an Argon2id hash and the service issues a targeted update containing only `passwordHash`.
- **Given** the account is deleted between the read and the write, **When** the reset runs, **Then** it returns 404 `USER_NOT_FOUND` and does not recreate the account.
- **Given** a concurrent edit changes the account's name, email, or role, **When** the reset completes, **Then** those fields keep the concurrent values because the reset writes only `passwordHash`.
- **Given** the [TASK-013](TASK-013-users-backend-and-admin-guards.md) reset e2e test, **When** the suite runs, **Then** the old password fails, the new password works, and `must_change_password` is unchanged.
- **Given** the full backend suite, **When** it runs, **Then** all existing tests still pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs and the [TASK-013](TASK-013-users-backend-and-admin-guards.md) review finding listed in Sources. The user confirmed the targeted-update approach in the task list, so no further options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/users/users.service.ts | Modified | `resetPassword` now writes only `passwordHash` via a targeted `update`, throws 404 on 0 affected rows, and reloads the account (How steps 1-4) |
| backend/src/modules/users/users.service.spec.ts | Created | Colocated Jest unit tests for the targeted update, 0-row 404, reload-race 404, and credential-free response (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Existing account reset stores an Argon2id hash and issues a targeted update containing only `passwordHash` | `users.service.spec.ts > writes only the password hash and never saves the entity` | Pass |
| 2 | Deleted account between read and write returns 404 `USER_NOT_FOUND` and is not recreated | `users.service.spec.ts > returns USER_NOT_FOUND when the update affects no row` | Pass |
| 3 | Concurrent name/email/role edit keeps its values because only `passwordHash` is written | `users.service.spec.ts > writes only the password hash and never saves the entity` (asserts `Object.keys(patch)` is `['passwordHash']`, `save`/`create` not called) | Pass |
| 4 | [TASK-013](TASK-013-users-backend-and-admin-guards.md) reset e2e still passes: old password fails, new works, `must_change_password` unchanged | `users.e2e-spec.ts > PATCH /api/v1/users/:id/password` suite | Pass |
| 5 | Full backend suite still passes | `yarn test`: 3 suites / 15 tests; `yarn test:e2e --runInBand`: 4 suites / 36 tests | Pass |

Commands run: `yarn test` (3 suites, 15 tests passed), `yarn test:e2e --runInBand` (4 suites, 36 tests passed), `yarn typecheck` (passed), `yarn lint` (passed), `yarn build` (passed).

### Deviations
None.

### Follow-ups
None.
