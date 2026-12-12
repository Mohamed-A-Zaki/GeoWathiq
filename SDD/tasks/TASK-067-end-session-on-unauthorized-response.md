# TASK-067: End the SPA session on a 401 response

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-014](TASK-014-login-session-and-route-guard.md), [TASK-036](TASK-036-session-boot-error-handling.md), [TASK-037](TASK-037-signout-clears-cached-data.md)
- **Blocked by:** None
- **Sources:** [PRD-010](../prds/PRD-010-session-persistence-until-logout.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-032](../ARCHITECTURE.md#arch-032)
- **Touches:** `frontend/src/shared/lib/api/client.ts`, `frontend/src/shared/lib/api/client.test.ts`
- **Thread:** None
- **Issue:** [#73](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/73)

## What
A signed-in user whose account is no longer authorized is sent to sign-in on the next data request, with no cached server data left in the SPA.

**Out of scope:** server-side token revocation ([TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) keeps stateless expiry), restoring the intended route after login, and login throttling.

## Why
The [FEAT-001](../features/FEAT-001-foundation-access.md) review found [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) AC 3 unmet: the response interceptor in `client.ts:48-51` only rejects a 401, and the only client-side `clearSession` calls are the boot query and sign-out. A deleted account therefore keeps its authenticated store and every cached TanStack Query result, and `useMe` keeps `staleTime: Infinity`, so protected pages stay rendered with stale data until a reload. [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) also requires unauthenticated users to be sent to sign-in.

## How
1. In `frontend/src/shared/lib/api/client.ts`, import `useSessionStore` from `../../stores/session.store` and `queryClient` from `../query/query-client`; both are shared modules, so this keeps [ARCH-008](../ARCHITECTURE.md#arch-008) intact and adds no feature import.
2. Extract the response-error callback into an exported `handleResponseError(error: AxiosError)` used by `apiClient.interceptors.response.use`.
3. Treat a `401` as a session-ending response unless the request URL is `/auth/login` (compare `error.config?.url`; the login failure must stay on the form). On a session-ending response call `useSessionStore.getState().clearSession()` and `queryClient.clear()` before rejecting with the existing `toApiError(error)` mapping.
4. Add `frontend/src/shared/lib/api/client.test.ts`: build minimal `AxiosError` fixtures, reset the session store, and spy on `queryClient.clear`.
   - Data request 401: the promise rejects with `ApiError`, the store becomes `anonymous`, and `queryClient.clear` runs once.
   - `POST /auth/login` 401: the store keeps its authenticated user and `queryClient.clear` does not run.
   - 500 or network error: no session or cache change (the [TASK-036](TASK-036-session-boot-error-handling.md) behaviour).
5. Run `yarn typecheck`, `yarn lint`, `yarn test`, and `yarn build` in `frontend/`.

## Acceptance criteria
- **Given** a signed-in user on an admin page, **When** an authenticated data request returns 401 (for example because the account was deleted), **Then** `clearSession` runs, the TanStack Query cache is emptied, and the route guard renders `/login`.
- **Given** the login form, **When** `POST /auth/login` returns 401 for wrong credentials, **Then** the session store and query cache are not cleared and the credential error remains on the form.
- **Given** a 500 or network failure, **When** the response interceptor runs, **Then** no session or cache clearing happens.
- **Given** the [TASK-014](TASK-014-login-session-and-route-guard.md), [TASK-036](TASK-036-session-boot-error-handling.md), and [TASK-037](TASK-037-signout-clears-cached-data.md) acceptance scenarios, **When** the frontend suite runs, **Then** they still pass.
- **Given** the frontend, **When** `yarn typecheck`, `yarn lint`, `yarn test`, and `yarn build` execute, **Then** they pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should a 401 from a data request end the client session?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Central response interceptor clears the session store and the query cache, excluding `/auth/login` | ✅ | ✅ |
| B | React only to query-cache errors, leaving mutations uncovered | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/lib/api/client.ts | Modified | Response interceptor ends the session and clears the query cache on a non-login 401 (How steps 1-3) |
| frontend/src/shared/lib/api/client.test.ts | Created | Regression coverage for data-request 401, login 401, and non-401 failure (How step 4) |
| SDD/tasks/TASK-067-end-session-on-unauthorized-response.md | Updated | Status and this record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a signed-in user on an admin page, when an authenticated data request returns 401, then the session clears, the query cache empties, and the guard renders /login | client.test.ts > ends the session and clears cached data on a data-request 401; ProtectedRoute.test.tsx > clears the session and redirects to /login on a 401 | Pass |
| 2 | Given the login form, when /auth/login returns 401, then the session and cache are kept | client.test.ts > keeps the session on a login 401 | Pass |
| 3 | Given a 500 or network failure, when the interceptor runs, then nothing is cleared | client.test.ts > keeps the session on a non-401 failure | Pass |
| 4 | Given the [TASK-014](TASK-014-login-session-and-route-guard.md), [TASK-036](TASK-036-session-boot-error-handling.md), and [TASK-037](TASK-037-signout-clears-cached-data.md) scenarios, when the frontend suite runs, then they still pass | yarn test -> 17 files, 100 tests passed | Pass |
| 5 | Given the frontend, when typecheck, lint, test, and build run, then they pass | Commands below | Pass |

Commands run: `yarn typecheck` -> pass; `yarn lint` -> pass; `yarn test` -> 17 files, 100 tests passed; `yarn build` -> pass (chunk-size warning only).

### Deviations
- None.

### Follow-ups
- None.