# TASK-003: The frontend has a configured API client and server-state layer

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-normalize-layout-and-nestjs.md)
- **Blocked by:** None
- **Sources:** [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-030](../ARCHITECTURE.md#arch-030)
- **Touches:** `frontend/src/shared/config/`, `frontend/src/shared/lib/api/`, `frontend/src/shared/lib/query/`, `frontend/src/shared/types/`, `frontend/src/app/providers.tsx`, `frontend/src/main.tsx`
- **Thread:** None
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/shared/config/env.ts` | Created | Reads `VITE_API_URL`, dev default, production guard, typed config object (How step 1) |
| `frontend/src/shared/config/env.d.ts` | Created | Types `VITE_API_URL` on `import.meta.env` (How step 1) |
| `frontend/src/shared/lib/api/client.ts` | Created | Axios instance with base URL, credentials, JSON headers, envelope-error interceptor (How step 2) |
| `frontend/src/shared/lib/query/query-client.ts` | Created | Shared `QueryClient` with stale time and 4xx/5xx retry rules (How step 3) |
| `frontend/src/app/providers.tsx` | Created | `QueryClientProvider` composition root (How step 3) |
| `frontend/src/shared/types/api.ts` | Created | Error envelope, pagination, and typed `ApiError` (How steps 2 and 5) |
| `frontend/src/main.tsx` | Modified | Replaced the Vite demo entry with a placeholder that mounts the providers and API client (How step 4) |
| `frontend/package.json` | Modified | Added `axios` and `@tanstack/react-query` dependencies |
| `frontend/yarn.lock` | Modified | Lockfile for the new dependencies |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a configured `VITE_API_URL`, When the app builds, Then the value is used as the Axios base URL and no secret is embedded | `$env:VITE_API_URL='https://api.example.test/api/v1'; yarn build`; the configured URL is present in `dist/assets/index-*.js` and only public config is referenced | Pass |
| 2 | Given the app running, When a request is made, Then it includes credentials so the HTTP-only session cookie is sent | Temporary Vite SSR script: `apiClient.defaults.withCredentials === true`; built bundle also contains `withCredentials` | Pass |
| 3 | Given a backend error envelope, When a request fails, Then the interceptor exposes `code`, `message`, and optional `details` | Temporary Vite SSR script with a mock adapter returning `{ error: { code, message, details } }`: `ApiError` has the same code, message, details, and HTTP status; a network failure yields `NETWORK_ERROR` | Pass |
| 4 | Given a mounted app, When a component uses TanStack Query, Then the shared `QueryClient` is available | Temporary Vite SSR script renders a `useQueryClient()` probe inside `AppProviders`; the probe resolves the shared client; retry/stale-time defaults asserted | Pass |

Commands run:
- `frontend`: `yarn add axios @tanstack/react-query` → `axios@1.22.0`, `@tanstack/react-query@5.108.7`, lockfile saved
- `frontend`: `yarn lint` → pass (no errors)
- `frontend`: `yarn build` (no env) → `tsc -b && vite build` pass; production missing-env guard present in the bundle
- `frontend`: `$env:VITE_API_URL='https://api.example.test/api/v1'; yarn build` → pass; configured URL found in the built bundle
- `frontend`: temporary `node verify-task-003.mjs` (Vite SSR load of the modules) → 16/16 checks passed; script removed after verification
- Generated `frontend/dist` removed after verification

### Deviations
- `placeholder` in `main.tsx` is exported: the untuned `react-refresh/only-export-components` ESLint rule rejects a component in a file with no exports. The placeholder is temporary and is replaced in [TASK-014](TASK-014-login-session-and-route-guard.md).
- The pagination shape is `{ items, total, page, pageSize }` because that is the contract defined by [TASK-023](TASK-023-asset-search-filter-and-map-feed.md) (How step 2); no approved spec fixes a different shape.
- Added `env.d.ts` inside `shared/config/` (within `Touches`) to type `VITE_API_URL` without changing the scaffold tsconfig.
- Used the latest stable library versions at install time (`axios@1.22.0`, `@tanstack/react-query@5.108.7`), per [TDR-002](../tdrs/TDR-002-react-vite-spa.md).

### Follow-ups
- `frontend/index.html` still sets `<title>front-end</title>`; the product title should be set with the design-system work ([TASK-008](TASK-008-design-tokens-theme-and-fonts.md)).
- The Vite demo `frontend/src/App.tsx` and `frontend/src/App.css` are now unused; remove them when the router and shell replace the placeholder ([TASK-014](TASK-014-login-session-and-route-guard.md), [TASK-015](TASK-015-app-shell-and-role-navigation.md)).
- No automated frontend test runner exists yet; the interceptor and query-client checks were run with a temporary Vite SSR script. [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) adds Vitest, after which these checks can become permanent unit tests.
