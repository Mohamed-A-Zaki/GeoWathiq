# TASK-016: A must-change user is confined to the password change screen

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-011](TASK-011-backend-authentication-and-password-change.md), [TASK-014](TASK-014-login-session-and-route-guard.md), [TASK-015](TASK-015-app-shell-and-role-navigation.md)
- **Blocked by:** None
- **Sources:** [PRD-035](../prds/PRD-035-forced-initial-password-change.md), [ARCH-029](../ARCHITECTURE.md#arch-029), [DS-016](../design-system/README.md#ds-016)
- **Touches:** `frontend/src/features/auth/pages/ChangePasswordPage.tsx`, `frontend/src/features/auth/api/`, `frontend/src/app/router.tsx`, `frontend/src/shared/stores/session.store.ts`
- **Thread:** None
- **Issue:** [#20](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/20)

## What
A user flagged for a forced password change sees only the change screen until a valid new password is accepted.

**Out of scope:** the server-side blocking rules ([TASK-012](TASK-012-guards-csrf-and-forced-change.md)) and admin-initiated password resets ([TASK-017](TASK-017-users-frontend.md)).

## Why
[PRD-035](../prds/PRD-035-forced-initial-password-change.md) requires the seeded admin to replace the deployment password before using anything else, and [ARCH-029](../ARCHITECTURE.md#arch-029) places the client-side route guard alongside the server enforcement. Without this task the admin would see a blocked app with no way to comply.

## How
1. Add `/change-password` to the router inside the protected area and route must-change users there from the guard; if a user without the flag opens it, redirect to `/`.
2. Build `features/auth/pages/ChangePasswordPage.tsx` with the shadcn form: new password, confirmation, inline validation (non-empty, different from current, matching confirmation), submit loading, and a sign-out action.
3. Add the `useChangePassword` mutation calling `PATCH /auth/password`; on success update `mustChangePassword` to false in the session store and route to `/`.
4. Show the server error codes for same-as-current and validation messages in the active language; do not show a password strength meter.
5. Verify the screen is the only reachable page while the flag is true, and that signing out and back in returns to it.

## Acceptance criteria
- **Given** the seeded admin signing in with the deployment password, **When** authentication succeeds, **Then** the app routes to `/change-password` and no other protected page is reachable.
- **Given** an empty password, a password equal to the current one, or a mismatched confirmation, **When** the form is submitted, **Then** the matching inline error is shown and no request succeeds.
- **Given** a valid new password, **When** the form is submitted, **Then** the session flag is cleared and the app routes to `/` with normal navigation.
- **Given** the admin signs out before changing, **When** they sign in again, **Then** the forced-change screen returns.
- **Given** a user without the flag, **When** they open `/change-password`, **Then** they are redirected to `/`.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
