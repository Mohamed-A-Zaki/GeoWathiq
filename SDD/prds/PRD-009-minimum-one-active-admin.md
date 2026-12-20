# PRD-009: Minimum one active administrator

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-003](PRD-003-account-management.md)

## Context
The system cannot be administered without an active System Admin. Because accounts are disabled rather than deleted, the dangerous actions are disabling the last administrator or changing the last administrator's role to Viewer.

## Options offered and your choice
**Question:** Can the System Admin remove the last remaining administrator?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | No, the system must keep at least one active System Admin at all times | ✅ | ✅ |
| B | Yes, removal is allowed even if no administrator remains | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-15 (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
The system must always have at least one active System Admin account. The system blocks any action that would result in zero active System Admin accounts, including:

- disabling the last active System Admin;
- changing the last active System Admin's role to Viewer;
- any other account action that would remove the last active administrator.

The rule is enforced by the backend, not only by hiding interface controls.

## Consequences
- At least one administrator can always sign in and manage the system.
- The last administrator cannot disable themselves or change their own role.
- If more than one active administrator exists, one administrator may be disabled or changed to Viewer, provided at least one remains.
- Account deletion is not part of the current scope, so the guard focuses on disable and role change.

## Acceptance criteria
- **Given** exactly one active System Admin, **When** that administrator attempts to disable their own account, **Then** the system blocks the action.
- **Given** exactly one active System Admin, **When** that administrator attempts to change their own role to Viewer, **Then** the system blocks the action.
- **Given** exactly one active System Admin, **When** another administrator attempts to disable that account, **Then** the system blocks the action.
- **Given** two active System Admins, **When** one is disabled or changed to Viewer, **Then** the action succeeds and one active administrator remains.
- **Given** a direct backend request that would leave zero active administrators, **When** it is processed, **Then** the backend rejects it.
