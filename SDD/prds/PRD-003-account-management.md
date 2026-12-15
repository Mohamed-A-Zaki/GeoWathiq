# PRD-003: Account management

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it replaces the archived v1 account-management and account-deletion records)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-006](PRD-006-username-and-authentication.md), [PRD-009](PRD-009-minimum-one-active-admin.md), [PRD-010](PRD-010-session-duration.md), [PRD-032](PRD-032-account-deletion-and-creator-protection.md) (superseded)

## Context
After accounts are created, the System Admin needs to maintain them: correct details, assign the right role, remove access, and help a user who cannot sign in. The business owner replaced the old hard-delete behavior with enable/disable and added protection against an administrator locking themselves out.

## Options offered and your choice
**Question (BQ-008):** What can an admin do with an account after creation?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Edit and disable/enable; no hard delete | ✅ | ✅ |
| B | Edit and hard delete, with last-admin and asset-creator guards (v1) | | |
| C | Create only; no later management | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-15, with the additional rules stated below (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
A System Admin can, for any account other than their own where stated:

1. **Create** an account (see [PRD-002](PRD-002-admin-only-account-provisioning.md)).
2. **Edit** the account's full name and username.
3. **Assign or change the role** between System Admin and Viewer. This is what "permissions" means in the current scope; there are no per-user granular permissions beyond the two roles in [PRD-001](PRD-001-user-roles-and-permissions.md).
4. **Enable or disable** the account. A disabled account cannot sign in, and any existing session must be denied on its next protected request.
5. **Reset another user's password.** The System Admin sets a new password; the password is never displayed in plain text after it is set.
6. **Not hard-delete** an account. Account records are retained.

Additional rules:

- A System Admin cannot disable their own account.
- A System Admin cannot change their own role.
- No action may leave the system with zero active System Admin accounts (see [PRD-009](PRD-009-minimum-one-active-admin.md)).
- Disabling an account or changing its role takes effect on the next protected request; the user does not keep the old access until the session expires (see [PRD-010](PRD-010-session-duration.md)).
- Self-service password recovery is not part of the current scope. Recovery is admin-assisted.

## Consequences
- Access removal is reversible: a disabled account can be enabled again, with its history intact.
- Account records remain available for attribution and administration.
- The System Admin who disables or changes another administrator's role must leave at least one active administrator.
- The account's username remains unique even while the account is disabled.
- The backend, not only the interface, must enforce the self-protection and last-admin rules.

## Acceptance criteria
- **Given** a System Admin, **When** they edit another user's name or username, **Then** the changes are saved and the new username is used at the next sign-in.
- **Given** a System Admin, **When** they change another user's role, **Then** the new role is enforced on that user's next protected request.
- **Given** a System Admin, **When** they disable another user's account, **Then** the user cannot sign in and any existing session is denied on its next protected request.
- **Given** a disabled account, **When** a System Admin enables it, **Then** the user can sign in again with the stored credentials.
- **Given** a System Admin, **When** they reset another user's password, **Then** the new password is required at the next sign-in and is never shown in plain text.
- **Given** a System Admin, **When** they attempt to disable their own account, **Then** the system blocks the action.
- **Given** a System Admin, **When** they attempt to change their own role, **Then** the system blocks the action.
- **Given** the last active System Admin, **When** any action would disable that account or change its role, **Then** the system blocks the action and explains that at least one active administrator is required.
- **Given** any user account, **When** a System Admin looks for a hard-delete action, **Then** no hard-delete action is available.
