# TASK-012: Authorization, CSRF origin checks, and the forced password change are enforced

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-011](TASK-011-backend-authentication-and-password-change.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-035](../prds/PRD-035-forced-initial-password-change.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-037](../ARCHITECTURE.md#arch-037)
- **Touches:** `backend/src/common/guards/`, `backend/src/modules/auth/`, `backend/src/main.ts`, `backend/test/`
- **Thread:** None
- **Issue:** [#16](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/16)

## What
Every non-public endpoint requires a valid session, admin-only endpoints reject Viewers, mutating requests reject foreign origins, and a must-change user is confined to the password change.

**Out of scope:** the role-specific domain rules (feature tasks) and the client-side route guard ([TASK-014](TASK-014-login-session-and-route-guard.md)).

## Why
[PRD-001](../prds/PRD-001-user-roles-and-permissions.md) and [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) define the two roles and blocked-action behavior; [PRD-035](../prds/PRD-035-forced-initial-password-change.md) requires the server to block everything except the change until it succeeds. [ARCH-029](../ARCHITECTURE.md#arch-029) places authorization in guards, and [ARCH-037](../ARCHITECTURE.md#arch-037) chose the cookie plus Origin/Referer defense. Without this task a hidden button is the only protection.

## How
1. Add a public-route decorator and apply a global JWT guard that validates the `gw_session` cookie, verifies the JWT, reloads the user, and attaches it; mark `/api/v1/health` and `/api/v1/auth/login` public.
2. Add `RolesGuard` with a `@Roles('system_admin')` decorator; a Viewer hitting an admin route receives 403 with `NOT_AUTHORIZED` and remains signed in.
3. Add `MustChangePasswordGuard` after the JWT guard: when `user.must_change_password` is true, allow only `PATCH /api/v1/auth/password`, `POST /api/v1/auth/logout`, and `GET /api/v1/auth/me`; every other request gets 403 `PASSWORD_CHANGE_REQUIRED`.
4. Add `CsrfOriginGuard` for POST/PATCH/PUT/DELETE: require an `Origin` or `Referer` whose origin is in the configured `APP_ORIGINS` allowlist; otherwise return 403 `CSRF_ORIGIN_REJECTED`. Keep GET/HEAD/OPTIONS exempt and set the CORS allowlist with credentials enabled in `main.ts`.
5. Ensure the allowed app origins include the local Vite origin and the deployed app origin from configuration; do not use a wildcard with credentials.
6. Add tests for missing/invalid cookies, Viewer denial, a mismatched Origin, a request with no Origin on a mutation, and the allowed password-change/logout routes for a must-change user.

## Acceptance criteria
- **Given** no session cookie, **When** any non-public endpoint is called, **Then** it returns 401 and no data.
- **Given** a Viewer session, **When** an admin-only endpoint is called, **Then** it returns 403 `NOT_AUTHORIZED` and the session stays valid.
- **Given** a must-change user, **When** any endpoint other than change-password, logout, or me is called, **Then** it returns 403 `PASSWORD_CHANGE_REQUIRED`.
- **Given** an allowed app origin, **When** a POST carries that Origin, **Then** the CSRF check passes; a missing or foreign Origin is rejected with 403 `CSRF_ORIGIN_REJECTED`.
- **Given** a safe GET, **When** it is requested without an Origin, **Then** the CSRF check does not block it.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
