# PRD-011: Admin-created initial password

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-032](PRD-032-account-deletion-creator-protection.md), [PRD-006](PRD-006-login-identifier-and-authentication.md)

## Context
Accounts are created by the System Admin (no self-registration). The system must define how a new user gets their initial password.

## Options offered and your choice
Assumed default, confirmed by the user in the summary.

## Decision
The System Admin sets the initial password when creating an account. The System Admin can reset a user's password by editing the account (per [PRD-032](PRD-032-account-deletion-creator-protection.md)). Passwords are never displayed in plain text after being set.

## Consequences
- No self-service password reset/forgot-password flow is required in this scope.
- Password complexity/strength rules are a technical/security detail to be confirmed in TDRs (or a later PRD if business requires a specific policy).

## Acceptance criteria
- **Given** a System Admin creating an account, **When** they set an initial password, **Then** the account is created and the user can sign in with that password.
- **Given** a System Admin, **When** they reset a user's password, **Then** the old password no longer works and the new password works.
- **Given** any screen showing an account, **When** the account details are displayed, **Then** the password is not shown in plain text.
