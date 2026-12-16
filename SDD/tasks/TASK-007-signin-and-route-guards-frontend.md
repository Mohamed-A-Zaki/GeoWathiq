# TASK-007: Implement the sign-in page, session query, protected routing, and localized not-authorized view

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md)
- **Blocked by:** Q1 task-planning approval not recorded; Product Design / linked DS visual approval not recorded; dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-039](../ARCHITECTURE.md#arch-039), [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039)
- **Touches:** frontend/src/features/auth, frontend/src/app/router.tsx, frontend/src/app/guards, frontend/src/shared/i18n/locales/ar/auth.json, frontend/src/shared/i18n/locales/en/auth.json
- **Thread:** None

## What

Create the sign-in screen, auth query hooks, route guards, and router skeleton so protected routes require an active session and admin routes show a localized not-authorized view to Viewers.

**Out of scope:** Feature page implementations and their own route manifests ([TASK-016](TASK-016-asset-form-frontend.md), [TASK-019](TASK-019-map-page-filters-details.md), [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-027](TASK-027-dashboard-home-frontend.md)) and account management APIs or screens ([TASK-009](TASK-009-accounts-administration-backend.md), [TASK-020](TASK-020-accounts-administration-frontend.md)).

## Why

[PRD-006](../prds/PRD-006-username-and-authentication.md) and [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) define username sign-in and unauthorized handling, [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) requires bilingual UI, and [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) removes email and forced-password-change visuals from sign-in. [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) sessions are HttpOnly cookies, so the frontend determines authentication only through `GET /auth/me`; [ARCH-031](../ARCHITECTURE.md#arch-031) requires route guards without treating UI hiding as security.

## How

1. Create auth API functions and TanStack Query hooks in `frontend/src/features/auth/` for `POST /auth/sign-in`, `GET /auth/me`, and `POST /auth/sign-out` using the shared axios client and key `['auth','me']`; map 401 to unauthenticated state and invalid credentials to a single generic error code.
2. Build `SignInPage` for `/login` with username and password fields, Arabic default RTL plus language switch, no email field, no self-registration or recovery links, client validation matching username and password limits, localized generic error, busy state, and redirect to `/` on success.
3. Create `RequireAuth` and `RequireRole` guards in `frontend/src/app/guards/`: while session loads show a loading state, redirect unauthenticated users to `/login`, and render `NotAuthorizedPage` for authenticated Viewers on admin routes without signing them out, with navigation back to allowed pages.
4. Create `frontend/src/app/router.tsx` with `/login`, `/unauthorized`, and a protected layout route rendering `AppShell` from [TASK-006](TASK-006-bilingual-app-shell-rtl.md) with `<Outlet/>`; auto-discover feature route manifests via `import.meta.glob('../features/*/routes*.{ts,tsx}', { eager: true })` so each feature task owns its route file without editing `router.tsx`, apply `RequireRole` metadata from manifests, and render a localized protected fallback page for unmatched or not-yet-implemented paths (including `/` before [TASK-027](TASK-027-dashboard-home-frontend.md) adds the dashboard manifest).
5. Clear query cache and auth state on sign-out and redirect to `/login`; keep password values out of logs and never prefill them; add Vitest/RTL tests for session restore, successful sign-in redirect, generic error, unauthenticated redirect, route-manifest discovery and role metadata enforcement, Viewer not-authorized view on an admin route, unknown protected fallback, sign-out redirect and cache clearing, and Arabic/English labels.

## Acceptance criteria

- **Given** an unauthenticated user requests a protected path, **When** the guard resolves, **Then** the browser redirects to `/login` and no protected content renders.
- **Given** valid username and password, **When** sign-in succeeds, **Then** the session query loads `me` and the user is routed to `/` inside the authenticated shell (showing the protected fallback until [TASK-027](TASK-027-dashboard-home-frontend.md) registers the index dashboard manifest).
- **Given** invalid credentials, **When** sign-in fails, **Then** one generic localized error appears regardless of whether the username exists, and the password field is not prefilled.
- **Given** an authenticated Viewer, **When** visiting `/categories` or `/accounts`, **Then** the localized not-authorized view renders, the user remains signed in, and navigation shows no admin entries.
- **Given** a saved language preference, **When** the sign-in page loads, **Then** the selected language and its text direction apply.
- **Given** an authenticated user, **When** sign-out is triggered, **Then** `POST /auth/sign-out` runs, cached private queries are cleared, and the app redirects to `/login`.
- **Given** the frontend codebase, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Product Design visual approval not recorded: the linked design-system decisions remain `Not approved` until the client records written visual approval ([product-design/README.md](../product-design/README.md)).
- Dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-007 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-007 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
