# PRD-003: Admin account management and deletion

- **Status:** Superseded by [PRD-032](PRD-032-account-deletion-creator-protection.md)
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-006](PRD-006-login-identifier-and-authentication.md), [PRD-009](PRD-009-minimum-one-active-admin.md)

## Context
After accounts are created, the System Admin needs to maintain them (correct details, remove access). The business requires admin control over users; the exact management actions must be explicit.

## Options offered and your choice
**Question:** What account management actions can a System Admin perform (besides creation)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create + edit + disable/enable + reset password (no hard delete; use disable) | Yes |  |
| B | Create + edit + hard delete |  | Yes |
| C | Create only (no later management) |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option B chosen.

## Decision
A System Admin can create, edit, and hard-delete user accounts. Editing includes updating account details (name, email, role) and resetting/changing the password. Disabling is not used as the primary access-removal mechanism; access removal is done by hard delete (subject to [PRD-009](PRD-009-minimum-one-active-admin.md)).

When an account is hard-deleted, the account record is permanently removed. Asset and operation records that were historically associated with that user are not deleted by this action and remain attributable by their stored historical reference.

## Consequences
- No "disabled" account state is required for access removal; a deleted user can no longer sign in because their account no longer exists.
- The system must enforce the minimum-admin guard from [PRD-009](PRD-009-minimum-one-active-admin.md) before deleting an admin account.
- Historical asset/audit attribution must not depend on the live user account existing (implementation detail to be handled in design/architecture).

## Acceptance criteria
- **Given** a System Admin, **When** they edit a user's name, email, or role, **Then** the changes are saved and reflected on next access.
- **Given** a System Admin, **When** they reset a user's password, **Then** the new password is required for the next sign-in.
- **Given** a System Admin and a deletable user account, **When** they confirm deletion, **Then** the account is permanently removed and the user can no longer sign in.
- **Given** a Viewer, **When** they attempt to edit or delete any account, **Then** the system blocks the action (see [PRD-007](PRD-007-unauthorized-access-handling.md)).
- **Given** a user account that is deleted, **When** existing asset records that reference that user are viewed, **Then** those asset records remain intact.
