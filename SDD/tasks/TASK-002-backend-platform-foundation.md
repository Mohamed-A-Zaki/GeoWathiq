# TASK-002: The backend exposes a validated, documented platform surface

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-normalize-layout-and-nestjs.md)
- **Blocked by:** None
- **Sources:** [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-007](../tdrs/TDR-007-nestjs-v12.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-009](../ARCHITECTURE.md#arch-009), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028)
- **Touches:** `backend/src/main.ts`, `backend/src/app.module.ts`, `backend/src/config/`, `backend/src/common/filters/`, `backend/src/common/interceptors/`, `backend/src/health/`, `backend/test/`
- **Thread:** None
- **Issue:** [#6](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/6)

## What
The backend starts through a single configured entry point that validates input, returns the approved error envelope, serves OpenAPI, and reports health.

**Out of scope:** authentication ([TASK-011](TASK-011-backend-authentication-and-password-change.md), [TASK-012](TASK-012-guards-csrf-and-forced-change.md)), database connection ([TASK-004](TASK-004-local-postgres-postgis-and-typeorm.md)), and domain endpoints (later feature tasks).

## Why
[TDR-012](../tdrs/TDR-012-rest-api-openapi.md) requires REST under `/api/v1` with validation and an OpenAPI contract, and [ARCH-017](../ARCHITECTURE.md#arch-017) / [ARCH-027](../ARCHITECTURE.md#arch-027) / [ARCH-028](../ARCHITECTURE.md#arch-028) fix where validation, configuration, and the error shape live. Without this task every module would invent its own bootstrap, error format, and configuration access.

## How
1. Create `backend/src/config/configuration.ts` and a typed configuration module using `@nestjs/config`; validate required environment variables at boot (database URL, JWT secret, app origins, uploads directory) and fail fast with a readable message.
2. In `backend/src/main.ts`, enable `cookie-parser`, set the global prefix `api/v1`, register `ValidationPipe` with `whitelist`, `forbidNonWhitelisted`, and `transform`, and configure CORS from the validated `APP_ORIGINS` with `credentials: true`.
3. Implement `backend/src/common/filters/http-exception.filter.ts` to return `{ error: { code, message, details? } }` for every error, mapping validation errors into `details`; register it globally.
4. Add a logging interceptor in `backend/src/common/interceptors/` using Nest `Logger`.
5. Add Swagger with `@nestjs/swagger` at `/api/docs` and document the envelope and `/api/v1` prefix.
6. Add `GET /api/v1/health` (public) returning `{ "status": "ok" }`, and a Supertest test for health, an unknown route, and an invalid DTO.

## Acceptance criteria
- **Given** a valid environment, **When** the backend starts, **Then** `GET /api/v1/health` returns 200 with `{ "status": "ok" }`.
- **Given** a missing required environment variable, **When** the backend starts, **Then** it exits with a message naming the variable instead of listening.
- **Given** an invalid request body, **When** it reaches a controller, **Then** the response is a 400 with the `{ error: { code, message, details } }` shape.
- **Given** an unknown route, **When** it is requested, **Then** the same envelope is returned with a not-found code.
- **Given** a running backend, **When** `/api/docs` is opened, **Then** the OpenAPI document lists the versioned endpoints.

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
| `backend/src/config/configuration.ts` | Created | Typed `app` configuration namespace (How step 1) |
| `backend/src/config/env.validation.ts` | Created | Startup validation of required env vars (How step 1) |
| `backend/src/config/app-config.module.ts` | Created | Global `@nestjs/config` wiring (How step 1) |
| `backend/src/config/env.validation.spec.ts` | Created | Unit tests for missing/blank env vars (criterion 2) |
| `backend/src/common/filters/http-exception.filter.ts` | Created | Global `{ error: { code, message, details? } }` envelope (How step 3) |
| `backend/src/common/interceptors/logging.interceptor.ts` | Created | Global request logging via Nest `Logger` (How step 4) |
| `backend/src/health/health.controller.ts` | Created | Public `GET /api/v1/health` (How step 6) |
| `backend/src/health/health.module.ts` | Created | Health module wiring |
| `backend/src/main.ts` | Modified | Cookie parser, `/api/v1` prefix, `ValidationPipe`, CORS, global filter/interceptor, Swagger at `/api/docs` (How steps 2–5) |
| `backend/src/app.module.ts` | Modified | Imports config and health modules; demo wiring removed |
| `backend/src/app.controller.ts` | Deleted | Demo scaffold removed (user choice; [TASK-001](TASK-001-normalize-layout-and-nestjs.md) deferred demo replacement here) |
| `backend/src/app.service.ts` | Deleted | Demo scaffold removed (user choice) |
| `backend/src/app.controller.spec.ts` | Deleted | Demo scaffold test removed (user choice) |
| `backend/test/app.e2e-spec.ts` | Modified | Supertest tests for health, OpenAPI, unknown route, invalid and unknown-property DTOs (How step 6) |
| `backend/test/env.setup.ts` | Created | Test environment set before module import |
| `backend/test/jest-e2e.json` | Modified | Added `setupFiles` for the test environment |
| `backend/package.json` | Modified | Added config/swagger/validation/cookie dependencies, type packages, and ESM-capable Jest scripts |
| `backend/yarn.lock` | Modified | Lockfile for the new dependencies |
| `backend/tsconfig.json` | Modified | Added `rootDir: "./"` so TS 6 / ts-jest can compile both `src` and `test` |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a valid environment, when the backend starts, then `GET /api/v1/health` returns 200 with `{ "status": "ok" }` | e2e `GET /api/v1/health returns { status: "ok" }`; live server on port 3456 → `HEALTH 200 {"status":"ok"}` | Pass |
| 2 | Given a missing required env var, when the backend starts, then it exits naming the variable instead of listening | Unit `validateEnv` 6 tests (each required var + blank); `node dist/main.js` with vars unset → exit 1, `Missing required environment variable(s): DATABASE_URL, JWT_SECRET, APP_ORIGINS, UPLOADS_DIR` | Pass |
| 3 | Given an invalid request body, when it reaches a controller, then a 400 with `{ error: { code, message, details } }` is returned | e2e `returns a 400 error envelope with details for an invalid DTO` and `rejects unknown properties on a DTO` | Pass |
| 4 | Given an unknown route, when requested, then the same envelope is returned with a not-found code | e2e `returns the error envelope for an unknown route` → `code: "NOT_FOUND"` | Pass |
| 5 | Given a running backend, when `/api/docs` is opened, then the OpenAPI document lists the versioned endpoints | e2e `serves the OpenAPI document with versioned endpoints`; live `/api/docs-json` paths → `/api/v1/health` | Pass |

Commands run:
- `yarn build` → `Done` (Nest build succeeds)
- `yarn test --runInBand` → 1 suite, 6 tests passed
- `yarn test:e2e --runInBand` → 1 suite, 5 tests passed
- ESLint on changed `src`/`test` files → exit 0, no findings
- `node dist/main.js` without required env → exit 1 naming the missing variables
- `node dist/main.js` with a valid env on port 3456 → health 200, docs list `/api/v1/health`, request logged by `LoggingInterceptor`

### Deviations
- **Demo scaffold removed:** the user chose to delete `app.controller.ts`, `app.service.ts`, and `app.controller.spec.ts`. These paths were outside the task's `Touches`, but [TASK-001](TASK-001-normalize-layout-and-nestjs.md)'s Out of scope deferred demo replacement to TASK-002.
- **Test toolchain configuration:** `@nestjs/*` v12 packages are ESM-only; Jest 30 can `require(esm)` only with `--experimental-vm-modules`, so the `test*` scripts invoke Node with that flag. TypeScript 6 also required an explicit `rootDir` in `tsconfig.json` for ts-jest (the build config still overrides it to `./src`). Both changes were necessary to run the mandated Supertest tests and are outside the listed `Touches`.
- **Environment names:** used `DATABASE_URL`, `JWT_SECRET`, `APP_ORIGINS`, `UPLOADS_DIR` (named by the task and [TASK-004](TASK-004-local-postgres-postgis-and-typeorm.md)/[TASK-011](TASK-011-backend-authentication-and-password-change.md)). `backend/.env.example` was not created because [TASK-004](TASK-004-local-postgres-postgis-and-typeorm.md) owns that file.
- **Error codes / Swagger details:** chosen under the approved envelope (e.g. `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_SERVER_ERROR`); the OpenAPI document is titled `GeoWathiq API` and served at `/api/docs` (`/api/docs-json` for the document).
- **Async config dynamic module:** `ConfigModule.forRoot` returns a promise in `@nestjs/config` v12; `app-config.module.ts` wires it in `imports`, which NestJS v12 resolves.

### Follow-ups
- `backend/.env.example` and local value documentation belong to [TASK-004](TASK-004-local-postgres-postgis-and-typeorm.md) (as planned).
- [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) (test foundations) should standardize `--experimental-vm-modules` and TS 6 `rootDir` across all Jest scripts.
- `*.tsbuildinfo` is still not gitignored ([TASK-001](TASK-001-normalize-layout-and-nestjs.md) follow-up); the generated `backend/tsconfig.build.tsbuildinfo` was removed from the working tree.
