# TASK-015: The signed-in app has a shell with role-filtered navigation

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-014](TASK-014-login-session-and-route-guard.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md), [TDR-005](../tdrs/TDR-005-zustand.md), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-010](../ARCHITECTURE.md#arch-010), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032)
- **Touches:** `frontend/src/app/layouts/`, `frontend/src/app/pages/`, `frontend/src/app/router.tsx`, `frontend/src/features/auth/`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#19](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/19)

## What
Authenticated users get a responsive app shell with a header, sidebar, language switch, account menu, and navigation filtered by role.

**Out of scope:** the feature pages behind the navigation (their feature tasks) and the admin-only dashboard route guard ([TASK-035](TASK-035-dashboard-frontend.md)).

## Why
[PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) and [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md) determine the visible navigation for each role, [PRD-005](../prds/PRD-005-responsive-web-access.md) requires the shell to work on desktop and mobile browsers, and [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) requires hidden admin actions to still be server-protected. [ARCH-004](../ARCHITECTURE.md#arch-004) fixes the frontend layers and [ARCH-031](../ARCHITECTURE.md#arch-031) the router. [TDR-005](../tdrs/TDR-005-zustand.md) supplies the session used by the shell.

## How
1. Create `frontend/src/app/layouts/AppShell.tsx` with the compact header (`layout.header.height`), sidebar (`layout.sidebar.width`), brand, language switch, and account dropdown showing the user name and role.
2. Add role-filtered navigation: Assets and Map for both roles; Users, Categories, and Dashboard for System Admins only. Hidden links are not the security boundary; server guards remain authoritative.
3. Add a real home page at `/` with a welcome, the user's role, and links to the visible sections; keep `/403`.
4. Add sign-out in the account menu: call the logout mutation, clear the session store, and route to `/login`.
5. Implement the mobile behavior: sidebar collapses to a Sheet, focus is trapped, and the current route is marked with `aria-current`; use logical positions for RTL.
6. Add shell/nav translation keys and keep the route additions for feature pages in their own tasks.

## Acceptance criteria
- **Given** a signed-in System Admin, **When** the shell renders, **Then** Assets, Map, Users, Categories, and Dashboard links are visible.
- **Given** a signed-in Viewer, **When** the shell renders, **Then** Assets and Map are visible and Users, Categories, and Dashboard are not.
- **Given** a small viewport, **When** the menu is opened, **Then** the sidebar becomes a keyboard-operable Sheet that closes with Escape.
- **Given** a desktop browser and a mobile browser, **When** the signed-in shell renders, **Then** the content and navigation remain usable at both sizes.
- **Given** the account menu, **When** sign-out is chosen, **Then** the session is cleared and `/login` is shown.
- **Given** Arabic, **When** the shell renders, **Then** the sidebar is on the inline-start side and the layout uses logical spacing.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
