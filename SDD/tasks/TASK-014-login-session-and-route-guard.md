# TASK-014: A user can sign in and is routed by session state

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-011](TASK-011-backend-authentication-and-password-change.md), [TASK-012](TASK-012-guards-csrf-and-forced-change.md), [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-009](TASK-009-shadcn-primitives-and-status-badge.md), [TASK-010](TASK-010-i18n-rtl-and-language-switch.md)
- **Blocked by:** None
- **Sources:** [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-010](../prds/PRD-010-session-persistence-until-logout.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-031](../ARCHITECTURE.md#arch-031)
- **Touches:** `frontend/src/features/auth/`, `frontend/src/shared/stores/session.store.ts`, `frontend/src/app/router.tsx`, `frontend/src/app/pages/`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#18](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/18)

## What
The frontend provides the sign-in screen, restores the session on load, protects authenticated routes, and shows the unauthorized page.

**Out of scope:** the app shell and role-filtered navigation ([TASK-015](TASK-015-app-shell-and-role-navigation.md)), the forced-change screen ([TASK-016](TASK-016-forced-password-change-screen.md)), and user administration ([TASK-017](TASK-017-users-frontend.md)).

## Why
[PRD-006](../prds/PRD-006-login-identifier-and-authentication.md) defines the sign-in experience, [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) requires the session to survive reloads, and [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) requires a "not authorized" message without signing the user out. [TDR-005](../tdrs/TDR-005-zustand.md) and [ARCH-032](../ARCHITECTURE.md#arch-032) make Zustand the client session store, while [ARCH-031](../ARCHITECTURE.md#arch-031) fixes React Router in `app/router.tsx`.

## How
1. Install `react-router` and create `frontend/src/app/router.tsx` with `/login`, a protected `/` placeholder, `/403`, and `*`; add the router provider to the app entry.
2. Create `frontend/src/shared/stores/session.store.ts` with `user`, `status` (`loading`, `authenticated`, `anonymous`), `setSession`, and `clearSession`.
3. Create `frontend/src/features/auth/api/` with `useMe` (boot query), `useLogin`, and `useLogout`; on success update the store, on 401 clear it, and invalidate queries on sign-out.
4. Build `features/auth/pages/LoginPage.tsx` with the shadcn form, email and password fields, Arabic/English labels, inline validation, a generic invalid-credentials message, and a submit loading state; on success route to `/change-password` when `mustChangePassword` is true, otherwise `/`.
5. Add a `ProtectedRoute` in `app/` that waits for the boot query, redirects anonymous users to `/login`, and routes must-change users to `/change-password`.
6. Add `app/pages/UnauthorizedPage.tsx` for 403 with the "not authorized" message and a link back; do not clear the session.
7. Add the `auth` translation namespace and verify a reload restores the user from `/auth/me`.

## Acceptance criteria
- **Given** a valid email and password, **When** the form is submitted, **Then** the user is stored in the session and routed to `/` (or `/change-password` when required).
- **Given** a wrong email or password, **When** the form is submitted, **Then** the generic invalid-credentials message is shown and no user is stored.
- **Given** a signed-in user, **When** the page is reloaded, **Then** `/auth/me` restores the session without showing the login form.
- **Given** no session, **When** a protected route is opened, **Then** the app redirects to `/login`.
- **Given** an authenticated user on `/403`, **When** the page renders, **Then** the "not authorized" message appears and the user remains signed in.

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
| `frontend/src/shared/stores/session.store.ts` | Created | Zustand session store with `user`, `status`, `setSession`, `clearSession` (How step 2; [TDR-005](../tdrs/TDR-005-zustand.md)) |
| `frontend/src/features/auth/types.ts` | Created | `AuthUser`, `LoginCredentials`, and `AuthResponse` API types ([ARCH-019](../ARCHITECTURE.md#arch-019)) |
| `frontend/src/features/auth/api/auth.keys.ts` | Created | Per-feature query keys for `/auth/me` ([ARCH-030](../ARCHITECTURE.md#arch-030)) |
| `frontend/src/features/auth/api/auth.api.ts` | Created | Axios calls for `/auth/me`, `/auth/login`, and `/auth/logout` (How step 3) |
| `frontend/src/features/auth/api/useMe.ts` | Created | Boot query that restores the session and clears it on 401 (How step 3) |
| `frontend/src/features/auth/api/useLogin.ts` | Created | Login mutation that stores the user and caches `/auth/me` (How steps 3-4) |
| `frontend/src/features/auth/api/useLogout.ts` | Created | Logout mutation that clears the store and cached queries (How step 3) |
| `frontend/src/features/auth/pages/LoginPage.tsx` | Created | Localized sign-in form with inline validation, generic invalid-credentials alert, loading state, and post-login routing (How step 4) |
| `frontend/src/features/auth/index.ts` | Created | Public feature surface used by `app/` ([ARCH-010](../ARCHITECTURE.md#arch-010)) |
| `frontend/src/app/ProtectedRoute.tsx` | Created | Boot-wait loader, anonymous redirect to `/login`, and must-change redirect (How step 5) |
| `frontend/src/app/router.tsx` | Created | `/login`, protected `/`, `/403`, `/change-password`, and `*` routes (How step 1) |
| `frontend/src/app/pages/HomePage.tsx` | Created | Protected `/` placeholder showing the signed-in user (How step 1) |
| `frontend/src/app/pages/UnauthorizedPage.tsx` | Created | Localized "not authorized" page that keeps the session (How step 6; [PRD-007](../prds/PRD-007-unauthorized-access-handling.md)) |
| `frontend/src/app/pages/ChangePasswordPendingPage.tsx` | Created | Loop-free `/change-password` target until the real screen arrives in [TASK-016](TASK-016-forced-password-change-screen.md) (How steps 4-5) |
| `frontend/src/main.tsx` | Modified | Mounts `AppRouter` inside the providers instead of the platform placeholder (How step 1) |
| `frontend/src/shared/i18n/locales/ar/auth.json` | Created | Arabic `auth` namespace for login, session, home, 403, and pending change (How step 7) |
| `frontend/src/shared/i18n/locales/en/auth.json` | Created | English `auth` namespace (How step 7) |
| `frontend/src/shared/i18n/index.ts` | Modified | Registers the `auth` namespace alongside `common` (How step 7) |
| `frontend/package.json`, `frontend/yarn.lock` | Modified | Added `react-router@8.5.4` and `zustand@5.1.0` (How steps 1-2) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a valid email and password, When the form is submitted, Then the user is stored in the session and routed to `/` (or `/change-password` when required) | Temporary Playwright harness against the local API + Vite dev server: viewer login reached `/` with `مرحبًا، Viewer Test.`; seeded must-change admin login reached `/change-password` with the pending-change message | Pass |
| 2 | Given a wrong email or password, When the form is submitted, Then the generic invalid-credentials message is shown and no user is stored | Same harness: the alert contained `بيانات الدخول غير صحيحة`, the URL stayed `/login`, no `gw_session` cookie was created, `/auth/me` returned 401, and opening `/` redirected back to `/login` | Pass |
| 3 | Given a signed-in user, When the page is reloaded, Then `/auth/me` restores the session without showing the login form | Same harness: reload kept the home page and user greeting, the login heading was absent, and `/auth/me` returned 200 with the same email | Pass |
| 4 | Given no session, When a protected route is opened, Then the app redirects to `/login` | Same harness: a fresh context opening `/` landed on `/login` with no session cookie | Pass |
| 5 | Given an authenticated user on `/403`, When the page renders, Then the "not authorized" message appears and the user remains signed in | Same harness: `/403` showed `غير مصرح` and `/auth/me` still returned 200 for the same user afterwards | Pass |

Commands run:
- `frontend`: `yarn add react-router zustand` → added `react-router@8.5.4`, `zustand@5.1.0`.
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass, no findings.
- `frontend`: `yarn format:check` → pass after one Prettier write.
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` → `tsc -b && vite build` pass.
- Temporary Playwright harness against the local PostGIS API and Vite dev server → 18/18 checks passed, including the HTTP-only cookie and `document.cookie` checks; the temporary harness, `frontend/dist`, and the temporary viewer row were removed afterwards.

### Deviations
- **Touches were narrower than the How:** the How also required `frontend/src/main.tsx` (app entry, step 1), `frontend/src/app/ProtectedRoute.tsx` (step 5), `frontend/src/features/auth/index.ts` ([ARCH-010](../ARCHITECTURE.md#arch-010)), and `frontend/src/shared/i18n/index.ts` (namespace registration, step 7). Each was changed because the corresponding How step requires it.
- **`zustand` installed:** the How names a session store but not the package; [TDR-005](../tdrs/TDR-005-zustand.md) fixes Zustand as the client-state library, so it was added with `react-router`.
- **Change-password placeholder:** How steps 4-5 route must-change users to `/change-password`, but the real screen is out of scope for [TASK-016](TASK-016-forced-password-change-screen.md). A minimal `ChangePasswordPendingPage` and an `allowMustChangePassword` guard prop keep the redirect loop-free without implementing the form.
- **Login errors:** `401`/`INVALID_CREDENTIALS` shows the required generic invalid-credentials message; other failures show a separate generic retry message. Both are localized.
- **Login title semantics:** the shadcn `CardTitle` renders a `div`, so the login title is an `h1` inside it for a correct page heading.
- **Verification data:** the non-must-change branch used a temporary viewer row (`viewer@example.com`) inserted into the local database and deleted after the run; the seeded admin was only signed in and left unchanged.

### Follow-ups
- [TASK-016](TASK-016-forced-password-change-screen.md) should replace `frontend/src/app/pages/ChangePasswordPendingPage.tsx` with the real forced-change screen and its own guard behavior.
- [TASK-015](TASK-015-app-shell-and-role-navigation.md) should wire the existing `useLogout` hook into the shell sign-out control (sign-out UI is out of scope here).
- Remove the unused Vite demo `frontend/src/App.tsx` and `frontend/src/App.css` when the router/shell work next touches the entry (carried over from [TASK-003](TASK-003-frontend-platform-foundation.md)).
- [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) should turn the temporary login/boot/guard/403 checks into permanent Vitest and Playwright tests.
- The `frontend/index.html` static `lang`/title follow-up from [TASK-010](TASK-010-i18n-rtl-and-language-switch.md) still stands.
- The production bundle is ~743 kB after adding routing; consider route-level code splitting in a later performance task.
