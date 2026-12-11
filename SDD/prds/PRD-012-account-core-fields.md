# PRD-012: Account core fields

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-006](PRD-006-login-identifier-and-authentication.md)

## Context
The system needs a minimal, clear set of account fields to support admin provisioning and role-based access.

## Options offered and your choice
Assumed default, confirmed by the user in the summary.

## Decision
Each user account contains at minimum: full name, email address (unique, used for sign-in), role (System Admin or Viewer), and a password credential. The system also records account creation time (system metadata).

## Consequences
- Account create/edit forms and validation are based on these fields.
- Email uniqueness is enforced per [PRD-006](PRD-006-login-identifier-and-authentication.md).

## Acceptance criteria
- **Given** a System Admin creating an account, **When** they provide name, unique email, role, and password, **Then** the account is created successfully.
- **Given** a System Admin creating an account, **When** any required field (name, email, role, password) is missing, **Then** the system rejects the submission with a clear validation error.
- **Given** an existing account, **When** viewed by a System Admin, **Then** the name, email, and role are visible (password is not).
