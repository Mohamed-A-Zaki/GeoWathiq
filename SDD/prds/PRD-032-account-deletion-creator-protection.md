# PRD-032: Account deletion and asset-creator protection

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-009](PRD-009-minimum-one-active-admin.md), [PRD-011](PRD-011-admin-created-initial-password.md), [PRD-003](PRD-003-admin-account-management.md) (superseded)

## Context
[PRD-003](PRD-003-admin-account-management.md) allowed the System Admin to hard-delete accounts and said asset records that referenced a deleted user would remain attributable. During database design the user chose instead to protect attribution by forbidding deletion of any user who created an asset. This PRD supersedes [PRD-003](PRD-003-admin-account-management.md) and restates the account-management decision with that added guard.

## Options offered and your choice
**Question:** Can a System Admin hard-delete a user who has created one or more assets?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | No — block deletion while the user is the creator of any asset | Yes | Yes |
| B | Yes — allow deletion, keep attribution via a creator-name snapshot |  |  |
| C | Block deletion only for the last remaining System Admin (current [PRD-009](PRD-009-minimum-one-active-admin.md)) |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
A System Admin can create, edit, and hard-delete user accounts, and can reset a user's password. Editing includes updating name, email, and role.

Hard-deleting an account is subject to two guards:
1. **Minimum admin ([PRD-009](PRD-009-minimum-one-active-admin.md)):** the last active System Admin cannot be deleted.
2. **Asset-creator protection (new):** a user who is recorded as the creator of one or more existing assets cannot be hard-deleted. The account remains until those assets no longer exist.

When an account is deleted (it has no existing assets and is not the last admin), the account record is permanently removed and the user can no longer sign in. Because a user who created assets cannot be deleted, asset records always keep a valid creator reference.

## Consequences
- [PRD-003](PRD-003-admin-account-management.md) is superseded by this PRD; its create/edit/reset-password capabilities carry forward here.
- Designating a creator is automatic at asset creation (the registering System Admin); see [PRD-013](PRD-013-asset-core-data-fields.md).
- Deleting assets (by an admin, per [PRD-018](PRD-018-asset-deletion.md)) can eventually make a creator eligible for deletion.
- The database enforces the creator guard with a foreign-key delete restriction; the minimum-admin guard is enforced by the application within a transaction.
- Historical attribution does not depend on snapshots because accounts that could break attribution cannot be deleted.

## Acceptance criteria
- **Given** a System Admin, **When** they edit a user's name, email, or role, **Then** the changes are saved and reflected on next access.
- **Given** a System Admin, **When** they reset a user's password, **Then** the new password is required for the next sign-in.
- **Given** a user who has created at least one existing asset, **When** a System Admin attempts to delete that user, **Then** the system refuses and explains the user is referenced as an asset creator.
- **Given** a user with no existing assets who is not the last active System Admin, **When** a System Admin confirms deletion, **Then** the account is permanently removed and that user can no longer sign in.
- **Given** a Viewer, **When** they attempt to edit or delete any account, **Then** the system blocks the action (see [PRD-007](PRD-007-unauthorized-access-handling.md)).
