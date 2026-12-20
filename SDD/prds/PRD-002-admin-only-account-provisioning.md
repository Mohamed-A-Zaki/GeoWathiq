# PRD-002: Admin-only account provisioning

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-003](PRD-003-account-management.md), [PRD-006](PRD-006-username-and-authentication.md)

## Context
GeoWathiq is an internal government system expected to serve about 50 users. Who can create accounts determines how access is controlled and prevents unauthorized self-registration.

## Options offered and your choice
**Question (BQ-004):** Who creates user accounts?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | System Admin creates and manages accounts; no self-registration | ✅ | ✅ |
| B | Users self-register and an admin approves | | |
| C | Accounts come from an external identity provider/SSO | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-15 (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
Only a System Admin can create user accounts. There is no self-registration and no public sign-up flow. A new user can access the system only after a System Admin creates an account, assigns exactly one role (System Admin or Viewer), and provides the initial credentials. The account is identified by a username, not an email address (see [PRD-006](PRD-006-username-and-authentication.md)).

## Consequences
- The system does not expose a public registration flow.
- Account creation uses the fields defined in [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md) and assigns a role per [PRD-001](PRD-001-user-roles-and-permissions.md).
- Account creation is an administrative action restricted to the System Admin.
- A person without an account cannot obtain access by themselves.

## Acceptance criteria
- **Given** a System Admin, **When** they create a new account with a name, a unique username, a password, and a role, **Then** the account is created and the user can sign in.
- **Given** a Viewer, **When** they attempt to create a user account, **Then** the system blocks the action.
- **Given** an unauthenticated visitor, **When** they look for a sign-up or register option, **Then** no self-registration option is available.
- **Given** a person with no account, **When** they attempt to sign in, **Then** the system denies access.
- **Given** a new account, **When** it is created without a role, **Then** the system rejects the creation and asks for a role.
