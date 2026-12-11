# TASK-016: A must-change user is confined to the password change screen

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-011](TASK-011-backend-authentication-and-password-change.md), [TASK-014](TASK-014-login-session-and-route-guard.md), [TASK-015](TASK-015-app-shell-and-role-navigation.md)
- **Blocked by:** None
- **Sources:** [PRD-035](../prds/PRD-035-forced-initial-password-change.md), [ARCH-029](../ARCHITECTURE.md#arch-029), [DS-016](../design-system/README.md#ds-016)
- **Touches:** `frontend/src/features/auth/pages/ChangePasswordPage.tsx`, `frontend/src/features/auth/api/`, `frontend/src/app/router.tsx`, `frontend/src/shared/stores/session.store.ts`, `frontend/src/shared/i18n/locales/`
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/auth/pages/ChangePasswordPage.tsx` | Created | Forced-change screen: shadcn form, inline validation, mapped server errors, submit loading, sign-out (How steps 2, 4, 5) |
| `frontend/src/features/auth/api/auth.api.ts` | Modified | Added `changePassword` calling `PATCH /auth/password` (How step 3) |
| `frontend/src/features/auth/api/useChangePassword.ts` | Created | TanStack mutation that stores the returned user and refreshes `auth/me` (How step 3) |
| `frontend/src/features/auth/types.ts` | Modified | Added `ChangePasswordPayload` (new password + confirmation) |
| `frontend/src/features/auth/index.ts` | Modified | Exported the page, the mutation, and the payload type through the feature's public surface ([ARCH-006](../ARCHITECTURE.md#arch-006)) |
| `frontend/src/app/router.tsx` | Modified | `/change-password` renders the real page behind a guard that sends users without the flag to `/` (How step 1) |
| `frontend/src/shared/i18n/locales/en/auth.json` | Modified | English change-password labels, validation, and error strings (How step 4) |
| `frontend/src/shared/i18n/locales/ar/auth.json` | Modified | Arabic change-password labels, validation, and error strings (How step 4; [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)) |
| `frontend/src/app/pages/ChangePasswordPendingPage.tsx` | Deleted | [TASK-015](TASK-015-app-shell-and-role-navigation.md) placeholder superseded by the real screen; its route now uses `ChangePasswordPage` |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the seeded admin signing in, When authentication succeeds, Then the app routes to `/change-password` and no other protected page is reachable | Temporary Playwright harness against the running API + Vite dev server: login reached `/change-password` with two password fields; `/`, `/users`, and `/403` each redirected back to `/change-password` | Pass |
| 2 | Given an empty password, one equal to the current password, or a mismatched confirmation, When submitted, Then the matching inline error is shown and no request succeeds | Same harness: empty submit showed the required error and sent no PATCH; current-password submit showed the unchanged error after exactly one PATCH that returned 400; mismatch showed the confirmation error and sent no new PATCH | Pass |
| 3 | Given a valid new password, When submitted, Then the session flag is cleared and the app routes to `/` with normal navigation | Same harness: submit redirected to `/`, the app shell navigation rendered, and the change form disappeared | Pass |
| 4 | Given the admin signs out before changing, When they sign in again, Then the forced-change screen returns | Same harness: header sign-out reached `/login`; signing in again returned to `/change-password` | Pass |
| 5 | Given a user without the flag, When they open `/change-password`, Then they are redirected to `/` | Same harness, after a successful change cleared the flag: opening `/change-password` redirected to `/` | Pass |

Commands run:
- `frontend`: `yarn format` → formatted the new/changed files.
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass.
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` → pass (existing >500 kB chunk warning remains).
- Temporary Playwright harness (`chromium` via `playwright-core`, headless Chrome) against the running backend and the Vite dev server → all 17 checks passed, including the five criteria above.
- The seeded admin row (`password_hash`, `must_change_password`) was snapshotted before the run and restored afterwards; the deployment password `ChangeMe!2026` and `must_change_password = true` were confirmed again by a login call.

### Deviations
- **Touches extended to i18n locales (user-approved):** How step 4 requires messages in the active language, so `frontend/src/shared/i18n/locales/` was added to Touches and the `auth` namespace strings were added in both locales.
- **Placeholder page removed:** the [TASK-015](TASK-015-app-shell-and-role-navigation.md) `ChangePasswordPendingPage.tsx` was deleted because its comment named TASK-016 as its replacement; the route now renders the feature page.
- **Route guard kept in the app layer:** the "user without the flag is sent to `/`" check lives in `router.tsx` as `ChangePasswordRoute`, keeping route-guard logic out of the feature page ([ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-031](../ARCHITECTURE.md#arch-031)).
- **Same-as-current is server-checked:** the client cannot know the current password, so empty and mismatch are validated in the form while `PASSWORD_UNCHANGED` is mapped from the server response to the new-password field. No password strength meter is shown ([PRD-035](../prds/PRD-035-forced-initial-password-change.md)).
- **Password inputs follow page direction:** no forced `dir="ltr"` was added, matching the direction rule that [TASK-045](TASK-045-login-password-field-direction.md) applies to the login field.

### Follow-ups
- [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) adds the frontend test foundations and auth smoke; this screen currently has no colocated automated test, only the temporary harness above.
- [TASK-037](TASK-037-signout-clears-cached-data.md) still needs the full cache clear on sign-out; the change screen reuses the existing `useLogout`.
