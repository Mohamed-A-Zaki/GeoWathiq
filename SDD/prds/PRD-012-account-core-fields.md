# PRD-012: Account core fields

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it replaces the archived v1 email-based account fields)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-003](PRD-003-account-management.md), [PRD-006](PRD-006-username-and-authentication.md), [PRD-011](PRD-011-initial-password-and-reset.md)

## Context
Account records must carry the data needed for sign-in, authorization, administration, and audit attribution. The business owner chose username sign-in and no hard delete, so the account model must reflect a username, a role, and an active/inactive state.

## Options offered and your choice
Provided by the user in the 2026-12-15 answers (username sign-in, role assignment, enable/disable, no hard delete); no separate options were offered.

## Decision
Each user account contains at least:

- **Full name:** required.
- **Username:** required, unique, compared case-insensitively, and used for sign-in.
- **Role:** required; exactly one of System Admin or Viewer.
- **Account status:** active or inactive. A newly created account is active unless the System Admin disables it.
- **Password credential:** required; stored securely and never displayed in plain text after it is set. The password is case-sensitive.
- **Created time:** recorded automatically by the system.

Email is not the sign-in identifier (see [PRD-006](PRD-006-username-and-authentication.md)). Whether an optional contact email is needed is an open business question in the [client confirmation register](../open-questions/CLIENT-CONFIRMATION.md); no email field is required by the approved answers.

## Consequences
- Account screens show and edit the full name, username, role, and status.
- The username is the only sign-in identifier.
- A disabled account keeps its data and history.
- The account model does not require an email field.
- Technical details such as username length, password hashing, and timestamps are Engineering Planning decisions.

## Acceptance criteria
- **Given** a System Admin creating an account, **When** they provide a full name, a unique username, a role, and a password, **Then** the account is created as active.
- **Given** an account creation or edit, **When** the full name, username, role, or password is missing, **Then** the system rejects the save and identifies the missing field.
- **Given** an account creation or edit, **When** the username duplicates another account ignoring case, **Then** the system rejects the duplicate.
- **Given** a saved account, **When** its details are viewed, **Then** the password is not shown in plain text.
- **Given** a saved account, **When** its fields are inspected, **Then** it has exactly one role and an active or inactive status.
- **Given** an account, **When** it is edited, **Then** the creation time is not changed.
