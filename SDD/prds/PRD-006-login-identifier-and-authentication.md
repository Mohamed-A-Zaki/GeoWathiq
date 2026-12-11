# PRD-006: Login identifier and authentication

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-032](PRD-032-account-deletion-creator-protection.md), [PRD-010](PRD-010-session-persistence-until-logout.md)

## Context
Users must sign in to access GeoWathiq. The account identifier and basic authentication behavior must be defined so admins can provision accounts consistently.

## Options offered and your choice
**Question:** What identifier does the user use to sign in? (Admin provisions accounts.)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Username (set by admin) + password | Yes |  |
| B | Email + password |  | Yes |
| C | National/employee ID + password |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option B chosen.

## Decision
Users sign in with their email address and password. Each account has a unique email address. The System Admin sets the initial password when creating the account and may reset it per [PRD-032](PRD-032-account-deletion-creator-protection.md).

A sign-in attempt with an unknown email or wrong password is rejected with a generic error message that does not reveal whether the email exists.

## Consequences
- Account data includes at minimum: name, email (unique), role, and password credential.
- Email format validation is required when creating/editing accounts.
- Password storage and transport security are enforced by technical decisions (TDRs) and architecture; the product rule is that passwords are never shown in plain text after entry.

## Acceptance criteria
- **Given** an existing active account with a known password, **When** the user signs in with the correct email and password, **Then** the system authenticates the user and grants access according to their role.
- **Given** a sign-in attempt, **When** the email is unknown or the password is wrong, **Then** the system denies access and shows a generic "invalid credentials" error without revealing which field was wrong.
- **Given** a System Admin creating an account, **When** they enter an email already used by another account, **Then** the system rejects the duplicate and shows a clear validation error.
- **Given** a System Admin creating or editing an account, **When** they enter an invalid email format, **Then** the system rejects it with a clear validation error.
- **Given** an authenticated user, **When** they sign out, **Then** they must sign in again to access protected pages.
