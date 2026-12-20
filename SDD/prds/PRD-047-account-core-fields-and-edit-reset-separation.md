# PRD-047: Account core fields and edit/reset separation

- **Status:** Approved
- **Date:** 2026-12-16
- **Baseline:** v2 (current decision; supersedes [PRD-012](PRD-012-account-core-fields.md))
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-003](PRD-003-account-management.md), [PRD-006](PRD-006-username-and-authentication.md), [PRD-011](PRD-011-initial-password-and-reset.md), [PRD-012](PRD-012-account-core-fields.md) (superseded), [PRD-039](PRD-039-first-release-scope-and-exclusions.md), [PRD-046](PRD-046-security-requirements-baseline.md)
- **Sources:** Owner answer BQ-037 recorded in [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md), and owner implementation note N-01 recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)

## Context
Account records must carry the data needed for sign-in, authorization, administration, and attribution. The business owner chose username sign-in (no email field) and enable/disable instead of account deletion. On 2026-12-16 the business owner approved the Business Analysis stage with implementation note N-01: editing account data must be separate from resetting a password, so a normal edit does not force the administrator to set a new password. This record supersedes [PRD-012](PRD-012-account-core-fields.md) and keeps the earlier decision traceable.

## Options offered and your choice

**Question (BQ-037, 2026-12-16):** Is an email address needed on an account?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Email mandatory as the sign-in identifier (v1) | | |
| B | No email field, mandatory or optional; account uses username, full name, password, role, status | ✅ | ✅ |
| C | Optional email field shown only for contact | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-16 (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

**Question (N-01, 2026-12-16):** How are account-data edits and password changes handled?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Editing account data does not ask for a password; password reset is a separate action | ✅ | ✅ |
| B | Saving any account edit requires setting a new password | | |
| C | A password field is always optional on the edit form and changes the password when filled | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by owner implementation note N-01 in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md).

## Decision
Each user account contains:

- **Full name:** required.
- **Username:** required, unique across all accounts (including disabled accounts) when compared case-insensitively, and used for sign-in.
- **Role:** required; exactly one of System Admin or Viewer.
- **Account status:** active or inactive. A newly created account is active unless the System Admin disables it.
- **Password credential:** required when the account is created; stored securely and never displayed in plain text after it is set. Comparison is case-sensitive.
- **Created time:** recorded automatically by the system.

No email field is part of an account in the current scope, neither mandatory nor optional. Email is not collected, stored, or used as a sign-in identifier.

**Editing account data is separate from resetting a password (N-01).**

- Normal account creation collects the initial password once, per [PRD-011](PRD-011-initial-password-and-reset.md).
- Editing an existing account's full name, username, role, or status does not require, request, or change a password. The edit form has no password field.
- Password reset is its own explicit action for an existing account. It sets a new password and never displays it in plain text. An account-data save never resets or clears the password.
- No forced password change occurs at first sign-in.

The exact maximum username length, allowed username characters, and any category-name limits are technical validation choices proposed in [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) and the [Project Technical Specification](../engineering-plan/PROJECT-TECHNICAL-SPEC.md#validation-and-input-limits), to be approved before implementation. They must preserve the business rules above and are enforced by the backend as well as shown in the interface.

## Consequences
- Account forms show full name, username, role, and status; they show no email field and no password field on edit.
- Creating an account includes the initial password; resetting a password is a separate action that does not alter name, username, role, or status.
- The username is the only sign-in identifier.
- A disabled account keeps its data and history and continues to reserve its username.
- The account model has no email field and no forced-password-change flag; adding either later would need a new decision.
- Username format and length limits, password hashing, and timestamps are carried by Engineering Planning decisions.

## Acceptance criteria
- **Given** a System Admin creating an account, **When** they provide a full name, a unique username, a role, and an initial password, **Then** the account is created as active without an email field.
- **Given** an account creation or edit form, **When** it is displayed, **Then** it shows no email field and no forced-password-change control.
- **Given** a saved account, **When** it is inspected, **Then** it has exactly one role, an active or inactive status, and no email value.
- **Given** a System Admin editing another account's full name, username, role, or status, **When** they save without entering any password, **Then** the edit succeeds and the stored password is unchanged.
- **Given** an account edit form for an existing account, **When** it is displayed, **Then** it contains no password field.
- **Given** an existing account, **When** the System Admin uses the separate reset-password action and sets a new password, **Then** the new password is required at the next sign-in, the old password no longer works, and the account's name, username, role, and status are unchanged.
- **Given** a password set at creation or reset, **When** any account screen or log is viewed, **Then** the password is never shown in plain text.
- **Given** an account or attempt to create one with a missing full name, username, role, or (at creation) password, **When** the form is saved, **Then** the backend rejects the save and identifies the missing field.
- **Given** a Username that equals another account's username when letter case is ignored, **When** the account is created or edited, **Then** the backend rejects the duplicate, including when the other account is disabled.
- **Given** an account, **When** its username is edited, **Then** the creation time does not change and the next sign-in uses the new username.
