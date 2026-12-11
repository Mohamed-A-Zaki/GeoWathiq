# TASK-036: A non-401 boot failure keeps the signed-in user on the app

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-014](TASK-014-login-session-and-route-guard.md)
- **Blocked by:** None
- **Sources:** [PRD-010](../prds/PRD-010-session-persistence-until-logout.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md)
- **Touches:** `frontend/src/features/auth/api/useMe.ts`, `frontend/src/app/ProtectedRoute.tsx`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#40](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/40)

## What
The boot session check treats only a 401 as signed-out and shows a localized retry state for other `/auth/me` failures instead of dropping a valid session.

**Out of scope:** global handling of 401 responses from feature requests (a later interceptor task), server-side auth changes, and the sign-out UI ([TASK-015](TASK-015-app-shell-and-role-navigation.md)).

## Why
[PRD-010](../prds/PRD-010-session-persistence-until-logout.md) requires an authenticated session to stay active until the user signs out, and [TASK-014](TASK-014-login-session-and-route-guard.md)'s How step 3 clears the session on a 401. `useMe` currently calls `clearSession()` on any error (`isError`) and sets `retry: false`, so a transient 500 or network failure during boot sends a user with a valid cookie to `/login`. Found in the code review of [TASK-014](TASK-014-login-session-and-route-guard.md).

## How
1. In `frontend/src/features/auth/api/useMe.ts`, clear the session only for an `ApiError` with `status === 401` (or code `UNAUTHORIZED`); for any other error leave the store unchanged and let the query expose the error. Remove `retry: false` so the query client default in `frontend/src/shared/lib/query/query-client.ts` applies (no retry on 4xx, one retry on 5xx/network).
2. In `frontend/src/app/ProtectedRoute.tsx`, use the query returned by `useMe()`: keep the existing loading spinner while the query is pending and the store is `loading`; when the boot query fails with a non-401 error, render a localized error state with a Retry button that calls `query.refetch()`; keep the 401 → `/login` and must-change → `/change-password` redirects unchanged.
3. Add `session.error` and `session.retry` keys to `frontend/src/shared/i18n/locales/ar/auth.json` and `frontend/src/shared/i18n/locales/en/auth.json`, used through the existing `auth` namespace.
4. Keep the change inside the auth feature and the route guard; do not add a global axios interceptor.

## Acceptance criteria
- **Given** a valid session and `/auth/me` returning 401, **When** the app boots, **Then** the store becomes anonymous and the app redirects to `/login`.
- **Given** a valid session and `/auth/me` failing with a 500 or a network error, **When** the app boots, **Then** the user is not redirected to `/login` and a localized retry message is shown.
- **Given** the retry message, **When** the user activates Retry and `/auth/me` succeeds, **Then** the boot wait ends, the user is restored, and the protected page renders.
- **Given** the [TASK-014](TASK-014-login-session-and-route-guard.md) acceptance criteria, **When** this fix is verified, **Then** all five still pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Reviewed finding 1 (Should fix, correctness) from the [TASK-014](TASK-014-login-session-and-route-guard.md) review; light planning, no options were offered. The fix restores the How rule "on 401 clear it" and [PRD-010](../prds/PRD-010-session-persistence-until-logout.md).

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/auth/api/useMe.ts` | Modified | Added `isUnauthorizedError`; clear the store only on a 401/`UNAUTHORIZED` boot error and dropped `retry: false` so the query-client default retry applies (How step 1) |
| `frontend/src/features/auth/index.ts` | Modified | Exported `isUnauthorizedError` through the feature's public surface ([ARCH-010](../ARCHITECTURE.md#arch-010)) |
| `frontend/src/app/ProtectedRoute.tsx` | Modified | Kept the loading spinner, added a localized retry error state for non-401 boot failures, left the 401 → `/login` and must-change → `/change-password` redirects unchanged (How step 2) |
| `frontend/src/shared/i18n/locales/en/auth.json` | Modified | Added `session.error` and `session.retry` (How step 3) |
| `frontend/src/shared/i18n/locales/ar/auth.json` | Modified | Added the Arabic `session.error` and `session.retry` (How step 3) |
| `frontend/src/app/ProtectedRoute.test.tsx` | Created | Colocated Vitest/RTL tests for the boot 401, 500, network, and retry-success paths ([ARCH-033](../ARCHITECTURE.md#arch-033), [TDR-020](../tdrs/TDR-020-testing-strategy.md)) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a valid session and `/auth/me` returning 401, When the app boots, Then the store becomes anonymous and the app redirects to `/login` | `ProtectedRoute.test.tsx > clears the session and redirects to /login on a 401` | Pass |
| 2 | Given a valid session and `/auth/me` failing with a 500 or a network error, When the app boots, Then the user is not redirected to `/login` and a localized retry message is shown | `ProtectedRoute.test.tsx > keeps the session and offers a retry on a 500 error` and `... on a network error` | Pass |
| 3 | Given the retry message, When the user activates Retry and `/auth/me` succeeds, Then the boot wait ends, the user is restored, and the protected page renders | `ProtectedRoute.test.tsx > restores the user and renders the page after Retry succeeds` | Pass |
| 4 | Given the [TASK-014](TASK-014-login-session-and-route-guard.md) acceptance criteria, When this fix is verified, Then all five still pass | `yarn test` (7/7: 3 `LoginPage` + 4 `ProtectedRoute`), `yarn typecheck`, `yarn lint`, `yarn build`; the diff does not touch the login success flow or the `/403` page, only boot error handling | Pass |

Commands run:
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass, no findings.
- `frontend`: `yarn format:check` → pass after Prettier rewrote the two changed files.
- `frontend`: `yarn test` → 2 files, 7 tests passed.
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` → `tsc -b && vite build` pass (existing ~500 kB chunk-size warning only).

### Deviations
- **Touches were narrower than the change:** `frontend/src/features/auth/index.ts` was added so `app/` reaches `isUnauthorizedError` through the feature's public surface instead of a deep import ([ARCH-010](../ARCHITECTURE.md#arch-010)).
- **New test file:** `frontend/src/app/ProtectedRoute.test.tsx` was added (not listed in Touches) to prove the acceptance criteria, as [TDR-020](../tdrs/TDR-020-testing-strategy.md) and [ARCH-033](../ARCHITECTURE.md#arch-033) require colocated frontend tests.

### Follow-ups
- None.

