# TASK-007: Implement the sign-in page, session query, protected routing, and localized not-authorized view

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-039](../ARCHITECTURE.md#arch-039), [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/auth, frontend/src/app/router.tsx, frontend/src/app/guards, frontend/src/shared/i18n/locales/ar/auth.json, frontend/src/shared/i18n/locales/en/auth.json
- **Thread:** None
- **Issue:** [#113](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/113)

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

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-007 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-17
- **Finished:** 2026-12-17
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/auth/types.ts | Modified | Replaced v1 auth/change-password types with v2 `AuthUser` (`SessionUser`), `SignInCredentials` (`username`, `password`), and `SignInResponse` (`{ user }`) (How 1, 2). |
| frontend/src/features/auth/api/auth.api.ts | Modified | v2 API functions: `fetchMe` (`GET /auth/me`, flat user), `signIn` (`POST /auth/sign-in`, normalizes every 401 to generic `INVALID_CREDENTIALS`), `signOut` (`POST /auth/sign-out`); removed v1 login/logout/change-password calls (How 1, 2, 5). |
| frontend/src/features/auth/api/useMe.ts | Modified | Session query on key `['auth', 'me']`, sets the session user on success and clears it on an auth 401; `isUnauthorizedError` leaves other failures (500/network) retryable without signing out (How 1, 3; [PRD-010](../prds/PRD-010-session-duration.md)). |
| frontend/src/features/auth/api/useSignIn.ts | Created | Sign-in mutation storing the returned user and removing the `['auth', 'me']` cache so the protected shell loads the authoritative `me` query after redirect (How 1, 2). |
| frontend/src/features/auth/api/useSignOut.ts | Created | Sign-out mutation calling `POST /auth/sign-out`, clearing the session store, and clearing the whole query cache (How 5). |
| frontend/src/features/auth/api/auth.api.test.ts | Created | Tests request methods/paths (`POST /auth/sign-in`, `GET /auth/me` flat, `POST /auth/sign-out`, 401 normalization) through the shared axios client adapter (How 1, 5). |
| frontend/src/features/auth/pages/SignInPage.tsx | Created | Username/password sign-in card (max 420 px on `surface-subtle`) with Arabic default RTL, canonical `LanguageSwitch`, shared username/password validation limits, localized single generic credential error, rate-limit/generic errors, busy state, password reset on failure, username trim (password never trimmed), no email field or self-service links, redirect to `/` on success (How 2, 5; [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027)). |
| frontend/src/features/auth/pages/SignInPage.test.tsx | Created | RTL/English sign-in tests: labels and no email/recovery links, required/limit validation, identical generic error for unknown username and wrong password, password cleared, generic/rate-limit errors, busy state, session store update and redirect, language switch persistence and saved preference (How 2, 5; AC2, AC3, AC5). |
| frontend/src/features/auth/pages/LoginPage.tsx, LoginPage.test.tsx, ChangePasswordPage.tsx | Deleted | Retired v1 email login and forced-change-password screens replaced by v2 username sign-in (approved v1-to-v2 reconciliation). |
| frontend/src/features/auth/api/useLogin.ts, useLogout.ts, useChangePassword.ts | Deleted | Retired v1 hooks superseded by `useSignIn` / `useSignOut` (approved v1-to-v2 reconciliation). |
| frontend/src/features/auth/index.ts | Modified | Public feature entry exporting `SignInPage`, `useSignIn`, `useSignOut`, `useMe`, `isUnauthorizedError`, and v2 types. |
| frontend/src/app/guards/RequireAuth.tsx | Created | Protected-route guard: loading state while the boot `me` query resolves, 401 → clear session and redirect `/login` preserving `from`, other boot failures keep the session and show localized retry, renders children or `<Outlet />` (How 3, 5; [ARCH-031](../ARCHITECTURE.md#arch-031)). |
| frontend/src/app/guards/RequireRole.tsx | Created | Role metadata guard: omitted/empty `allowedRoles` allows both roles; mismatch renders localized `NotAuthorizedPage` while the user stays signed in (How 3, 4; [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md)). |
| frontend/src/app/guards/NotAuthorizedPage.tsx | Created | Localized not-authorized alert with title, message, and link back to allowed `/` page (How 3; [PRD-007](../prds/PRD-007-unauthorized-access-handling.md)). |
| frontend/src/app/guards/ProtectedFallbackPage.tsx | Created | Localized protected fallback card for `/` until the dashboard manifest exists and for unmatched protected paths (How 4). |
| frontend/src/app/guards/route-manifests.ts | Created | Pure manifest discovery/validation helper: accepts named `routes`, default array/object, direct arrays, `{ routes }`, ignores malformed entries, deduplicates deterministically by path, and defines built-in admin path metadata `/categories`, `/accounts`, `/assets/new`, `/assets/:id/edit` (How 4). |
| frontend/src/app/guards/app-routes.tsx | Created | Route builder registering `/login`, protected layout (`RequireAuth` → `AppShell` with `<Outlet />`), manifest routes wrapped in `RequireRole`, built-in admin fallbacks not overridden by manifests, `/unauthorized`, index fallback, and `*` fallback (How 3, 4). |
| frontend/src/app/guards/index.ts | Created | Guards barrel exporting guards, pages, route builder, and manifest helpers. |
| frontend/src/app/guards/RequireAuth.test.tsx | Created | Session restore loading/success, 401 redirect with requested path, 500 and network failure retry keeping session, and successful Retry (How 3, 5; AC1). |
| frontend/src/app/guards/RequireRole.test.tsx | Created | Viewer not-authorized/still-authenticated and back link, System Admin allowed, omitted/empty roles allowed, Arabic RTL labels (How 3; AC4). |
| frontend/src/app/guards/route-manifests.test.tsx | Created | Manifest shape discovery/validation, shell registration for both roles, manifest role enforcement, built-in admin paths not-authorized for Viewer before manifests exist, manifest override precedence, `/` dashboard manifest, unknown protected fallback (How 3, 4; AC1, AC4). |
| frontend/src/app/router.tsx | Modified | Rewritten to `AppRouter` using `createBrowserRouter` over `createAppRoutes(import.meta.glob('../features/*/routes*.{ts,tsx}', { eager: true }))`; removed v1 `/dashboard`, `/users`, `/403`, `/change-password` routes and `LandingRoute`/`SystemAdminRoute` exports (How 4). |
| frontend/src/app/router.test.tsx | Modified | Rewritten v2 router tests: unauthenticated redirect, sign-in + `me` + protected fallback at `/`, generic invalid-credentials error with cleared password, Viewer `/categories` and `/accounts` not-authorized while remaining signed in and navigation hiding admin entries, `/unauthorized`, unknown protected fallback, Arabic RTL labels, sign-out POST + cache clearing + `/login` redirect (How 4, 5; AC1-AC7). |
| frontend/src/app/ProtectedRoute.tsx, ProtectedRoute.test.tsx, frontend/src/app/pages/UnauthorizedPage.tsx | Deleted | Replaced by v2 `app/guards` components and tests (approved v1-to-v2 reconciliation). |
| frontend/src/app/layouts/AppShell.tsx | Modified | Sign-out uses v2 `useSignOut`; account menu now shows full name, username via `BidiText`, and localized role (How 5; [DS-031](../design-system/README.md#ds-031)). |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Updated session fixtures to v2 (`username`, `status`) and asserted username/role isolation in the account menu (How 5; out-of-Touches test alignment). |
| frontend/src/shared/types/route-manifest.ts | Created | Shared `FeatureRouteEntry` / `FeatureRouteManifest` contract imported by feature route manifests and the router (How 4). |
| frontend/src/shared/lib/roles.ts | Modified | Added `SystemRole` union (`system_admin` \| `viewer`), `VIEWER_ROLE`, typed `SYSTEM_ADMIN_ROLE`, kept `isSystemAdmin`/`roleLabelKey` (How 1, 3). |
| frontend/src/shared/stores/session.store.ts | Modified | `SessionUser` updated to v2 fields `id`, `name`, `username`, `role` (`SystemRole`), `status` (`active` \| `inactive`) (How 1, 3). |
| frontend/src/shared/lib/api/client.ts | Modified | 401 interceptor now exempts `/auth/sign-in` only (was `/auth/login`); other 401s still clear session + query cache (How 1, 5). |
| frontend/src/shared/lib/api/client.test.ts | Modified | Updated fixture to v2 user shape and sign-in path `/auth/sign-in` (How 1, 5; out-of-Touches test alignment). |
| frontend/src/shared/i18n/locales/ar/auth.json, en/auth.json | Modified | Replaced v1 auth keys with v2 `session`, `signIn`, `unauthorized`, and `fallback` namespaces with ar/en key parity (How 2, 3, 5). |
| frontend/src/shared/i18n/locales/ar/common.json, en/common.json | Modified | Updated `errors.codes.INVALID_CREDENTIALS` to the single generic username/password wording (How 1, 2; [PRD-046](../prds/PRD-046-security-requirements-baseline.md)). |
| frontend/src/shared/components/language-switch.tsx | Deleted | Retired the [TASK-006](TASK-006-bilingual-app-shell-rtl.md) compatibility re-export after the last consumers migrated to canonical `shared/components/layout/LanguageSwitch` (approved v1-to-v2 reconciliation; follow-up from [TASK-006](TASK-006-bilingual-app-shell-rtl.md)). |
| frontend/src/features/map/pages/MapPage.test.tsx, frontend/src/features/assets/pages/AssetListPage.test.tsx | Modified | Updated out-of-Touches session fixtures from v1 `email`/`mustChangePassword` to v2 `username`/`status` (approved reconciliation). |
| frontend/src/features/dashboard/pages/DashboardPage.test.tsx | Modified | Updated session fixture to v2, replaced removed `SystemAdminRoute` with `RequireRole`, and expects the localized not-authorized heading instead of the removed `/403` route (approved reconciliation). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an unauthenticated user requests a protected path, When the guard resolves, Then the browser redirects to `/login` and no protected content renders. | `src/app/router.test.tsx > app router > redirects an unauthenticated visitor to /login without rendering protected content`; `src/app/guards/RequireAuth.test.tsx > RequireAuth boot session > clears the session and redirects to /login with the requested path on a 401`, `... shows a loading state while the session query resolves and restores the user`, `... keeps the session and offers a retry on a 500 error`, `... keeps the session and offers a retry on a network error`, `... restores the user and renders the page after Retry succeeds` | Pass |
| 2 | Given valid username and password, When sign-in succeeds, Then the session query loads `me` and the user is routed to `/` inside the authenticated shell (showing the protected fallback until [TASK-027](TASK-027-dashboard-home-frontend.md) registers the index dashboard manifest). | `src/app/router.test.tsx > app router > signs in, loads me, and routes to / inside the authenticated shell with the protected fallback` (asserts one `fetchMe` call and `['auth','me']` query data); `src/features/auth/pages/SignInPage.test.tsx > SignInPage > signs in, stores the session user, and redirects to /`, `... marks the submit button busy while sign-in is pending`; `src/features/auth/api/auth.api.test.ts > auth api > restores the session from GET /auth/me with a flat user`, `... signs in with POST /auth/sign-in and returns the wrapped user` | Pass |
| 3 | Given invalid credentials, When sign-in fails, Then one generic localized error appears regardless of whether the username exists, and the password field is not prefilled. | `src/features/auth/pages/SignInPage.test.tsx > SignInPage > shows one generic localized error for unknown username or wrong password and clears the password`, `... shows a generic error for a non-credential failure and clears the password`, `... shows a localized rate-limit message for too many attempts`, `... shows username and password validation messages without calling the API`, `... enforces the username and password limits before submitting`; `src/app/router.test.tsx > app router > shows one generic localized error for invalid credentials and clears the password`; `src/features/auth/api/auth.api.test.ts > auth api > normalizes every 401 sign-in response to INVALID_CREDENTIALS`; `src/shared/lib/api/client.test.ts > apiClient session handling > keeps the session on a sign-in 401` | Pass |
| 4 | Given an authenticated Viewer, When visiting `/categories` or `/accounts`, Then the localized not-authorized view renders, the user remains signed in, and navigation shows no admin entries. | `src/app/router.test.tsx > app router > shows the localized not-authorized view to a Viewer on /categories while staying signed in`, `... on /accounts while staying signed in` (asserts navigation only `/`, `/assets`, `/map`); `src/app/guards/route-manifests.test.tsx > feature-manifest router > shows Not authorized to a Viewer on built-in admin paths before manifests exist`, `... enforces manifest role metadata and keeps the Viewer signed in`, `... allows a System Admin to open an admin manifest route`, `... lets a feature manifest override built-in admin path metadata`, `... discovers and registers manifest routes for both roles inside the shell`; `src/app/guards/RequireRole.test.tsx > RequireRole > shows the localized not-authorized view to an authenticated Viewer without signing them out`, `... navigates back to the allowed home page from the not-authorized view`; `src/app/router.test.tsx > app router > renders the localized not-authorized view on /unauthorized inside the shell`, `... renders the localized protected fallback for an unknown protected path` | Pass |
| 5 | Given a saved language preference, When the sign-in page loads, Then the selected language and its text direction apply. | `src/features/auth/pages/SignInPage.test.tsx > SignInPage > applies a saved English preference and LTR direction on load`, `... uses Arabic RTL by default and switches to English with persistence`; `src/app/router.test.tsx > app router > uses Arabic RTL labels for the protected fallback and sign-in page`; existing `src/shared/i18n/i18n.test.ts` and `src/shared/components/layout/LanguageSwitch.test.tsx` configuration/persistence tests | Pass |
| 6 | Given an authenticated user, When sign-out is triggered, Then `POST /auth/sign-out` runs, cached private queries are cleared, and the app redirects to `/login`. | `src/app/router.test.tsx > app router > signs out with POST /auth/sign-out, clears cached queries, and redirects to /login`; `src/features/auth/api/auth.api.test.ts > auth api > signs out with POST /auth/sign-out`; `src/app/layouts/AppShell.test.tsx > AppShell > isolates Latin usernames inside Arabic text without changing page direction` (account menu username/role display) | Pass |
| 7 | Given the frontend codebase, When type-check, lint, build, and Vitest tests run, Then all pass. | `yarn typecheck` -> passed (`tsc -b --noEmit`); `yarn lint` -> passed (`eslint .`, 0 errors/warnings); `yarn format:check` -> passed; `yarn test` -> 46 test files / 374 tests passed; `yarn build` -> passed (`tsc -b && vite build`, 2691 modules; only Vite's chunk-size warning above 500 kB) | Pass |

Commands run: `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed; `yarn test` -> 46 test files / 374 tests passed; `yarn build` -> passed with chunk-size warning only. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is frontend behavior with auth/guards/router/shared i18n/roles/session/API client changed (highest applicable row); during editing ran affected Vitest/RTL tests plus typecheck and lint; before `Done` ran the full frontend unit suite, typecheck, lint, format check, and production build; cross-browser E2E, accessibility, and performance checks remain for checkpoints.

### Deviations
- **Q1 - Out-of-Touches v1 reconciliation.** The repository still contained v1 session consumers/tests (`email`/`mustChangePassword` fixtures, `SystemAdminRoute`, v1 `ProtectedRoute`/`UnauthorizedPage`/login/change-password screens) that conflict with the TASK-007 Touches. Options offered: A) Reconcile v1 to v2 (Recommended) — update out-of-Touches v1 consumers/tests to the v2 session shape and guards, retire replaced v1 leftovers, add the shared route-manifest contract, and keep the frontend suite green; B) leave out-of-Touches v1 leftovers untouched for follow-up; C) Not decided yet. **Choice:** A - "Reconcile v1 to v2" (answered in writing by the technical owner, 2026-12-17, OpenCode session chat). Recorded out-of-Touches edits: `shared/types/route-manifest.ts`, `shared/lib/roles.ts`, `shared/stores/session.store.ts`, `shared/lib/api/client.ts` + test, `shared/i18n/locales/{ar,en}/common.json`, deleting `shared/components/language-switch.tsx`, `app/layouts/AppShell.tsx` + test, and fixture updates in `features/{map,assets,dashboard}/pages/*.test.tsx`. No feature page implementations or feature route manifests were created.
- **Built-in admin path metadata (How step 4 note).** To satisfy the acceptance criterion for `/categories` and `/accounts` before [TASK-020](TASK-020-accounts-administration-frontend.md)/[TASK-021](TASK-021-categories-administration-frontend.md) add their route manifests, `route-manifests.ts` defines built-in admin-only metadata for `/categories`, `/accounts`, `/assets/new`, and `/assets/:id/edit`; a feature manifest for the same path overrides it, and System Admin sees the localized protected fallback on these paths until the feature manifests exist. No feature route files were added.
- **Sign-in session refresh (How step 2 note).** `useSignIn` stores the returned user immediately so redirect rendering is not blocked, removes the `['auth','me']` cache entry, and the mounted protected layout runs `GET /auth/me` to load the authoritative session record (verified in `router.test.tsx`).
- **Password preservation and username trim.** Username is trimmed before submit; password is never trimmed, never prefilled, and is cleared from the field after any failed attempt; no credential values are logged.

### Follow-ups
- `/categories`, `/accounts`, `/assets/new`, and `/assets/:id/edit` render the localized protected fallback for System Admin until [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-020](TASK-020-accounts-administration-frontend.md), and [TASK-016](TASK-016-asset-form-frontend.md) register their feature manifests; their manifests should match the `FeatureRouteEntry` contract in `shared/types/route-manifest.ts` and keep `allowedRoles` aligned with the built-in metadata.
- `/` renders the localized protected fallback until [TASK-027](TASK-027-dashboard-home-frontend.md) registers the dashboard route manifest.
- The v1 `features/users/**` screens and `features/dashboard/pages/DashboardPage.tsx` (including hardcoded v1 `/users` quick links) remain outside this task and are owned by [TASK-020](TASK-020-accounts-administration-frontend.md) and [TASK-027](TASK-027-dashboard-home-frontend.md); v1 `common.json` shell/error keys still referenced by those pages can be retired after they migrate.
- Cross-browser E2E verification of the sign-in page, route guards, and not-authorized view and accessibility checks are reserved for the feature-completion checkpoint ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)).
