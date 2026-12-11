# TASK-002: The backend exposes a validated, documented platform surface

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-normalize-layout-and-nestjs.md)
- **Blocked by:** None
- **Sources:** [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-007](../tdrs/TDR-007-nestjs-v12.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [ARCH-005](../ARCHITECTURE.md#arch-005), [ARCH-009](../ARCHITECTURE.md#arch-009), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-028](../ARCHITECTURE.md#arch-028)
- **Touches:** `backend/src/main.ts`, `backend/src/app.module.ts`, `backend/src/config/`, `backend/src/common/filters/`, `backend/src/common/interceptors/`, `backend/src/health/`, `backend/test/`
- **Thread:** backend-platform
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
