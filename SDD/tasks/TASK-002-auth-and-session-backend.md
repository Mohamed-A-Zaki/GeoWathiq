# TASK-002: Implement username sign-in with stateless expiring session cookies and backend role guards

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-041](../ARCHITECTURE.md#arch-041), [DB-005](../DATABASE.md#db-005), [DB-009](../DATABASE.md#db-009), [DB-016](../DATABASE.md#db-016)
- **Touches:** backend/package.json, backend/src/modules/auth, backend/src/common/guards, backend/src/common/decorators, backend/test/auth
- **Thread:** None

## What

Create the authentication module that verifies username and password against Argon2id hashes, issues and refreshes the HttpOnly session cookie, re-checks account status and role on every request, and enforces backend role guards.

**Out of scope:** Account administration endpoints and screens ([TASK-009](TASK-009-accounts-administration-backend.md), [TASK-020](TASK-020-accounts-administration-frontend.md)), seed accounts ([TASK-010](TASK-010-bootstrap-and-demo-seeds.md)), and frontend sign-in UI and route guards ([TASK-007](TASK-007-signin-and-route-guards-frontend.md)).

## Why

[PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-010](../prds/PRD-010-session-duration.md), and [PRD-046](../prds/PRD-046-security-requirements-baseline.md) require username-only sign-in, expiring sessions, and secure credential handling; [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) separates profile edits from password resets. [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md) and [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) select an HttpOnly cookie carrying a signed stateless JWT with per-request account re-read, [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md) selects Argon2id, and [ARCH-041](../ARCHITECTURE.md#arch-041) requires current account status and role to govern access.

## How

1. Add `@nestjs/jwt` and `argon2` dependencies; create `backend/src/modules/auth/` with `AuthModule`, `AuthController`, `AuthService`, `PasswordHasher`, and DTOs including `SignInDto { username, password }`; Argon2id parameters come from validated config with no silent hard-coded secret.
2. Implement `POST /api/v1/auth/sign-in`: look up by `lower(username)`, verify the case-sensitive password, and return the same generic 401 `INVALID_CREDENTIALS` for unknown username, wrong password, or inactive account; issue a signed JWT (`sub`, role, `iat`, absolute expiry) in an `HttpOnly`, `SameSite=Lax`, `Path=/` cookie with `Secure` when `COOKIE_SECURE=true`, expiry `min(now + SESSION_IDLE_MINUTES, abs)` ([TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [ARCH-037](../ARCHITECTURE.md#arch-037)).
3. Implement `GET /api/v1/auth/me` returning `{ id, name, username, role, status }` from the database and `POST /api/v1/auth/sign-out` clearing the cookie with `Max-Age=0`; never return password hashes or tokens in bodies.
4. Implement the authentication guard in `backend/src/common/guards/`: verify JWT signature and expiry, reload the account by `sub`, require `status = 'active'`, attach current database role to the request, and reject inactive or missing accounts with 401 ([PRD-010](../prds/PRD-010-session-duration.md), [ARCH-041](../ARCHITECTURE.md#arch-041)).
5. Implement sliding refresh capped at the original absolute expiry when the token is older than `SESSION_TOUCH_INTERVAL_SECONDS`; re-issue the cookie without exposing it to JavaScript; add `@Roles(...)` decorator and `RolesGuard` returning 403 for authenticated wrong roles; add sign-in throttling (approved default: 10 failures per 15 minutes per lower(username) plus client IP) returning 429 `TOO_MANY_ATTEMPTS` and clearing on success.
6. Add Jest/Supertest tests with a controllable clock for idle expiry, absolute expiry cap, touch interval, sign-out clearing, disabled-account rejection on next request, changed-role effect on next request, 403 for Viewer on an admin-only route, 401 unauthenticated, CSRF rejection on mutating auth routes, generic sign-in errors, Argon2id verification, and zero secrets in responses or logs.

## Acceptance criteria

- **Given** a valid active account, **When** `POST /api/v1/auth/sign-in` receives the correct username (any letter case) and case-sensitive password, **Then** it returns 200 with account fields and sets an `HttpOnly; SameSite=Lax; Path=/` cookie (plus `Secure` when configured).
- **Given** an unknown username, wrong password, or inactive account, **When** sign-in is attempted, **Then** the response is 401 `INVALID_CREDENTIALS` with no indication which condition failed.
- **Given** a controlled clock, **When** more than 30 idle minutes (approved default) pass without a request, **Then** the next protected request returns 401; activity refreshes the cookie at most once per touch interval and never beyond 8 hours (approved default) absolute lifetime.
- **Given** an authenticated account is disabled or its role changes, **When** it sends its next protected request, **Then** the disabled account receives 401 and a changed role takes effect immediately from the database.
- **Given** an authenticated Viewer calls an admin-only endpoint, **When** the request is processed, **Then** the API returns 403; without a session it returns 401.
- **Given** a sign-out request with a valid session, **When** it completes, **Then** it returns 204 and clears the session cookie; the old cookie value cannot authenticate afterward.
- **Given** 10 failed sign-ins for the same lower(username) and IP within 15 minutes, **When** the 11th arrives, **Then** the API returns 429 `TOO_MANY_ATTEMPTS` without disclosing account existence.
- **Given** the auth codebase, **When** type-check, lint/format check, and Jest/Supertest tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-002 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-002 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
