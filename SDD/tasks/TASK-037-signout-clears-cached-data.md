# TASK-037: Sign-out clears all cached server data

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-014](TASK-014-login-session-and-route-guard.md)
- **Blocked by:** None
- **Sources:** [PRD-010](../prds/PRD-010-session-persistence-until-logout.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md)
- **Touches:** `frontend/src/features/auth/api/useLogout.ts`
- **Thread:** None
- **Issue:** [#41](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/41)

## What
Sign-out removes every cached server query so a later account cannot read data cached for the previous one.

**Out of scope:** the sign-out control and navigation to `/login` ([TASK-015](TASK-015-app-shell-and-role-navigation.md)), and server-side session revocation ([TASK-011](TASK-011-backend-authentication-and-password-change.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md)).

## Why
[PRD-010](../prds/PRD-010-session-persistence-until-logout.md) covers sign-out on shared devices, and [TASK-014](TASK-014-login-session-and-route-guard.md)'s How step 3 requires invalidating queries on sign-out. `useLogout` currently removes only `['auth', …]`, so caches created by other features (for example a users or assets list, default `staleTime` 30 s) survive sign-out and can render the previous account's data to the next account on the same browser. Found in the code review of [TASK-014](TASK-014-login-session-and-route-guard.md).

## How
1. In `frontend/src/features/auth/api/useLogout.ts`, keep `clearSession()` and replace `queryClient.removeQueries({ queryKey: authKeys.all })` with `queryClient.clear()` (or `queryClient.removeQueries()` with no key) so every cached query is dropped.
2. Remove the `authKeys` import if it becomes unused; keep the mutation signature and the hook's export unchanged.
3. Do not add navigation or UI here; [TASK-015](TASK-015-app-shell-and-role-navigation.md) wires the sign-out control.

## Acceptance criteria
- **Given** cached queries from a previous signed-in user, **When** the logout mutation succeeds, **Then** `queryClient.getQueryCache().getAll()` is empty.
- **Given** a successful sign-out, **When** the session store is read, **Then** `user` is null and `status` is `anonymous`.
- **Given** the [TASK-014](TASK-014-login-session-and-route-guard.md) login, boot, guard, and 403 checks, **When** re-verified, **Then** they still pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Reviewed finding 2 (Should fix, security) from the [TASK-014](TASK-014-login-session-and-route-guard.md) review; light planning, no options were offered.

## Spec changes
None.
