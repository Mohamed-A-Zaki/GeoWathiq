# TASK-001: Bootstrap the NestJS API foundation with validated configuration, shared error handling, and health endpoint

- **Status:** Ready
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-007](../tdrs/TDR-007-nestjs-v12.md), [TDR-010](../tdrs/TDR-010-repo-layout-separate-folders.md), [TDR-011](../tdrs/TDR-011-scaffolding-clis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-002](../ARCHITECTURE.md#arch-002), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-007](../ARCHITECTURE.md#arch-007), [ARCH-009](../ARCHITECTURE.md#arch-009), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-034](../ARCHITECTURE.md#arch-034), [ARCH-037](../ARCHITECTURE.md#arch-037)
- **Touches:** backend/package.json, backend/tsconfig.json, backend/eslint.config.mjs, backend/src/main.ts, backend/src/app.module.ts, backend/src/config, backend/src/common/errors, backend/src/common/interceptors, backend/src/common/middleware, backend/src/common/csrf, backend/src/health, backend/test/common
- **Thread:** backend-foundation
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
