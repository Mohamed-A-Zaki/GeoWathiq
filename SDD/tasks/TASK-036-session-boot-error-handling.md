# TASK-036: A non-401 boot failure keeps the signed-in user on the app

- **Status:** Ready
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
