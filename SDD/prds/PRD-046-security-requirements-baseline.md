# PRD-046: Security requirements baseline

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (derived from the recorded owner answers; owner direction D-04)
- **Baseline:** v2 (derived decision; consolidates approved security principles. It introduces no new owner decision beyond the recorded answers.)
- **Feature:** None (project-wide)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-003](PRD-003-account-management.md), [PRD-006](PRD-006-username-and-authentication.md), [PRD-007](PRD-007-unauthorized-access-handling.md), [PRD-009](PRD-009-minimum-one-active-admin.md), [PRD-010](PRD-010-session-duration.md), [PRD-011](PRD-011-initial-password-and-reset.md), [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-020](PRD-020-asset-photo.md), [PRD-044](PRD-044-business-audit-and-technical-logging.md)

## Context
The owner required the business analysis to cover security together with validation rules, input limits, and performance (owner direction D-04, 2026-12-16). Security principles were already approved across the access, account, session, and input decisions. This record consolidates them so no security principle sits only inside separate PRDs; it does not create new business rules.

## Options offered and your choice
Derived from the recorded owner answers (2026-12-15 and 2026-12-16); no new options were offered.

## Decision
The following security outcomes are required. Technical mechanisms — password hashing, transport protection, cookie or token design, rate limiting, headers, and secrets management — are Engineering Planning decisions and must achieve these outcomes.

1. **Backend authorization.** Every permission is enforced on the backend, not only by hiding interface elements (see [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-007](PRD-007-unauthorized-access-handling.md)). An unauthorized request is rejected with a clear message.
2. **Two roles only.** Authorization uses the two roles, System Admin and Viewer; per-user granular permissions are not in scope (see [PRD-001](PRD-001-user-roles-and-permissions.md)).
3. **Local sign-in only.** Sign-in uses a unique, case-insensitive username and a case-sensitive password. No SSO or Nafath and no self-registration (see [PRD-002](PRD-002-admin-only-account-provisioning.md), [PRD-006](PRD-006-username-and-authentication.md)).
4. **Credentials.** Passwords are stored securely and never shown in plain text after they are set; they are never written to logs (see [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-044](PRD-044-business-audit-and-technical-logging.md)). The System Admin sets and resets passwords (see [PRD-011](PRD-011-initial-password-and-reset.md)).
5. **Sessions.** Sessions expire and cannot remain active indefinitely; the duration and idle timeout are Engineering Planning decisions. Disabling an account or changing its role takes effect on the next protected request (see [PRD-010](PRD-010-session-duration.md)).
6. **Administrator safety.** At least one active System Admin must always exist; no action may leave zero active administrators. An administrator cannot disable their own account or change their own role (see [PRD-003](PRD-003-account-management.md), [PRD-009](PRD-009-minimum-one-active-admin.md)).
7. **Input validation and limits.** Required fields, text limits, category uniqueness, unique asset number, photo format and 5 MB size limit, and the Saudi Arabia location boundary are validated by the backend as well as in the interface (see [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-016](PRD-016-category-fields-and-uniqueness.md), [PRD-017](PRD-017-asset-number-generation.md), [PRD-020](PRD-020-asset-photo.md), [PRD-021](PRD-021-asset-location-requirement.md)).
8. **Logging.** Technical and security logs support diagnosis and security monitoring; passwords and credentials never appear in them, and access is restricted to authorized operators (see [PRD-044](PRD-044-business-audit-and-technical-logging.md)).
9. **Data protection.** Soft-deleted records are retained as decided; backup, restore, and data-protection mechanisms are Engineering Planning decisions (see [PRD-045](PRD-045-soft-deleted-asset-retention.md)).

## Consequences
- Security requirements are traceable to the approved PRDs that establish them.
- Engineering Planning must show how its mechanisms satisfy each outcome; the choice of mechanism remains technical.
- No new product behavior is added by this consolidation.
- A security requirement that changes a product rule needs its own owner decision and a new or updated PRD.

## Acceptance criteria
- **Given** a Viewer sending a create, edit, or delete request directly to the backend, **When** the request is processed, **Then** it is rejected regardless of the interface.
- **Given** an authenticated session, **When** the recorded timeout is reached, **Then** the session expires.
- **Given** an account that is disabled, **When** the user makes their next protected request, **Then** the request is rejected.
- **Given** an account whose role changed, **When** the user makes their next protected request, **Then** the new role governs access.
- **Given** a stored or returned account record or a log entry, **When** it is inspected, **Then** no password appears in plain text.
- **Given** the last active System Admin, **When** an action would disable that account, change its role, or otherwise leave zero active administrators, **Then** the action is blocked.
- **Given** input that violates a required field, text limit, uniqueness rule, photo format or size limit, or the Saudi boundary, **When** it is submitted directly to the backend, **Then** it is rejected.
