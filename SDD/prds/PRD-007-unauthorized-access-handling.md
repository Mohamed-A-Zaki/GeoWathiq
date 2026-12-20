# PRD-007: Unauthorized access handling

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-003](PRD-003-account-management.md), [PRD-006](PRD-006-username-and-authentication.md)

## Context
The system has two roles and protected pages. A user may reach a page or send a request they are not allowed to use. The response must be predictable, must not leak data, and must be enforced by the backend.

## Options offered and your choice
**Question:** What happens when a user without permission tries to access an admin page or action?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Block the action and show a clear "Not authorized" message while keeping the user inside the system | ✅ | ✅ |
| B | Redirect the user to the sign-in page | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-15, with backend enforcement added by the owner (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
When an authenticated user attempts an action or page they are not authorized for, the system blocks the action and displays a clear "not authorized / غير مصرح" message. The user remains signed in and can navigate to an allowed page.

The backend enforces every role permission independently of the interface. Hiding a button or menu item is not a security control. A direct request to a protected backend operation without the required role is rejected.

Unauthenticated users attempting to access a protected page are directed to sign in (see [PRD-006](PRD-006-username-and-authentication.md)).

When an account is disabled or its role changes, the new authorization state is applied on the next protected request (see [PRD-003](PRD-003-account-management.md) and [PRD-010](PRD-010-session-duration.md)).

## Consequences
- The Viewer cannot modify data even by calling the backend directly.
- A stale interface state cannot grant access; the backend is the final authority.
- The user is not signed out merely for attempting an unauthorized action.
- Unauthenticated access is handled separately from authenticated-but-unauthorized access.

## Acceptance criteria
- **Given** a Viewer, **When** they open an admin-only page through the interface, **Then** the system shows the not-authorized page and keeps them signed in.
- **Given** a Viewer, **When** they send a create, update, or delete request directly to the backend, **Then** the backend rejects it.
- **Given** a Viewer, **When** they attempt an unauthorized action, **Then** no data is changed.
- **Given** an unauthenticated visitor, **When** they open a protected page, **Then** they are directed to sign in.
- **Given** a user whose role was changed from System Admin to Viewer, **When** they make their next protected request, **Then** the backend applies the Viewer permissions.
- **Given** a disabled user with an existing session, **When** they make their next protected request, **Then** the backend denies access and requires sign-in.
