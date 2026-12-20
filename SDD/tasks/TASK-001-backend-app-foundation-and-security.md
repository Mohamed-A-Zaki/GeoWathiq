# TASK-001: Bootstrap the NestJS API foundation with validated configuration, shared error handling, and health endpoint

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-007](../tdrs/TDR-007-nestjs-v12.md), [TDR-010](../tdrs/TDR-010-repo-layout-separate-folders.md), [TDR-011](../tdrs/TDR-011-scaffolding-clis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-002](../ARCHITECTURE.md#arch-002), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-007](../ARCHITECTURE.md#arch-007), [ARCH-009](../ARCHITECTURE.md#arch-009), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-034](../ARCHITECTURE.md#arch-034), [ARCH-037](../ARCHITECTURE.md#arch-037)
- **Touches:** backend/package.json, backend/tsconfig.json, backend/eslint.config.mjs, backend/src/main.ts, backend/src/app.module.ts, backend/src/config, backend/src/common/errors, backend/src/common/interceptors, backend/src/common/middleware, backend/src/common/csrf, backend/src/health, backend/test/common
- **Thread:** None
- **Issue:** [#107](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/107)

## What

Create the runnable NestJS API foundation that loads validated environment configuration, applies shared error, logging, and security middleware, and serves the unauthenticated health endpoint.

**Out of scope:** Feature modules ([TASK-002](TASK-002-auth-and-session-backend.md), [TASK-009](TASK-009-accounts-administration-backend.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-026](TASK-026-dashboard-aggregates-backend.md)), database/TypeORM setup and migrations ([TASK-004](TASK-004-postgis-typeorm-foundation.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md)), and seed data ([TASK-010](TASK-010-bootstrap-and-demo-seeds.md)).

## Why

[PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md) scopes the local trial and [PRD-046](../prds/PRD-046-security-requirements-baseline.md) sets the security baseline, while [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md) requires structured technical/security logging without secrets. [TDR-007](../tdrs/TDR-007-nestjs-v12.md) and [TDR-012](../tdrs/TDR-012-rest-api-openapi.md) select NestJS, REST `/api/v1`, OpenAPI, and DTO validation; [ARCH-027](../ARCHITECTURE.md#arch-027) and [ARCH-028](../ARCHITECTURE.md#arch-028) require one validated config module and one error envelope.

## How

1. Create `backend/package.json` scripts (`build`, `start`, `start:dev`, `lint`, `format:check`, `typecheck`, `test`) plus strict TypeScript, ESLint, and Prettier configs per [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-007](../tdrs/TDR-007-nestjs-v12.md), and [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md); scaffold `main.ts` and `app.module.ts` under `backend/src/` with global prefix `api/v1`.
2. Implement `backend/src/config/` to parse and validate every backend environment variable in PROJECT-TECHNICAL-SPEC section 2 (`NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET` minimum 32 bytes, session settings, `COOKIE_SECURE`, `ALLOWED_ORIGINS`, `UPLOADS_DIR`, `LOG_DIR`, `LOG_LEVEL`, `LOG_RETENTION_DAYS`) and fail startup with a clear error naming the missing or invalid key, never its secret value.
3. Add a global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) and an exception filter under `backend/src/common/errors/` emitting the single envelope `{ error: { code, message, details? } }`, mapping class-validator failures to field codes, and hiding stack traces and SQL in every 4xx/5xx response ([ARCH-028](../ARCHITECTURE.md#arch-028)).
4. Add a structured JSON logging interceptor under `backend/src/common/interceptors/` writing UTC timestamp, level, request id, method, route template, status code, duration ms, actor id/role when present, and error code; include a security-event helper with redaction that never records passwords, hashes, cookies, JWTs, or full request bodies ([PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md)).
5. Add security middleware for `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, frame denial, restrictive CSP compatible with configured tile hosts, credentialed CORS restricted to `ALLOWED_ORIGINS`, and an Origin/Referer CSRF check that rejects state-changing methods from unlisted origins with 403 `CSRF_ORIGIN_REJECTED` ([ARCH-037](../ARCHITECTURE.md#arch-037)).
6. Expose `GET /api/v1/health` from `backend/src/health/` as liveness returning 200 `{ status: 'ok' }` without secrets; [TASK-004](TASK-004-postgis-typeorm-foundation.md) adds database connectivity when the data source exists.
7. Register Swagger/OpenAPI at `/api/docs` only outside production from generated DTO metadata; add Jest/Supertest tests for config fail-fast, error envelope, validation rejection, security headers, CORS, CSRF rejection, logging redaction, and health response.

## Acceptance criteria

- **Given** required `DATABASE_URL` or `JWT_SECRET` is missing or invalid, **When** the backend starts, **Then** startup fails with a non-secret message naming the invalid key and a non-zero exit code.
- **Given** the API is running, **When** `GET /api/v1/health` is called without a session, **Then** it returns 200 `{ 'status': 'ok' }` with no stack trace, SQL, or credential.
- **Given** a request sends an invalid body, **When** validation fails, **Then** the response is 400 `{ error: { code, message, details } }` with field-level codes and no stack trace or SQL.
- **Given** a state-changing request carries an `Origin` not listed in `ALLOWED_ORIGINS`, **When** it is sent, **Then** the API returns 403 `CSRF_ORIGIN_REJECTED`.
- **Given** any API response, **When** headers are inspected, **Then** `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, and frame denial are present; credentialed CORS allows only listed origins.
- **Given** a request completes, **When** its JSON log line is inspected, **Then** it includes UTC timestamp, level, request id, method, route template, status, duration ms, and error code, with no password, cookie, JWT, or request body secret.
- **Given** the backend codebase, **When** type-check, lint/format check, and Jest tests run, **Then** all pass ([TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md)).

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-001 be executed as planned in the approved Engineering Planning package?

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
| backend/package.json | Modified | Added the `test:common` script (build plus the common foundation Supertest suite) and kept the required build/start/lint/format/typecheck/test scripts (How 1, 7). |
| backend/tsconfig.json | Modified | Enabled `strict` and `noImplicitAny` with `strictPropertyInitialization` kept off per the recorded pre-flight choice (How 1, [TDR-001](../tdrs/TDR-001-typescript.md)). |
| backend/eslint.config.mjs | Modified | Added the `health` boundary element and allowed imports to `common` and `config` (How 1, [ARCH-007](../ARCHITECTURE.md#arch-007), [ARCH-034](../ARCHITECTURE.md#arch-034)). |
| backend/src/main.ts | Modified | `configureApp` now wires request ids, security headers, credentialed CORS, CSRF origin checks, cookie parsing, `/api/v1` prefix, `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), the exception filter, structured request logging, and non-production Swagger at `/api/docs`; `bootstrap` reports non-secret startup failures and exits non-zero (How 1-5, 7). |
| backend/src/app.module.ts | Rewritten | Imports only `AppConfigModule` and `HealthModule`, keeping database and v1 feature modules out of the TASK-001 foundation (How 1, 6; Out of scope). |
| backend/src/config/configuration.ts | Modified | Typed `AppConfig` and `appConfig` namespace factory covering every backend variable and `isProduction` (How 2). |
| backend/src/config/env.validation.ts | Modified | `parseEnv`/`validateEnv` validate every PROJECT-TECHNICAL-SPEC section 2 backend variable, apply approved defaults, aggregate errors, and name only keys without secret values (How 2). |
| backend/src/config/env.validation.spec.ts | Modified | Unit tests for defaults, explicit values, missing/invalid keys, secret non-echo, production origins, and aggregated errors (How 2). |
| backend/src/common/errors/api-error.ts | Created | Shared `{ error: { code, message, details? } }` envelope types and builder (How 3). |
| backend/src/common/errors/validation-error.mapper.ts | Created | Maps class-validator failures to field-level `{ field, code, message }` details and the `VALIDATION_FAILED` exception factory (How 3). |
| backend/src/common/errors/api-exception.filter.ts | Created | Global filter enforcing the single error envelope, preserving explicit 4xx envelopes, and replacing 5xx/internal messages, stacks, and SQL with safe output (How 3). |
| backend/src/common/interceptors/structured-logger.ts | Created | JSON-line logger with UTC timestamps, levels, stdout plus daily `LOG_DIR` files, rollover/retention, security-event helper, and secret/body redaction (How 4). |
| backend/src/common/interceptors/logging.interceptor.ts | Rewritten | Records one `http_request` line per completed request with request id, method, route template, status, duration, actor id/role, and error code (How 4). |
| backend/src/common/middleware/request-context.ts | Created | Request id, start time, and actor context types used by middleware and logging (How 4). |
| backend/src/common/middleware/request-id.middleware.ts | Created | Reuses a sanitized `X-Request-Id` or generates a UUID and exposes it on the response (How 4). |
| backend/src/common/middleware/security-headers.middleware.ts | Created | Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, `X-Frame-Options: DENY`, and the restrictive CSP with configured OpenStreetMap tile hosts (How 5). |
| backend/src/common/csrf/csrf-origin.middleware.ts | Created | Rejects state-changing requests whose `Origin`/`Referer` is missing, `null`, or unlisted with 403 `CSRF_ORIGIN_REJECTED`, and logs a redacted security event (How 5). |
| backend/src/health/health.controller.ts | Reused (unchanged) | Existing `GET /api/v1/health` already returns 200 `{ status: 'ok' }` with OpenAPI metadata (How 6). |
| backend/src/health/health.module.ts | Reused (unchanged) | Existing health module is imported by `AppModule` (How 6). |
| backend/test/common/jest-e2e.json | Created | Jest config for the TASK-001 foundation/Supertest suite (How 7). |
| backend/test/common/env.setup.ts | Created | Deterministic v2 test environment values and isolated temp log directory for the common suite (How 7). |
| backend/test/common/config-fail-fast.e2e-spec.ts | Created | Spawned-process tests for missing/invalid `DATABASE_URL`, missing/short `JWT_SECRET`, and production `ALLOWED_ORIGINS`, asserting non-zero exit and no secret echo (How 2, 7; AC1). |
| backend/test/common/foundation-api.e2e-spec.ts | Created | Supertest coverage for health, security headers, CORS, CSRF, validation envelope, 404/500/4xx error handling, structured request logging, and Swagger visibility (How 3-7; AC2-6). |
| backend/test/common/structured-logger.e2e-spec.ts | Created | Tests redaction, free-form token redaction, security-event logging to stdout/`LOG_DIR`, `LOG_LEVEL` filtering, and retention cleanup (How 4; AC6). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given required `DATABASE_URL` or `JWT_SECRET` is missing or invalid, When the backend starts, Then startup fails with a non-secret message naming the invalid key and a non-zero exit code. | `config-fail-fast.e2e-spec.ts > Startup configuration fail-fast (e2e) > exits non-zero naming a missing DATABASE_URL without echoing other secrets`, `... missing JWT_SECRET`, `... too-short JWT_SECRET without echoing its value`, `... invalid DATABASE_URL without echoing credentials`, `... requires ALLOWED_ORIGINS in production`; `env.validation.spec.ts > parseEnv` and `validateEnv` unit tests | Pass |
| 2 | Given the API is running, When `GET /api/v1/health` is called without a session, Then it returns 200 `{ 'status': 'ok' }` with no stack trace, SQL, or credential. | `foundation-api.e2e-spec.ts > health and baseline security headers > GET /api/v1/health returns 200 { status: "ok" } without secrets` | Pass |
| 3 | Given a request sends an invalid body, When validation fails, Then the response is 400 `{ error: { code, message, details } }` with field-level codes and no stack trace or SQL. | `foundation-api.e2e-spec.ts > validation and error envelope > returns 400 VALIDATION_FAILED with field-level codes and no secret echo`; plus unknown-route, 500, raw `HttpException`, and explicit-envelope cases in the same describe block | Pass |
| 4 | Given a state-changing request carries an `Origin` not listed in `ALLOWED_ORIGINS`, When it is sent, Then the API returns 403 `CSRF_ORIGIN_REJECTED`. | `foundation-api.e2e-spec.ts > CSRF origin check > rejects an unlisted Origin and a null Origin with 403` (also missing Origin/Referer rejection and allowed listed Origin/Referer cases) | Pass |
| 5 | Given any API response, When headers are inspected, Then `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, and frame denial are present; credentialed CORS allows only listed origins. | `foundation-api.e2e-spec.ts > health and baseline security headers > sets nosniff, referrer policy, frame denial, and restrictive CSP on API responses`, `... also applies security headers to error responses`, `CORS > allows credentialed requests only from listed origins`, `CORS > answers preflight only for listed origins` | Pass |
| 6 | Given a request completes, When its JSON log line is inspected, Then it includes UTC timestamp, level, request id, method, route template, status, duration ms, and error code, with no password, cookie, JWT, or request body secret. | `foundation-api.e2e-spec.ts > structured request logging` (JSON line fields, actor fields, route template, failure logging/redaction, valid JSON files); `structured-logger.e2e-spec.ts > Structured logging redaction and retention` (password/hash/cookie/JWT/body redaction, token-like strings, security events, log level, retention) | Pass |
| 7 | Given the backend codebase, When type-check, lint/format check, and Jest tests run, Then all pass. | `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test --runInBand` (6 suites, 43 tests), `yarn build`, `yarn test:common` (3 suites, 31 tests) | Pass |

Commands run: `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> all matched files use Prettier style; `yarn test --runInBand` -> 6 suites / 43 tests passed; `yarn build` -> passed; `yarn test:common` -> 3 suites / 31 tests passed (build included). Baseline in the clean-foundation scope: the old v1 `yarn test:e2e` suite expects the old `VALIDATION_ERROR` envelope, old env vars, and database/feature modules that TASK-001 explicitly excludes; it was not updated (outside Touches) and the new foundation suite is the task's E2E gate.

### Deviations
- **Q1 — Existing v1 backend vs clean TASK-001 foundation.** The repository already had v1 feature/database modules wired in `AppModule` and v1 tests outside TASK-001 Touches. Options offered: A) Clean TASK-001 foundation only (Recommended) — wire only config/health/common in `AppModule`, leave v1 feature/database files untouched on disk for later tasks, and accept that old v1 E2E tests are not expected to pass yet; B) Keep v1 feature modules wired and adapt them within TASK-001; C) Not decided yet. **Choice:** A (answered in writing by the technical owner in this session, 2026-12-17). Implemented only the foundation and left v1 feature/database files untouched.
- **Q2 — Strict TypeScript setting.** Existing v1 DTO/entity files rely on non-strict property initialization and are outside Touches. Options offered: A) `strict: true` with `noImplicitAny: true` and `strictPropertyInitialization: false` retained so v1 files outside Touches remain untouched, tightening per feature task (Recommended); B) enable full strict including `strictPropertyInitialization` immediately; C) Not decided yet. **Choice:** A (answered in writing by the technical owner in this session, 2026-12-17). `tsconfig.json` reflects option A.
- `backend/src/health` already provided the required liveness response and OpenAPI metadata, so it was reused unchanged instead of rewritten (How 6).
- Added the scoped `test:common` script and `backend/test/common` Jest config/tests for the foundation contract; the v1 e2e config and tests remain untouched outside Touches.

### Follow-ups
- Retire or migrate the remaining v1 backend files outside TASK-001 Touches (feature modules under `backend/src/modules`, `backend/src/database`, old `backend/src/common/filters/http-exception.filter.ts`, `backend/src/common/guards/csrf-origin.guard.ts`, old `backend/src/common/decorators`, and old `backend/test/*.e2e-spec.ts` plus `backend/test/env.setup.ts`) in the owning feature/database tasks; update `yarn test:e2e` when those tasks replace them.
- Side-effect actions performed by middleware or guards before the Nest interceptor pipeline (outside the CSRF middleware's own security event) should emit their own security/structured events when auth and role guards are added in [TASK-002](TASK-002-auth-and-session-backend.md)/[TASK-008](TASK-008-shared-validation-limits-and-error-contract.md).
