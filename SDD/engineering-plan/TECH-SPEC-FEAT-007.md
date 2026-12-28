# FEAT-007 - Shell and account

[Engineering review](EPIC-002.md) - 2026-12-27 - Approved with the engineering package.

## Baseline impact and boundaries

Reuse the authenticated shell and auth session. Remove the static chip and duplicate sign-out affordance. Adjust navigation without changing role visibility or main-only scrolling. New aliases belong only in frontend/src/styles/theme.css per [ARCH-091](../ARCHITECTURE.md#arch-091).

## Proposed sequence

[TASK-116](../tasks/TASK-116-collapse-preferences.md) -> [TASK-117](../tasks/TASK-117-adaptive-navigation.md) -> [TASK-118](../tasks/TASK-118-readonly-account.md) -> [TASK-119](../tasks/TASK-119-topbar-account-menu.md)

### [TASK-116](../tasks/TASK-116-collapse-preferences.md) - Remember independent desktop collapse choices

New shared Zustand state isolates the two browser preferences from account data.

[PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md), [PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md), [TDR-049](../tdrs/TDR-049-store-collapse-preferences-in-browser-localstorage.md), [ARCH-083](../ARCHITECTURE.md#arch-083), [DS-056](../design-system/README.md#ds-056), [DS-066](../design-system/README.md#ds-066). Scope: frontend/src/shared/lib/ui-preferences.ts, frontend/src/shared/stores/ui-preferences.store.ts.

- **Given** a desktop choice, **When** reloading, **Then** only its corresponding preference is restored.
- **Given** missing or invalid storage, **When** opening a fresh view, **Then** both missing choices default to expanded.
- **Given** storage denied, **When** toggling, **Then** the session remains usable without server writes.

### [TASK-117](../tasks/TASK-117-adaptive-navigation.md) - Make shell navigation collapsible and keyboard accessible

Adjust AppShellNavigation so a narrow viewport keeps the full content area.

[PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md), [DS-056](../design-system/README.md#ds-056), [ARCH-084](../ARCHITECTURE.md#arch-084), [TDR-049](../tdrs/TDR-049-store-collapse-preferences-in-browser-localstorage.md). Scope: frontend/src/app/layouts, frontend/src/styles/theme.css, frontend/src/shared.

- **Given** a 981px viewport, **When** collapsing, **Then** the 228px sidebar becomes a 64px rail with localized labels, tooltips and active cues.
- **Given** 980px width, **When** opening navigation, **Then** a temporary drawer replaces the rail.
- **Given** a saved desktop choice, **When** dismissing with Escape, **Then** focus returns to the opener and desktop state survives.

### [TASK-118](../tasks/TASK-118-readonly-account.md) - Show the signed-in account at /account

Reuse useMe and GET /api/v1/auth/me through the auth route manifest for the new MyAccountPage.

[PRD-064](../prds/PRD-064-read-only-my-account-page.md), [DS-057](../design-system/README.md#ds-057), [ARCH-082](../ARCHITECTURE.md#arch-082). Scope: frontend/src/features/auth, frontend/src/styles/theme.css.

- **Given** either role, **When** visiting /account, **Then** only full name, username, role and status appear.
- **Given** a Viewer, **When** inspecting actions, **Then** no edit or password controls exist.
- **Given** an anonymous session, **When** requesting the route, **Then** the authentication guard prevents disclosure.

### [TASK-119](../tasks/TASK-119-topbar-account-menu.md) - Unify account actions in TopbarUserMenu

Adjust the topbar so identity and sign-out remain reachable at every width.

[PRD-063](../prds/PRD-063-topbar-user-menu.md), [DS-057](../design-system/README.md#ds-057), [ARCH-084](../ARCHITECTURE.md#arch-084). Scope: frontend/src/app/layouts, frontend/src/styles/theme.css.

- **Given** either role, **When** opening the menu, **Then** full name, username, role, My account and sign-out appear.
- **Given** compact width, **When** activating My account, **Then** the menu closes and /account opens.
- **Given** an open menu, **When** pressing Escape or clicking outside, **Then** focus returns to the trigger without signing out.
- **Given** an authenticated user, **When** selecting sign-out, **Then** the existing sign-out flow runs.
