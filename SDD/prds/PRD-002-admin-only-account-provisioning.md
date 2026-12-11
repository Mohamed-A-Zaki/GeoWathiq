# PRD-002: Admin-only account provisioning

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-032](PRD-032-account-deletion-creator-protection.md), [PRD-006](PRD-006-login-identifier-and-authentication.md)

## Context
GeoWathiq is an internal government system expected to serve about 50 users. Who can create accounts determines how access is controlled and prevents unauthorized self-registration.

## Options offered and your choice
**Question:** Who creates user accounts?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | System Admin only creates/manages accounts (no self-registration) | Yes | Yes |
| B | Self-registration with System Admin approval/activation |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
Only a System Admin can create user accounts. There is no self-registration. A new user can access the system only after a System Admin creates an account for them and assigns a role (System Admin or Viewer).

## Consequences
- The system does not expose a public sign-up flow.
- Account creation requires the System Admin to provide the account fields defined in [PRD-006](PRD-006-login-identifier-and-authentication.md) and assign a role per [PRD-001](PRD-001-user-roles-and-permissions.md).
- Limits account sprawl in a 50-user internal deployment.

## Acceptance criteria
- **Given** a System Admin, **When** they create a new user account with a valid email, name, password, and role, **Then** the account is created and the user can sign in.
- **Given** a Viewer, **When** they attempt to create a user account, **Then** the system blocks the action (see [PRD-007](PRD-007-unauthorized-access-handling.md)).
- **Given** an unauthenticated visitor, **When** they look for a sign-up/register option, **Then** no self-registration option is available.
- **Given** a person with no account, **When** they attempt to sign in, **Then** the system denies access.
