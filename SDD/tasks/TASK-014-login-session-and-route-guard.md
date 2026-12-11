# TASK-014: A user can sign in and is routed by session state

- **Status:** Ready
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
