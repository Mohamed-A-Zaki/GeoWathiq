# PRD-006: Username and authentication

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it replaces the archived v1 email sign-in record)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-003](PRD-003-account-management.md), [PRD-010](PRD-010-session-duration.md), [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md)

## Context
Users must sign in to access GeoWathiq. The business owner changed the identifier from email to username, so the account model, validation, and support process must use a username consistently.

## Options offered and your choice
**Question (BQ-005):** What identifier does a user sign in with?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Email address (v1) | ✅ | |
| B | Username chosen by the admin | | ✅ |
| C | Employee/national ID | | |
| D | Mobile number | | |
| E | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-15 (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
Users sign in with a username and a password. The username is unique and is compared case-insensitively: two usernames that differ only by letter case are the same username. The password is case-sensitive. The System Admin sets the initial password when creating the account and can reset it per [PRD-003](PRD-003-account-management.md).

A sign-in attempt with an unknown username or a wrong password is rejected with a generic message that does not reveal whether the username exists. A disabled account cannot sign in. The username is not an email address; an email address is not required for sign-in.

The exact username length, allowed characters, normalization, and reserved-name rules are Engineering Planning decisions (TQ). They must preserve the business rules above.

## Consequences
- The account model uses a username as the sign-in identifier; email is not part of the current sign-in flow.
- Username uniqueness is enforced case-insensitively, including while an account is disabled.
- Password comparison is case-sensitive.
- The generic error prevents account enumeration.
- The System Admin can reset a forgotten password; there is no self-service recovery in the current scope.

## Acceptance criteria
- **Given** an active account with a known password, **When** the user signs in with the correct username and password, **Then** the system authenticates the user and grants access according to their role.
- **Given** an active account, **When** the user signs in with the correct username in a different letter case, **Then** the system authenticates the user.
- **Given** an active account, **When** the user enters the correct password with a different letter case, **Then** the system rejects the sign-in.
- **Given** a sign-in attempt, **When** the username is unknown or the password is wrong, **Then** the system denies access and shows a generic invalid-credentials message without revealing which field was wrong.
- **Given** a System Admin creating an account, **When** they enter a username already used by another account, ignoring case, **Then** the system rejects the duplicate and shows a clear validation error.
- **Given** a disabled account, **When** the user enters the correct username and password, **Then** the system denies access.
- **Given** a person with no account, **When** they attempt to sign in, **Then** the system denies access.
