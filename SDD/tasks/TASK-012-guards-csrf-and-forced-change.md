# TASK-012: Authorization, CSRF origin checks, and the forced password change are enforced

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/common/decorators/public.decorator.ts` | Created | `@Public()` marker read by the global JWT guard (How step 1) |
| `backend/src/common/decorators/roles.decorator.ts` | Created | `@Roles(...)` marker and shared role type (How step 2) |
| `backend/src/common/decorators/allow-during-must-change.decorator.ts` | Created | Marks the three routes a must-change user may still call (How step 3) |
| `backend/src/common/guards/roles.guard.ts` | Created | Global role guard returning 403 `NOT_AUTHORIZED` (How step 2) |
| `backend/src/common/guards/must-change-password.guard.ts` | Created | Global forced-change guard returning 403 `PASSWORD_CHANGE_REQUIRED` (How step 3) |
| `backend/src/common/guards/csrf-origin.guard.ts` | Created | Global Origin/Referer allowlist for mutating methods (How step 4) |
| `backend/src/modules/auth/jwt-auth.guard.ts` | Modified | Made public-route aware via `Reflector`; remains the global session guard (How step 1) |
| `backend/src/modules/auth/auth.module.ts` | Modified | Registers the four `APP_GUARD`s in order: JWT, roles, forced change, CSRF (How steps 1–4) |
| `backend/src/modules/auth/auth.controller.ts` | Modified | Marks login public and me/change-password/logout as allowed during a forced change; drops local guards (How steps 1, 3) |
| `backend/src/health/health.controller.ts` | Modified | Marks the liveness route public (How step 1) |
| `backend/test/app.e2e-spec.ts` | Modified | Marks the validation probe public and sends the allowed Origin on its POSTs (How step 4) |
| `backend/test/auth.e2e-spec.ts` | Modified | Sends the allowed Origin on every login/logout/password mutation (How step 4) |
| `backend/test/guards.e2e-spec.ts` | Created | E2E coverage for session, role, forced-change, and CSRF guards (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given no session cookie, when any non-public endpoint is called, then it returns 401 and no data | e2e `session guard > rejects a non-public endpoint without a session cookie` (401 `UNAUTHORIZED`) and `rejects an invalid session cookie` (401 `UNAUTHORIZED`) | Pass |
| 2 | Given a Viewer session, when an admin-only endpoint is called, then it returns 403 `NOT_AUTHORIZED` and the session stays valid | e2e `roles guard > blocks a Viewer from an admin route and keeps the session valid` (403 `NOT_AUTHORIZED`, then `/auth/me` 200 for the same cookie) | Pass |
| 3 | Given a must-change user, when any endpoint other than change-password, logout, or me is called, then it returns 403 `PASSWORD_CHANGE_REQUIRED` | e2e `forced password change > confines a must-change user to me, change-password, and logout` (`/auth/me` 200, admin probe 403 `PASSWORD_CHANGE_REQUIRED`, `PATCH /auth/password` 200, probe 200 afterwards); `allows a must-change user to sign out` (logout 204) | Pass |
| 4 | Given an allowed app origin, when a POST carries that Origin, then the CSRF check passes; a missing or foreign Origin is rejected with 403 `CSRF_ORIGIN_REJECTED` | e2e `CSRF origin guard > passes a mutating request from an allowed origin` (201), `accepts an allowed Referer when the Origin header is absent` (201), `rejects a mutating request with no origin` (403 `CSRF_ORIGIN_REJECTED`), `rejects a mutating request from a foreign origin` (403 `CSRF_ORIGIN_REJECTED`) | Pass |
| 5 | Given a safe GET, when it is requested without an Origin, then the CSRF check does not block it | e2e `CSRF origin guard > does not block a safe GET without an origin` (`GET /api/v1/health` 200) | Pass |

Commands run:
- `yarn typecheck` → exit 0
- `yarn lint` → exit 0, no findings
- `yarn build` → `Done`
- `yarn test --runInBand` → 2 suites, 11 tests passed
- `yarn test:e2e --runInBand` → 3 suites, 26 tests passed (local PostGIS DB; created test users removed in `afterAll`)

### Deviations
- **Guard placement:** `JwtAuthGuard` stays in `backend/src/modules/auth/` because [ARCH-008](../ARCHITECTURE.md#arch-008) forbids `common/` from importing services (it uses `UsersService` and the auth types). The generic `RolesGuard`, `MustChangePasswordGuard`, and `CsrfOriginGuard` live in `backend/src/common/guards/`, matching [ARCH-029](../ARCHITECTURE.md#arch-029).
- **Shared decorator folder:** the `@Public`, `@Roles`, and `@AllowDuringMustChange` decorators were placed in `backend/src/common/decorators/` (adjacent to `common/guards/`), which is the conventional shared location but was not spelled out in `Touches`.
- **CSRF covers login:** [ARCH-037](../ARCHITECTURE.md#arch-037) says all mutating routes, so `POST /auth/login` and `POST /auth/logout` are origin-checked too; the existing auth and platform e2e requests now send the configured Vite origin.
- **`main.ts` unchanged:** the credentialed CORS allowlist from `APP_ORIGINS` already existed from [TASK-002](TASK-002-backend-platform-foundation.md), so How step 4's CORS half needed no new code.

### Follow-ups
- Admin-only domain endpoints ([TASK-013](TASK-013-users-backend-and-admin-guards.md), [TASK-034](TASK-034-dashboard-counts-backend.md)) should decorate their handlers with `@Roles('system_admin')` to use the new guard.

