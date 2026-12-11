# PRD-007: Unauthorized access handling

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-006](PRD-006-login-identifier-and-authentication.md)

## Context
GeoWathiq has role-based permissions. Users may attempt to open pages or perform actions not allowed for their role. The system must respond predictably and safely.

## Options offered and your choice
**Question:** What happens when a user without permission tries to access an admin page/action (e.g., edit asset or dashboard)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Block the action and show a clear "Not authorized" message while keeping the user inside the system | Yes | Yes |
| B | Redirect the user to the sign-in page |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
When an authenticated user attempts an action or page they are not authorized for, the system blocks the action and displays a clear "not authorized / غير مصرح" message. The user remains signed in and stays inside the system (they can navigate to an allowed page).

Unauthenticated users attempting to access protected pages are directed to sign in (see [PRD-006](PRD-006-login-identifier-and-authentication.md)).

## Consequences
- Authorization is enforced both in the UI (hide/disable unauthorized controls) and on the server side (reject unauthorized requests) — server-side enforcement is a technical requirement carried into TDRs/architecture.
- Error messaging must be localized (Arabic/English) per [PRD-004](PRD-004-arabic-first-language-and-switching.md).

## Acceptance criteria
- **Given** an authenticated Viewer, **When** they attempt to open the dashboard URL directly, **Then** the system blocks access and shows a "not authorized" message while keeping them signed in.
- **Given** an authenticated Viewer, **When** they attempt an admin-only action (e.g., delete an asset) via the UI, **Then** the control is not available or the action is blocked with a "not authorized" message.
- **Given** an authenticated user blocked by authorization, **When** they navigate to an allowed page, **Then** the system allows navigation normally.
- **Given** an unauthenticated visitor, **When** they attempt to open a protected page, **Then** the system requires sign-in.
