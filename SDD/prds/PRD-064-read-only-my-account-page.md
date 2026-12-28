# PRD-064: Read-only "My account" page

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-007](PRD-007-unauthorized-access-handling.md), [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-063](PRD-063-topbar-user-menu.md)
- **Sources:** [Business owner answer Q10](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
The approved user menu includes a link to a personal account page. Users need to confirm their own account details without gaining a new way to change account data, which remains an administrator responsibility.

## Options offered and your choice
Derived from the owner's written answer to Q10, option A (topbar user dropdown with a read-only "My account" page for both roles). The full options table is recorded in [PRD-063](PRD-063-topbar-user-menu.md) and the [answer log](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md).

**Outcome:** Approved: option A chosen on 2026-12-27, including the read-only account page.

## Decision
Every signed-in user, whether System Admin or Viewer, can open a "My account" page from the topbar user menu. The page shows only the signed-in user's own full name, username, role, and account status.

The page is read-only. It has no editing, password-change, role-change, or status-change controls, and no email field. Account editing and password reset remain admin-only actions governed by [PRD-003](PRD-003-account-management.md) and [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md). An unauthenticated request to the page follows [PRD-007](PRD-007-unauthorized-access-handling.md).

## Consequences
- Users can confirm their own role and account status without opening the admin Accounts page.
- No self-service account change is introduced; such a feature would require a new decision and security review.
- The page does not expose another user's details or any credential data.
- Viewer navigation does not gain an admin entry; the page is reached from the user menu.

## Acceptance criteria
- **Given** a signed-in System Admin, **When** they open "My account" from the user menu, **Then** the page shows their full name, username, role, and account status.
- **Given** a signed-in Viewer, **When** they open "My account" from the user menu, **Then** the same read-only fields are shown for that Viewer.
- **Given** the "My account" page, **When** it is inspected, **Then** no edit, save, password-change, role-change, or status-change control is present.
- **Given** the "My account" page, **When** it is inspected, **Then** no email field or password value is shown.
- **Given** a user attempts to change their own name, role, status, or password through the page's route or requests, **Then** the request changes nothing and is rejected.
- **Given** an unauthenticated user, **When** they request the "My account" page, **Then** access is handled per [PRD-007](PRD-007-unauthorized-access-handling.md).
