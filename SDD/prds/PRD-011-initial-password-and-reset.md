# PRD-011: Initial password and password reset

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it replaces the archived v1 forced-password-change record)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-003](PRD-003-account-management.md), [PRD-006](PRD-006-username-and-authentication.md), [PRD-035](PRD-035-forced-initial-password-change.md) (superseded)

## Context
The System Admin creates accounts and needs to give each user a first password. The v1 system forced a password change at first sign-in; the business owner removed that requirement and deferred the first-administrator and recovery mechanics to Engineering Planning.

## Options offered and your choice
**Question (BQ-022):** How is a new account's first password handled?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Admin sets a temporary password; the user must change it at first sign-in (v1) | ✅ | |
| B | Admin sets a permanent password; no forced change | | ✅ |
| C | The user receives a one-time invitation link | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-15, with the additional recovery rules below (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
The System Admin sets the initial password when creating an account. There is no mandatory forced password change at first sign-in. The user can sign in with the initial password and continue working.

The System Admin can reset another user's password at any time. The new password is never displayed in plain text after it is set. Self-service password recovery is not part of the current scope; recovery is admin-assisted.

The mechanism for creating the first System Admin, protecting the initial credentials, and recovering an account is an Engineering Planning decision. The business rules are: a first active administrator must exist, credentials must not be exposed in plain text, and a user who forgets a password must be able to recover through the administrator.

## Consequences
- No forced-change screen or first-sign-in password-change requirement.
- The initial password remains valid until the administrator resets it.
- The administrator is responsible for communicating the initial password securely.
- There is no self-service "forgot password" flow in the current scope.
- The first-administrator bootstrap is an implementation concern, not a user-facing registration flow.

## Acceptance criteria
- **Given** a System Admin creating an account with an initial password, **When** the user signs in for the first time, **Then** the user reaches their normal landing page without a forced password-change screen.
- **Given** an account with an initial or reset password, **When** the System Admin resets it, **Then** the new password is required at the next sign-in and the old password no longer works.
- **Given** a password set by the administrator, **When** it is saved, **Then** it is never displayed in plain text in the interface or in logs.
- **Given** a user who forgot their password, **When** they look for a self-service recovery option, **Then** no such option is available in the current scope.
- **Given** a deployment with no accounts, **When** the system is initialized, **Then** a first active System Admin is created through the documented Engineering Planning mechanism.
