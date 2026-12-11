# TASK-003: The frontend has a configured API client and server-state layer

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-normalize-layout-and-nestjs.md)
- **Blocked by:** None
- **Sources:** [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-030](../ARCHITECTURE.md#arch-030)
- **Touches:** `frontend/src/shared/config/`, `frontend/src/shared/lib/api/`, `frontend/src/shared/lib/query/`, `frontend/src/shared/types/`, `frontend/src/app/providers.tsx`, `frontend/src/main.tsx`
- **Thread:** frontend-platform
- **Issue:** [#7](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/7)

## What
The frontend starts with a validated environment, an Axios client that sends the session cookie and understands the error envelope, and a TanStack Query provider for server state.

**Out of scope:** routing ([TASK-014](TASK-014-login-session-and-route-guard.md)), the app shell ([TASK-015](TASK-015-app-shell-and-role-navigation.md)), authentication screens ([TASK-014](TASK-014-login-session-and-route-guard.md)), and feature query hooks (their feature tasks).

## Why
[TDR-006](../tdrs/TDR-006-tanstack-query.md) chose TanStack Query for server state, and [ARCH-030](../ARCHITECTURE.md#arch-030) places Axios in `shared/lib/api` with per-feature query keys. [ARCH-027](../ARCHITECTURE.md#arch-027) requires one config module per app. Without this foundation every feature would create its own client and inconsistently handle errors or credentials.

## How
1. Add `frontend/src/shared/config/env.ts` that reads `VITE_API_URL` (default `http://localhost:3000/api/v1`), fails clearly when it is missing in production builds, and exports a typed config object.
2. Add `frontend/src/shared/lib/api/client.ts` with an Axios instance using `baseURL`, `withCredentials: true`, JSON headers, and an interceptor that normalizes `{ error: { code, message, details } }` into a typed `ApiError`.
3. Add `frontend/src/shared/lib/query/query-client.ts` with a `QueryClient` (no retry on 4xx, one retry on network/5xx, sensible stale time) and `frontend/src/app/providers.tsx` wrapping the app in `QueryClientProvider`.
4. Replace the Vite demo entry in `frontend/src/main.tsx` with a minimal GeoWathiq placeholder that proves the providers load; [TASK-014](TASK-014-login-session-and-route-guard.md) replaces it with the router.
5. Add `frontend/src/shared/types/api.ts` for the envelope, pagination, and error types used by all features.

## Acceptance criteria
- **Given** a configured `VITE_API_URL`, **When** the app builds, **Then** the value is used as the Axios base URL and no secret is embedded in the bundle.
- **Given** the app running, **When** a request is made, **Then** it includes credentials so the HTTP-only session cookie is sent.
- **Given** a backend error envelope, **When** a request fails, **Then** the interceptor exposes `code`, `message`, and optional `details` to the caller.
- **Given** a mounted app, **When** a component uses TanStack Query, **Then** the shared `QueryClient` is available.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
