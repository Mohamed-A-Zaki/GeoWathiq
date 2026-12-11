# TASK-037: Sign-out clears all cached server data

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/auth/api/useLogout.ts` | Modified | `onSuccess` now calls `queryClient.clear()` instead of removing only `authKeys.all`, and the unused `authKeys` import was removed; the mutation signature and hook export are unchanged (How steps 1-2) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given cached queries from a previous signed-in user, When the logout mutation succeeds, Then `queryClient.getQueryCache().getAll()` is empty | Temporary Playwright harness page rendering `useLogout` inside a `QueryClientProvider` (no `ProtectedRoute`/`useMe` observer), signed in through the API, seeded `['auth','me']`, `['assets']`, and `['asset-categories']`, then awaited `mutateAsync()`: after keys were `[]` | Pass |
| 2 | Given a successful sign-out, When the session store is read, Then `user` is null and `status` is `anonymous` | Same harness result: `user: null`, `status: "anonymous"` | Pass |
| 3 | Given the [TASK-014](TASK-014-login-session-and-route-guard.md) login, boot, guard, and 403 checks, When re-verified, Then they still pass | Temporary Playwright harness: viewer login reached `/` and `/auth/me` 200; a must-change user reached `/change-password`; wrong password stayed on `/login` with the generic message and `/auth/me` 401; reload restored the session; anonymous `/` redirected to `/login`; `/403` showed "Not authorized" with `/auth/me` still 200. App-level sign-out through the shell also left no `assets`/`asset-categories` cache entries | Pass |

Commands run:
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass, no findings.
- `frontend`: `yarn prettier --check src/features/auth/api/useLogout.ts` → pass.
- `frontend`: `yarn format:check` → fails only on five files owned by other in-flight threads (`LoginPage.test.tsx`, `CategoriesTable.tsx`, `CategoryDialog.tsx`, `errorMessages.ts`, `CategoriesPage.tsx`); the changed file passes Prettier.
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` → `tsc -b && vite build` pass (892.64 kB bundle warning only).
- Temporary Playwright harness against the local PostGIS API and Vite dev server → 18/18 checks passed; the harness pages, temporary `task037-*` accounts, and servers were removed afterwards.

### Deviations
- **AC1 is verified at the hook level:** in the running app a sign-out also unmounts `ProtectedRoute`, whose still-mounted `useMe` observer refetches `/auth/me` after `queryClient.clear()` and re-creates a single errored `['auth','me']` entry (401). That entry is anonymous and holds no previous-account data, so the security intent is met and the hook itself empties the cache at the moment the mutation succeeds, as the How specifies.
- **Isolation from concurrent threads:** a temporary viewer and must-change account were created for the harness instead of the shared seeded admin, because another thread changed the admin row during the run. Both temporary accounts were deleted afterwards.

### Follow-ups
- If a later task needs the cache literally empty after navigation (not just at mutation success), address the unmounting boot observer refetch (for example by navigating before clearing or by removing the boot observer), which is outside TASK-037's single-file scope.
