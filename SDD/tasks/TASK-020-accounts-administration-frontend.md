# TASK-020: Build System Admin account management screens with password-free editing, separate password reset, and admin-safety messages

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-009](TASK-009-accounts-administration-backend.md)
- **Blocked by:** Q1 task-planning approval not recorded; Product Design / linked DS visual approval not recorded; dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-009](TASK-009-accounts-administration-backend.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-003](../prds/PRD-003-account-management.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-010](../ARCHITECTURE.md#arch-010), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-021](../ARCHITECTURE.md#arch-021), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-036](../ARCHITECTURE.md#arch-036), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-039](../ARCHITECTURE.md#arch-039), [ARCH-041](../ARCHITECTURE.md#arch-041), [DB-003](../DATABASE.md#db-003), [DB-004](../DATABASE.md#db-004), [DB-009](../DATABASE.md#db-009), [DB-016](../DATABASE.md#db-016), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-022](../design-system/README.md#ds-022), [DS-023](../design-system/README.md#ds-023), [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-028](../design-system/README.md#ds-028), [DS-030](../design-system/README.md#ds-030), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039)
- **Touches:** frontend/src/features/users, frontend/src/shared/i18n/locales/ar/users.json, frontend/src/shared/i18n/locales/en/users.json
- **Thread:** None

## What

Create the System Admin-only Accounts screen with paginated sorting, account creation, password-free profile/role/status editing, a separate password reset dialog, and localized handling of duplicate username, self-action, and last-active-admin errors.

**Out of scope:** Backend account endpoints ([TASK-009](TASK-009-accounts-administration-backend.md)), sign-in/session handling ([TASK-002](TASK-002-auth-and-session-backend.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md)), and account deletion (not in scope; no delete control exists).

## Why

[PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) separates account editing from password reset; [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-003](../prds/PRD-003-account-management.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), and [PRD-009](../prds/PRD-009-minimum-one-active-admin.md) define create, edit, enable/disable, reset, self-protection, and last-active-admin protection; [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) fixes list pagination and sorting, and [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)/005/041 require bilingual responsive admin UI.

## How

1. Export an `/accounts` route manifest under `frontend/src/features/users/` restricted to `system_admin`, consumed by the feature-manifest router from [TASK-007](TASK-007-signin-and-route-guards-frontend.md); a Viewer reaching it sees the shared localized not-authorized view from [TASK-007](TASK-007-signin-and-route-guards-frontend.md).
2. Add API hooks in `frontend/src/features/users/api/` for `GET /api/v1/users` (page, sort, order), create, update (`PATCH`), and reset-password (`POST /:id/reset-password`); parse the shared error envelope and invalidate `['users']` queries after mutations, with query keys including list parameters.
3. Build `AccountsPage` with a responsive table showing full name, username, role, status, created date formatted `DD/MM/YYYY` in Asia/Riyadh, and row actions; use shared sortable headers (name, created date, default created date descending) and shared pagination (`pageSize` 10, range line, numbered pages with ellipses, previous/next following reading direction); handle loading, error with retry, empty, and out-of-range page clamping from the response.
4. Create dialog fields: full name (required trimmed 1–100 code points), username (required trimmed 3–50 ASCII `A-Z a-z 0-9 . _ -`, no spaces), role select (`system_admin`, `viewer`), initial password (8–128 printable characters, never prefilled, not logged, not echoed after submit), and status defaulting to `active`; mirror [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) validation and focus the first invalid field.
5. Edit dialog fields: full name, username, role, and status only — no password input, no password property in the PATCH body; add a separate 'Reset password' action opening its own dialog with a new password and confirmation (not prefilled, no forced change), calling the reset endpoint and closing with a success toast without displaying the password.
6. Map server errors to localized messages: `USERNAME_TAKEN` to the username field, `SELF_ACTION_NOT_ALLOWED` and `LAST_ACTIVE_ADMIN` on the relevant dialog/action, 403 to not-authorized, 401 to sign-in redirect; keep no delete action anywhere (no account is ever removed), and disable self role/status controls only as a convenience while still displaying server-enforced errors.
7. Add Vitest/RTL tests for route role guard, list sort/page/clamp, create validation boundaries and default active status, edit with no password field and PATCH payload excluding password, reset dialog separate from edit with no prefill, success invalidation, duplicate/self/last-admin error mapping, Viewer blocked, loading/empty/error states, RTL pagination direction, and Arabic/English labels.

## Acceptance criteria

- **Given** a System Admin visits `/accounts`, **When** the list loads, **Then** rows show name, username, role, status, and Riyadh-formatted created date with 10 rows per page, default newest created first, sortable by name and created date, and reading-direction pagination controls; **Given** a Viewer, **Then** the localized not-authorized view appears.
- **Given** the create dialog, **When** valid full name, username, role, and password are submitted, **Then** the request succeeds, status defaults to active, the list refreshes, and the password is no longer present in any form field or DOM text.
- **Given** 2-code-point, whitespace-only, or non-ASCII/spaced usernames, or passwords outside 8–128 printable characters, **When** submitted, **Then** localized field validation blocks the request with matching messages.
- **Given** the edit dialog, **When** opened, **Then** it contains no password input and the submitted `PATCH` body contains no password; **When** role or status changes, **Then** the list refreshes with the updated values and no account delete control exists.
- **Given** the reset-password dialog, **When** a valid new password is submitted, **Then** it is sent only to the reset endpoint, succeeds with a toast, never appears prefilled or displayed, and leaves profile fields unchanged.
- **Given** the server returns `USERNAME_TAKEN`, `SELF_ACTION_NOT_ALLOWED`, or `LAST_ACTIVE_ADMIN`, **When** the mutation fails, **Then** the localized message appears in the relevant dialog or action area and the list remains consistent.
- **Given** more than 10 accounts, **When** sorting or paging and the requested page is beyond the last page after refetch, **Then** the response's clamped page is shown and pagination reflects it; **Given** zero accounts, **Then** the empty state appears without pagination.
- **Given** the accounts screen code, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Product Design visual approval not recorded: the linked design-system decisions remain `Not approved` until the client records written visual approval ([product-design/README.md](../product-design/README.md)).
- Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-009](TASK-009-accounts-administration-backend.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-020 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-020 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
