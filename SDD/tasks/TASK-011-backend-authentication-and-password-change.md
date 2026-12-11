# TASK-011: Users can sign in, keep a session, sign out, and change their password

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-005](TASK-005-initial-schema-and-entities.md), [TASK-006](TASK-006-seed-admin-and-categories.md)
- **Blocked by:** None
- **Sources:** [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md), [PRD-010](../prds/PRD-010-session-persistence-until-logout.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md), [PRD-035](../prds/PRD-035-forced-initial-password-change.md), [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [DB-004](../DATABASE.md#db-004), [ARCH-029](../ARCHITECTURE.md#arch-029)
- **Touches:** `backend/src/modules/auth/`, `backend/src/app.module.ts`, `backend/.env.example`, `backend/test/`
- **Thread:** None
- **Issue:** [#15](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/15)

## What
The backend authenticates an email and password, carries a persistent session in an HTTP-only cookie, clears it on sign-out, and lets the signed-in user change their password.

**Out of scope:** role guards, CSRF origin checks, and forced-change enforcement ([TASK-012](TASK-012-guards-csrf-and-forced-change.md)); the login and change-password screens ([TASK-014](TASK-014-login-session-and-route-guard.md), [TASK-016](TASK-016-forced-password-change-screen.md)); user administration ([TASK-013](TASK-013-users-backend-and-admin-guards.md)).

## Why
[PRD-006](../prds/PRD-006-login-identifier-and-authentication.md) defines email/password sign-in with a generic error, [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) keeps the session until sign-out, and [PRD-035](../prds/PRD-035-forced-initial-password-change.md) requires a change-password operation. [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), and [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md) fix the cookie, JWT, user-existence check, and Argon2id approach. Without this task there is no way to enter the system.

## How
1. Install `@nestjs/jwt`, `argon2`, and `cookie-parser`; add `JWT_SECRET` and `COOKIE_SECURE` to validated config.
2. Create `backend/src/modules/auth/`: DTOs (`LoginDto`, `ChangePasswordDto`), `auth.service.ts`, `auth.controller.ts`, `jwt-auth.guard.ts`, and `auth.module.ts`.
3. `POST /api/v1/auth/login` validates the lowercased email, verifies the Argon2id hash in constant time, and returns a generic 401 (`INVALID_CREDENTIALS`) for any failure; on success it signs a JWT with `sub` and `role` and no expiry, sets the `gw_session` cookie (`HttpOnly`, `SameSite=Lax`, `Secure` when configured, `Path=/`, 400-day `maxAge`), and returns `{ user: { id, name, email, role, mustChangePassword } }` without the hash.
4. `GET /api/v1/auth/me` reads the cookie, verifies the JWT, loads the user by `sub`, rejects a missing/deleted user, and returns the same user shape; attach the loaded user to the request.
5. `POST /api/v1/auth/logout` clears `gw_session` with the matching attributes and returns 204.
6. `PATCH /api/v1/auth/password` requires the authenticated user and accepts `newPassword` and `confirmPassword`; reject empty, mismatched, or same-as-current values with named codes, otherwise store a new Argon2id hash, set `must_change_password = false`, and return the updated user.
7. Add API tests for sign-in success/failure, cookie attributes, `/me`, sign-out, and the four password-change outcomes.

## Acceptance criteria
- **Given** a valid email and password, **When** login succeeds, **Then** the response sets an HTTP-only `gw_session` cookie, returns the user without any password data, and `document.cookie` cannot read the token.
- **Given** a wrong email or password, **When** login is attempted, **Then** the response is 401 with the same generic `INVALID_CREDENTIALS` message and no user data.
- **Given** a signed-in session, **When** the browser is closed and reopened and `/auth/me` is called, **Then** the user is still authenticated.
- **Given** a deleted user's JWT, **When** `/auth/me` is called, **Then** the request is treated as unauthenticated.
- **Given** a valid session, **When** `PATCH /auth/password` receives an empty, same-as-current, or mismatched confirmation, **Then** it returns 400 with the specific rule; a valid new password is stored as an Argon2id hash and `must_change_password` becomes false.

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
| `backend/src/modules/auth/auth.constants.ts` | Created | Cookie name and 400-day lifetime (How step 3) |
| `backend/src/modules/auth/auth.types.ts` | Created | Session/public user shapes and JWT claims without importing the `users` entity ([ARCH-006](../ARCHITECTURE.md#arch-006)) |
| `backend/src/modules/auth/dto/login.dto.ts` | Created | Lowercased email + password login DTO (How step 2) |
| `backend/src/modules/auth/dto/change-password.dto.ts` | Created | New/confirm password DTO validated in the service for named codes (How step 2) |
| `backend/src/modules/auth/auth.service.ts` | Created | Argon2id verification, generic 401, JWT signing, password change rules (How steps 3, 6) |
| `backend/src/modules/auth/jwt-auth.guard.ts` | Created | Cookie/JWT validation plus per-request user reload (How step 4) |
| `backend/src/modules/auth/auth.controller.ts` | Created | `POST login`, `GET me`, `POST logout`, `PATCH password` and cookie attributes (How steps 3–5) |
| `backend/src/modules/auth/auth.module.ts` | Created | Auth wiring, `JwtModule` with the configured secret (How step 2) |
| `backend/src/modules/users/users.service.ts` | Created | Minimal exported account lookup/password-update service consumed by auth (deviation; [ARCH-006](../ARCHITECTURE.md#arch-006)) |
| `backend/src/modules/users/users.module.ts` | Created | Exports `UsersService` and registers the `User` repository (deviation; [ARCH-006](../ARCHITECTURE.md#arch-006)) |
| `backend/src/app.module.ts` | Modified | Registers `AuthModule` (How step 2) |
| `backend/src/config/configuration.ts` | Modified | Typed `cookieSecure` flag from `COOKIE_SECURE` (How step 1) |
| `backend/.env.example` | Modified | Documents `COOKIE_SECURE=false` (How step 1) |
| `backend/eslint.config.mjs` | Modified | Allows a Nest module to import another module's module file for its exported service (deviation; tooling) |
| `backend/package.json` | Modified | Added `@nestjs/jwt` (How step 1) |
| `backend/yarn.lock` | Modified | Lockfile for `@nestjs/jwt` |
| `backend/test/auth.e2e-spec.ts` | Created | Supertest coverage for login, `/me`, logout, and password change (How step 7) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a valid email and password, when login succeeds, then the response sets an HTTP-only `gw_session` cookie, returns the user without any password data, and `document.cookie` cannot read the token | e2e `Authentication (e2e) > POST /api/v1/auth/login > sets an HTTP-only session cookie and returns the user without credentials`: asserts `HttpOnly`, `SameSite=Lax`, `Path=/`, ~400-day `Max-Age`, the user shape, no `password`/`passwordHash`, and that the password and token are absent from the body | Pass |
| 2 | Given a wrong email or password, when login is attempted, then the response is 401 with the same generic `INVALID_CREDENTIALS` message and no user data | e2e `... > rejects a wrong password with the generic error and no user data` and `... > rejects an unknown email with the same generic error` | Pass |
| 3 | Given a signed-in session, when the browser is closed and reopened and `/auth/me` is called, then the user is still authenticated | e2e `GET /api/v1/auth/me > restores the signed-in user from the session cookie` (replays the persisted cookie) | Pass |
| 4 | Given a deleted user's JWT, when `/auth/me` is called, then the request is treated as unauthenticated | e2e `GET /api/v1/auth/me > treats a deleted user's JWT as unauthenticated` → 401 `UNAUTHORIZED` | Pass |
| 5 | Given a valid session, when `PATCH /auth/password` receives an empty, same-as-current, or mismatched confirmation, then it returns 400 with the specific rule; a valid new password is stored as an Argon2id hash and `must_change_password` becomes false | e2e `PATCH /api/v1/auth/password`: `PASSWORD_REQUIRED`, `PASSWORD_MISMATCH`, `PASSWORD_UNCHANGED`; `stores a valid new password...` checks the stored hash verifies the new password (not the old), the flag is false, the session still works, and the new password signs in while the old one fails | Pass |

Extra check: e2e `POST /api/v1/auth/logout > clears the session cookie and returns 204` confirms the cookie is cleared with a past expiry (How step 5).

Commands run:
- `yarn add @nestjs/jwt@^12.0.5` → added `@nestjs/jwt@12.0.5`
- `yarn typecheck` → exit 0
- `yarn lint` → exit 0, no findings
- `yarn build` → `Done`
- `yarn test --runInBand` → 2 suites, 11 tests passed
- `yarn test:e2e --runInBand` → 2 suites, 15 tests passed (local PostGIS DB; created test users removed in `afterAll`)

### Deviations
- **User access from auth (user choice):** the `users` module had no service and [ARCH-006](../ARCHITECTURE.md#arch-006)/ESLint forbid importing another module's entity or data access, so a minimal `UsersService`/`UsersModule` (`findByEmail`, `findById`, `updatePassword`) was added for auth to consume. The user chose this option; it adds `backend/src/modules/users/` to the diff and is a foundation [TASK-013](TASK-013-users-backend-and-admin-guards.md) extends.
- **ESLint boundary policy:** added a policy allowing a Nest module file to import another module's module file. Without it, a module cannot consume another module's exported service via NestJS module wiring, which contradicts [ARCH-006](../ARCHITECTURE.md#arch-006). This is a tooling correction, not a spec change.
- **Response wrapper:** login returns `{ user }` as the How states; `/me` and `PATCH /password` use the same `{ user }` wrapper for a consistent auth contract.
- **Named password codes:** the task required named codes but did not name them; used `PASSWORD_REQUIRED`, `PASSWORD_MISMATCH`, and `PASSWORD_UNCHANGED`.
- **`COOKIE_SECURE` optional:** parsed as a boolean with `false` default (rather than a required env var) so local HTTP development and the existing `.env` keep working; documented in `.env.example`.
- **Users lookup in the guard:** `JwtAuthGuard` lives in `modules/auth/` as the How states; [TASK-012](TASK-012-guards-csrf-and-forced-change.md) moves the global guard behavior into `common/guards/`.

### Follow-ups
- Add `COOKIE_SECURE` to the backend README configuration table (README is outside this task's Touches).
- [TASK-013](TASK-013-users-backend-and-admin-guards.md) should extend `UsersService` with the admin CRUD/reset operations rather than adding a second user repository.
- Optional hardening: verify a dummy Argon2id hash when the email is unknown to equalize timing; the generic `INVALID_CREDENTIALS` response already prevents field disclosure.
- Consider recording the ESLint module-wiring policy in [TASK-007](TASK-007-quality-tooling-and-boundaries.md)'s follow-ups or [ARCHITECTURE.md](../ARCHITECTURE.md).
