# PRD-009: Minimum one active admin

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-032](PRD-032-account-deletion-creator-protection.md)

## Context
System Admins manage accounts and system data. If the last remaining admin account is removed, the system would be locked with no way to administer it.

## Options offered and your choice
**Question:** Can the System Admin delete the last remaining admin account?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | No, the system must keep at least one active System Admin at all times | Yes | Yes |
| B | Yes, deletion is allowed even if no admin remains |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
The system must always have at least one active System Admin account. The system blocks any action that would result in zero active System Admin accounts (including deleting the last System Admin, or changing the last System Admin's role to Viewer).

## Consequences
- Delete and role-change operations must check the remaining active-admin count.
- Bootstrap/initial setup must create at least one System Admin (operational concern; captured for architecture/tasks).

## Acceptance criteria
- **Given** there is exactly 1 active System Admin, **When** an admin attempts to delete that admin account, **Then** the system blocks the deletion and shows a clear error.
- **Given** there is exactly 1 active System Admin, **When** an admin attempts to change that account's role to Viewer, **Then** the system blocks the change and shows a clear error.
- **Given** there are 2 or more active System Admins, **When** an admin deletes one of them, **Then** the deletion is allowed (subject to [PRD-032](PRD-032-account-deletion-creator-protection.md)).
- **Given** any point in time, **When** accounts are inspected, **Then** at least one active System Admin account exists.
