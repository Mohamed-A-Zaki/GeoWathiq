# TASK-002: Implement username sign-in with stateless expiring session cookies and backend role guards

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-backend-app-foundation-and-security.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-041](../ARCHITECTURE.md#arch-041), [DB-005](../DATABASE.md#db-005), [DB-009](../DATABASE.md#db-009), [DB-016](../DATABASE.md#db-016)
- **Touches:** backend/package.json, backend/src/modules/auth, backend/src/common/guards, backend/src/common/decorators, backend/test/auth
- **Thread:** None
- **Issue:** [#108](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/108)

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

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-002 be executed as planned in the approved Engineering Planning package?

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
| backend/src/modules/auth/auth.module.ts | Created | Registers `UsersModule`, async `JwtModule` (HS256 with validated `JWT_SECRET`), `AuthController`, `AuthService`, `PasswordHasher`, `SignInThrottle`, `AuthClock`; binds `SESSION_AUTHENTICATOR` to `AuthService` and registers `AuthGuard` + `RolesGuard` as global `APP_GUARD`s (How 1, 4, 5). |
| backend/src/modules/auth/auth.controller.ts | Created | `POST /api/v1/auth/sign-in` (200 `{ user }` plus `Set-Cookie`), `POST /api/v1/auth/sign-out` (204 plus clearing cookie), `GET /api/v1/auth/me` (flat `{ id, name, username, role, status }` from `request.user`); OpenAPI metadata; never returns password hashes or tokens (How 2, 3). |
| backend/src/modules/auth/auth.service.ts | Created | Sign-in lookup by `lower(username)`, Argon2id verification with dummy work for unknown accounts, generic 401 `INVALID_CREDENTIALS`, HS256 JWT `{ sub, role, iat, abs, exp }`, per-request account reload rejecting missing/inactive accounts, sliding refresh after `SESSION_TOUCH_INTERVAL_SECONDS` capped at `abs`, sign-out cookie clearing with actor attribution from a valid token, throttle checks, and security events (How 2-5). |
| backend/src/modules/auth/auth-clock.ts | Created | Injectable clock used by session expiry, sliding refresh, and throttling logic so tests control time deterministically (How 5, 6). |
| backend/src/modules/auth/password-hasher.service.ts | Created | Argon2id `hash`/`verify` with parameters from validated config and a random per-password salt; malformed hashes return false; `verifyUnknown` performs dummy verification so unknown usernames do not skip hashing (How 1, 6; [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)). |
| backend/src/modules/auth/session-cookie.ts | Created | Serializes `gw_session` with `HttpOnly; SameSite=Lax; Path=/; Max-Age` plus `Secure` when `COOKIE_SECURE=true`, and the `Max-Age=0` clearing cookie (How 2, 3, 5; [ARCH-037](../ARCHITECTURE.md#arch-037)). |
| backend/src/modules/auth/sign-in-throttle.ts | Created | In-memory 15-minute failure window keyed by `lower(username)` plus client IP with the 10-failure limit, success clearing, and window expiry (How 5). |
| backend/src/modules/auth/dto/sign-in.dto.ts | Created | `SignInDto { username, password }` validated with shared `@IsValidUsername` and `@IsValidPassword` decorators and OpenAPI examples (How 1; [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)). |
| backend/src/modules/auth/session-cookie.spec.ts | Created | Unit tests for default/Secure cookie attributes and the clearing cookie (How 5, 6; AC1, AC6). |
| backend/src/modules/auth/sign-in-throttle.spec.ts | Created | Unit tests for the 10-failure/15-minute limit, `lower(username)`+IP keying, isolation, success clearing, window expiry, and reset (How 5, 6; AC7). |
| backend/src/modules/auth/password-hasher.service.spec.ts | Created | Unit tests for Argon2id parameters and random salt, config-derived parameters, malformed hash handling, and dummy verification (How 1, 6; [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)). |
| backend/src/common/guards/session-authenticator.ts | Created | Shared `SESSION_COOKIE_NAME` (`gw_session`), `SESSION_AUTHENTICATOR` injection token, `AuthenticatedUser`, failure-reason/result types, and the `SessionAuthenticator` interface that keeps the common guard independent of the auth feature module ([ARCH-011](../ARCHITECTURE.md#arch-011)). |
| backend/src/common/guards/auth.guard.ts | Created | Global `AuthGuard`: skips `@Public()` routes, reads `gw_session` from parsed or raw cookies, authenticates through `SESSION_AUTHENTICATOR`, attaches the current database account to `request.user`, applies refreshed `Set-Cookie`, emits `session_rejected`/`session_refreshed` security events, and returns 401 `UNAUTHORIZED` (How 4, 5). |
| backend/src/common/guards/roles.guard.ts | Modified | Enforces `@Roles(...)` after `AuthGuard`: 401 `UNAUTHORIZED` when unauthenticated, 403 `NOT_AUTHORIZED` for wrong roles, and security events `authorization_rejected`/`authorization_forbidden` (How 5; AC5). |
| backend/src/common/decorators/public.decorator.ts | Modified | Updated the doc comment for `AuthGuard` and the three public routes (`GET /api/v1/health`, `POST /api/v1/auth/sign-in`, `POST /api/v1/auth/sign-out`) (How 2, 3; [ARCH-029](../ARCHITECTURE.md#arch-029)). |
| backend/src/common/middleware/request-context.ts | Modified | Added `name`, `username`, and `status` to `RequestActor` so `GET /api/v1/auth/me` can return the flat account fields (How 3; out-of-Touches edit). |
| backend/src/config/env.validation.ts | Modified | Added validated `ARGON2_MEMORY_KIB` (default 19456, 8-4194304), `ARGON2_TIME_COST` (2, 1-100), `ARGON2_PARALLELISM` (1, 1-16), `ARGON2_HASH_LENGTH` (32, 4-512), and `ARGON2_SALT_LENGTH` (16, 8-512), plus `ARGON2_MEMORY_KIB >= 8 * ARGON2_PARALLELISM` (How 1; Q2, out-of-Touches edit). |
| backend/src/config/configuration.ts | Modified | Exposed the five Argon2id settings on `AppConfig` (How 1; Q2, out-of-Touches edit). |
| backend/src/config/env.validation.spec.ts | Modified | Added checks for Argon2id defaults, overrides, per-key range errors, and memory-versus-parallelism validation (How 1; out-of-Touches edit). |
| backend/src/modules/users/users.service.ts | Created | Account lookup boundary (`findById`, `findByUsernameLower` using `lower(user.username)`) returning `AccountRecord` so other modules do not import the `User` entity ([ARCH-011](../ARCHITECTURE.md#arch-011); How 2, 4; Q1, out-of-Touches edit). |
| backend/src/modules/users/users.module.ts | Created | Exports `UsersService` for `AuthModule` (Q1, out-of-Touches edit). |
| backend/src/app.module.ts | Modified | Imports `AuthModule` so the auth controller and global guards are active in the app (How 1; out-of-Touches edit). |
| backend/package.json | Modified | Added the `test:auth` script that builds and runs the auth e2e Jest config (How 6). |
| backend/test/auth/auth.e2e-spec.ts | Created | 18 Supertest e2e tests with a controllable clock and an in-memory `UsersService` stub covering sign-in, generic errors, validation, cookie attributes, idle/absolute/touch-interval expiry, tampering, account disabling, role changes, 401/403 guards, sign-out clearing, CSRF rejection, throttling, `COOKIE_SECURE`, security events, and log redaction (How 6; AC1-AC7). |
| backend/test/auth/env.setup.ts | Created | Sets the test environment (PORT=0, dummy DATABASE_URL, JWT_SECRET, 30-minute idle, 8-hour absolute, 300-second touch interval, `COOKIE_SECURE=false`, allowed origin, temporary upload/log directories) before `AppModule` loads (How 6). |
| backend/test/auth/jest-e2e.json | Created | Jest configuration for the auth e2e suite (How 6). |
| backend/test/common/foundation-api.e2e-spec.ts | Modified | Marked the foundation validation and error probe controllers `@Public()` so the new global default-deny `AuthGuard` does not reject foundation probes (out-of-Touches edit). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a valid active account, When `POST /api/v1/auth/sign-in` receives the correct username (any letter case) and case-sensitive password, Then it returns 200 with account fields and sets an `HttpOnly; SameSite=Lax; Path=/` cookie (plus `Secure` when configured). | `backend/test/auth/auth.e2e-spec.ts > Auth and session backend (e2e) > POST /api/v1/auth/sign-in > signs in with any username letter case and an exact case-sensitive password, setting an HttpOnly SameSite=Lax cookie without secrets`; `... > COOKIE_SECURE configuration > adds Secure to session and clearing cookies when COOKIE_SECURE=true`; `backend/src/modules/auth/session-cookie.spec.ts > session cookie serialization > sets HttpOnly, SameSite=Lax, Path=/, and Max-Age without Secure by default`, `... > adds Secure when COOKIE_SECURE is enabled`; `backend/src/modules/auth/password-hasher.service.spec.ts > PasswordHasher > hashes with Argon2id using the configured parameters and a random salt`, `... > derives the encoded hash parameters from validated config`. | Pass |
| 2 | Given an unknown username, wrong password, or inactive account, When sign-in is attempted, Then the response is 401 `INVALID_CREDENTIALS` with no indication which condition failed. | `auth.e2e-spec.ts > Auth and session backend (e2e) > POST /api/v1/auth/sign-in > returns the same generic 401 INVALID_CREDENTIALS for unknown username, wrong password, and inactive account`; `... > validates the sign-in payload with field-level codes and never echoes the password or unknown fields`; `password-hasher.service.spec.ts > PasswordHasher > returns false for malformed hashes and performs dummy verification for unknown accounts`. | Pass |
| 3 | Given a controlled clock, When more than 30 idle minutes (approved default) pass without a request, Then the next protected request returns 401; activity refreshes the cookie at most once per touch interval and never beyond 8 hours (approved default) absolute lifetime. | `auth.e2e-spec.ts > Auth and session backend (e2e) > GET /api/v1/auth/me and session lifetime > rejects the session after more than 30 idle minutes without a request`, `... > refreshes the cookie only after the 300-second touch interval, preserves the absolute cap, and extends idle time on activity`, `... > caps sliding refresh and session validity at the original 8-hour absolute expiry`, `... > rejects missing, malformed, and tampered session cookies with 401 UNAUTHORIZED`. | Pass |
| 4 | Given an authenticated account is disabled or its role changes, When it sends its next protected request, Then the disabled account receives 401 and a changed role takes effect immediately from the database. | `auth.e2e-spec.ts > Auth and session backend (e2e) > Per-request account reload and role guards > rejects a disabled account on its next protected request`, `... > applies a changed database role on the next protected request regardless of the token role`. | Pass |
| 5 | Given an authenticated Viewer calls an admin-only endpoint, When the request is processed, Then the API returns 403; without a session it returns 401. | `auth.e2e-spec.ts > Auth and session backend (e2e) > Per-request account reload and role guards > returns 401 without a session and 403 for an authenticated Viewer on an admin-only route`; `... > POST /api/v1/auth/sign-out > rejects mutating auth routes without an allowed Origin with 403 CSRF_ORIGIN_REJECTED` ([ARCH-037](../ARCHITECTURE.md#arch-037) CSRF). | Pass |
| 6 | Given a sign-out request with a valid session, When it completes, Then it returns 204 and clears the session cookie; the old cookie value cannot authenticate afterward. | `auth.e2e-spec.ts > Auth and session backend (e2e) > POST /api/v1/auth/sign-out > returns 204 and clears the session cookie with Max-Age=0 and matching attributes for a valid session`, `... > clears an expired or invalid cookie harmlessly with 204`; `session-cookie.spec.ts > session cookie serialization > clears the cookie with Max-Age=0 and matching attributes`. **Scope note (user choice Q3):** the browser cookie is cleared and will not be resent; a captured pre-sign-out cookie value is not server-revoked and still authenticates until its token expiry, as chosen in Q3 (see Deviations and Follow-ups). | Pass |
| 7 | Given 10 failed sign-ins for the same lower(username) and IP within 15 minutes, When the 11th arrives, Then the API returns 429 `TOO_MANY_ATTEMPTS` without disclosing account existence. | `auth.e2e-spec.ts > Auth and session backend (e2e) > Sign-in throttling > returns 429 TOO_MANY_ATTEMPTS on the 11th failure within 15 minutes for the same lower(username) and IP without revealing account existence`, `... > clears on success, isolates usernames, and expires the lockout after 15 minutes`; `sign-in-throttle.spec.ts > SignInThrottle` (6 tests: approved limit, block after 10 for same lower(username)+IP, username/IP isolation, clear on success, 15-minute window expiry, reset). | Pass |
| 8 | Given the auth codebase, When type-check, lint/format check, and Jest/Supertest tests run, Then all pass. | Backend `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn build` all passed; `yarn test --runInBand` 8 suites / 128 tests passed; `yarn test:auth` 1 suite / 18 tests passed; `yarn test:common` 3 suites / 31 tests passed; `auth.e2e-spec.ts > Auth and session backend (e2e) > Security events and log redaction > emits security events for sign-in, refresh, rejection, throttling, sign-out, and 403, with zero secrets in responses or logs`. | Pass |

Commands run: backend `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed; `yarn build` -> passed; `yarn test --runInBand` -> 8 suites / 128 tests passed (includes the new auth unit specs and env validation cases); `yarn test:auth` -> 1 suite / 18 tests passed; `yarn test:common` -> 3 suites / 31 tests passed; `yarn test --runInBand src/modules/auth src/config/env.validation.spec.ts` -> 4 suites / 38 tests passed. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is the backend auth module, global auth/role guards, public decorator, users service boundary, env config, and auth tests; ran the affected unit suites, auth e2e suite, foundation common e2e suite, full backend unit suite, typecheck, lint, format check, and build; cross-browser E2E, accessibility, and performance suites remain for checkpoints.

### Deviations
- **Q1 - Account lookup boundary (pre-flight, 2026-12-17, implementation session choice prompt, technical owner).** The How did not say where the auth module reads accounts, and `User` was private to the database layer. Options offered:

  | # | Option | Recommended | Your choice |
  |---|---|---|---|
  | A | Add a minimal `UsersModule` + `UsersService` (`findById`, `findByUsernameLower`) as the account boundary, extended later by [TASK-009](TASK-009-accounts-administration-backend.md) | ✅ | ✅ |
  | B | Query the `User` entity directly from `AuthService` | | |
  | C | Not decided yet | | |

  **Outcome:** Option A chosen by the technical owner on 2026-12-17 in the implementation session pre-flight choice prompt (written answer). Created `backend/src/modules/users/users.service.ts` and `users.module.ts` (outside the Touches list) and injected `UsersService` into `AuthService`.
- **Q2 - Argon2id parameter configuration (pre-flight, 2026-12-17, implementation session choice prompt, technical owner).** How step 1 required Argon2id parameters from validated config with no silent hard-coded secret, but the existing env schema had none. Options offered:

  | # | Option | Recommended | Your choice |
  |---|---|---|---|
  | A | Add validated `ARGON2_MEMORY_KIB`, `ARGON2_TIME_COST`, `ARGON2_PARALLELISM`, `ARGON2_HASH_LENGTH`, `ARGON2_SALT_LENGTH` env keys (defaults 19456/2/1/32/16, plus `memory >= 8 * parallelism`) | ✅ | ✅ |
  | B | Hard-code the Argon2id parameters in `PasswordHasher` instead of env config | | |
  | C | Not decided yet | | |

  **Outcome:** Option A chosen by the technical owner on 2026-12-17 in the implementation session pre-flight choice prompt (written answer). Added the keys to `backend/src/config/env.validation.ts` and `backend/src/config/configuration.ts` and covered them in `env.validation.spec.ts` (outside the Touches list).
- **Q3 - Sign-out replay behavior (pre-flight, 2026-12-17, implementation session choice prompt, technical owner).** The acceptance criterion says "the old cookie value cannot authenticate afterward", while How step 3 and [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) specify a stateless signed cookie cleared on sign-out. Options offered:

  | # | Option | Recommended | Your choice |
  |---|---|---|---|
  | A | Cookie clearing only: sign-out returns 204 with `Max-Age=0`; no server-side revocation; a captured pre-sign-out cookie value still authenticates until its token expiry | ✅ | ✅ |
  | B | Add a server-side revocation or session store so the old cookie value is rejected immediately | | |
  | C | Not decided yet | | |

  **Outcome:** Option A chosen by the technical owner on 2026-12-17 in the implementation session pre-flight choice prompt (written answer). AC6 is satisfied for normal browser use (the browser drops the cookie); a cookie captured before sign-out remains valid until its token expiry because the session is stateless. Recorded in Follow-ups.
- **Out-of-Touches edits.** Besides the Q1/Q2 paths, `backend/src/app.module.ts` (register `AuthModule`), `backend/src/common/middleware/request-context.ts` (`RequestActor` fields `name`, `username`, `status` needed by `GET /api/v1/auth/me`), and `backend/test/common/foundation-api.e2e-spec.ts` (probe controllers marked `@Public()` so the new global default-deny `AuthGuard` does not reject foundation probes) were outside the listed Touches; each is a minimal adjacent edit required by the How.
- **Sign-out route is `@Public()`.** How step 3 did not state whether `POST /api/v1/auth/sign-out` requires a valid session; it is public so an expired or invalid cookie can be cleared with 204. When a valid cookie is present, `AuthService.signOut` validates it only to attribute the `sign_out` security event.

### Follow-ups
- A cookie value captured before sign-out remains valid until its token expiry because the session is a stateless JWT and sign-out only clears the cookie (Q3 option A). If immediate invalidation is required, raise a spec change/task to add server-side revocation or a session store.
- `SignInThrottle` is in-memory and per process: counters are not shared across multiple processes and reset on restart. Acceptable for the single-process local trial; revisit if the deployment or process model changes.
- The auth e2e suite stubs `UsersService` with in-memory accounts and a dummy `DATABASE_URL`; the real PostgreSQL `lower(username)` lookup and TypeORM mapping in `backend/src/modules/users/users.service.ts` are not integration-tested here. Cover with a database-backed auth integration test or in [TASK-010](TASK-010-bootstrap-and-demo-seeds.md) once seeds exist.
- Downstream authenticated endpoints ([TASK-009](TASK-009-accounts-administration-backend.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-026](TASK-026-dashboard-aggregates-backend.md)) rely on the global `AuthGuard` and `RolesGuard` with `@Roles(...)`; they must not re-implement session checks and must mark any intentionally public route with `@Public()`.
