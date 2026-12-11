# TASK-006: Setup seeds the initial admin and three example categories

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-005](TASK-005-initial-schema-and-entities.md)
- **Blocked by:** None
- **Sources:** [DB-004](../DATABASE.md#db-004), [DB-012](../DATABASE.md#db-012), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-035](../prds/PRD-035-forced-initial-password-change.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [ARCH-015](../ARCHITECTURE.md#arch-015)
- **Touches:** `backend/src/database/seeds/`, `backend/package.json`, `backend/.env.example`
- **Thread:** None
- **Issue:** [#10](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/10)

## What
A repeatable seed command creates the deployment's first System Admin with a forced password change and the three example categories.

**Out of scope:** the password-change screen ([TASK-016](TASK-016-forced-password-change-screen.md)), admin-created accounts ([TASK-013](TASK-013-users-backend-and-admin-guards.md), [TASK-017](TASK-017-users-frontend.md)), and production deployment credentials (deferred).

## Why
[DB-004](../DATABASE.md#db-004) requires one initial admin at setup with `must_change_password = true`, now specified by [PRD-035](../prds/PRD-035-forced-initial-password-change.md), and [DB-012](../DATABASE.md#db-012) seeds the three example categories. Without this task no one can sign in or categorize the first asset.

## How
1. Create `backend/src/database/seeds/seed.ts` and a `seed` script in `backend/package.json`.
2. Read `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` from validated configuration; if any is missing, stop with a message naming it and do not create a default password.
3. In a transaction, insert the admin only when no `system_admin` exists: lowercase the email, hash the password with Argon2id ([TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)), set `must_change_password = true`, and never log the plain password.
4. Insert `Light poles`, `Trees`, and `Guide signs` only when a category with that exact name does not exist; make the command safe to run repeatedly.
5. Run the seed twice and verify the row counts stay at one admin and three categories; confirm the stored password is a hash.

## Acceptance criteria
- **Given** an empty seed database and all seed variables, **When** `yarn seed` runs, **Then** one System Admin with `must_change_password = true` and three categories exist.
- **Given** the seed has already run, **When** it runs again, **Then** no duplicate admin or categories are created.
- **Given** a missing seed password variable, **When** the seed runs, **Then** it exits with a message naming the variable and creates nothing.
- **Given** the seeded admin row, **When** it is inspected, **Then** `password_hash` is an Argon2id hash and the plain password is absent from logs and the database.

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
| `backend/src/database/seeds/seed.ts` | Created | Repeatable seed for the initial System Admin and three example categories (How steps 1-4, [ARCH-015](../ARCHITECTURE.md#arch-015)) |
| `backend/src/database/seeds/seed.spec.ts` | Created | Unit checks for seed config reading/validation (missing and blank variables, normalization) |
| `backend/package.json` | Modified | Added the `seed` script and the `argon2` dependency ([TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)) |
| `backend/yarn.lock` | Modified | Lockfile for `argon2@0.45.2` |

`backend/.env.example` already contained `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` (added by [TASK-004](TASK-004-local-postgres-postgis-and-typeorm.md)), so it needed no change.

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an empty seed database and all seed variables, When `yarn seed` runs, Then one System Admin with `must_change_password = true` and three categories exist | `psql` before: users 0, admins 0, categories 0. `yarn seed` printed `Seed complete: System Admin created; 3 example category(ies) created.` `psql` after: one `system_admin` row (`admin@example.com`, `must_change_password = t`) and the three categories `Light poles`, `Trees`, `Guide signs` | Pass |
| 2 | Given the seed has already run, When it runs again, Then no duplicate admin or categories are created | Second `yarn seed` printed `Seed complete: System Admin already exists; 0 example category(ies) created.` `psql` counts stayed users 1, admins 1, categories 3 | Pass |
| 3 | Given a missing seed password variable, When the seed runs, Then it exits with a message naming the variable and creates nothing | Unit tests cover missing/blank variables. Real run of the same script with a temporary env file lacking `SEED_ADMIN_PASSWORD` exited `1` with `Missing required seed environment variable(s): SEED_ADMIN_PASSWORD.` and the counts stayed users 1, categories 3 | Pass |
| 4 | Given the seeded admin row, When it is inspected, Then `password_hash` is an Argon2id hash and the plain password is absent from logs and the database | `psql`: hash prefix `$argon2id$`, length 97, `HASH_EQUALS_PLAINTEXT=false`; `argon2.verify(storedHash, SEED_ADMIN_PASSWORD)` returned `true`. The captured seed log did not contain the plain password (`PLAINTEXT_PASSWORD_IN_LOG=False`) | Pass |

Commands run:
- `yarn typecheck` -> exit 0
- `yarn lint` -> exit 0, no findings
- `yarn build` -> `Done`
- `yarn test --runInBand` -> 2 suites, 11 tests passed
- `yarn test:e2e --runInBand` -> 1 suite, 5 tests passed
- `yarn seed` (twice) -> created once, idempotent on the second run
- `psql` count/row/hash queries on the local database -> results above

### Deviations
- Installed `argon2@0.45.2` and added it to `backend/package.json`; the task required Argon2id hashing and [TASK-011](TASK-011-backend-authentication-and-password-change.md) names the `argon2` package ([TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)).
- The missing-variable check ran the seed script with a temporary env file without `SEED_ADMIN_PASSWORD` instead of `yarn seed`, because `yarn seed` always loads the real `.env`; the script and env-loading mechanism are identical.

### Follow-ups
- Centralize password hashing and Argon2 options for reuse by authentication in [TASK-011](TASK-011-backend-authentication-and-password-change.md); [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md) lists hash parameters in backend config as a follow-up.
