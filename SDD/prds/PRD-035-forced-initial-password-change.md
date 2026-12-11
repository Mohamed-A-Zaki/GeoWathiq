# PRD-035: Forced initial password change for the seeded admin

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-006](PRD-006-login-identifier-and-authentication.md), [PRD-010](PRD-010-session-persistence-until-logout.md), [PRD-011](PRD-011-admin-created-initial-password.md), [PRD-012](PRD-012-account-core-fields.md)

## Context
The database design seeds one initial System Admin at deployment from credentials supplied by the deployment ([DB-004](../DATABASE.md#db-004)), with a `must_change_password` flag. No PRD defined what that flag does. The deployment password must not remain in use, while admin-created accounts ([PRD-011](PRD-011-admin-created-initial-password.md)) keep their existing behaviour.

## Options offered and your choice
**Question:** How should the seeded System Admin's deployment password be handled at first sign-in?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Require a new password before any other function can be used | Yes | Yes |
| B | Show a dismissible prompt but allow continued use |  |  |
| C | No forced change; the deployment password stays valid |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
A System Admin whose account has `must_change_password = true` must set a new password immediately after signing in with the deployment-provided password. Until the change succeeds, the backend rejects every authenticated request except the change-password request and sign-out, and the frontend shows only the forced-change screen.

The new password must be non-empty, must differ from the current password, and must match its confirmation field. No additional length or complexity rule is imposed in this version.

After a successful change, the system stores the new Argon2id hash ([TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)), clears `must_change_password`, keeps the current session valid, and restores normal access. If the admin signs out before changing, the requirement applies again at the next sign-in. Admin-created accounts and admin-initiated password resets do not set this flag.

## Consequences
- The seed script sets `must_change_password = true` for the initial admin ([DB-004](../DATABASE.md#db-004)).
- The login response tells the client that a change is required so it can route to the forced-change screen.
- The enforcement is server-side; hiding screens or routes is not sufficient.
- No password history, expiry, or strength meter is added.

## Acceptance criteria
- **Given** the seeded System Admin signing in with the deployment password, **When** authentication succeeds, **Then** the response marks that a password change is required and every other authenticated endpoint is rejected until the change succeeds.
- **Given** the forced-change screen, **When** the new password is empty, equals the current password, or does not match the confirmation, **Then** the system rejects the change and names the failing rule.
- **Given** a valid new password and matching confirmation, **When** the admin submits the change, **Then** the new Argon2id hash is stored, `must_change_password` is cleared, the session stays valid, and normal access is restored.
- **Given** the seeded admin has not changed the password, **When** they sign out and sign in again, **Then** the forced-change requirement applies again.
- **Given** an admin-created account with an initial password ([PRD-011](PRD-011-admin-created-initial-password.md)), **When** that user signs in, **Then** no forced change is required.
