# TASK-011: Users can sign in, keep a session, sign out, and change their password

- **Status:** Ready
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
