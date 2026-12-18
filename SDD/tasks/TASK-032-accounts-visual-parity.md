# TASK-032: Align the Accounts administration screen and dialogs with the approved prototype under DS-040

- **Status:** Blocked
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md)
- **Blocked by:** Q1 not approved: this task's Q1 is `Not decided yet` ([visual-parity answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md)); dependencies not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md); clear when the technical owner records a written Q1 answer and both dependencies are `Done`.
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-003](../prds/PRD-003-account-management.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [DS-001](../design-system/README.md#ds-001), [DS-002](../design-system/README.md#ds-002), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-008](../design-system/README.md#ds-008), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023), [DS-024](../design-system/README.md#ds-024), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-031](../design-system/README.md#ds-031), [DS-034](../design-system/README.md#ds-034), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/users, frontend/src/shared/i18n/locales/ar/users.json, frontend/src/shared/i18n/locales/en/users.json
- **Thread:** None
- **Issue:** [#138](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/138)

## What

Bring the Accounts page (info alert, table, badges, pagination, row actions) and its create/edit/reset-password dialogs to visual parity with the approved prototype under [DS-040](../design-system/README.md#ds-040) without changing account rules or API behavior.

**Out of scope:** Backend account endpoints and rules, token/primitive internals ([TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)), shell layout ([TASK-030](TASK-030-app-shell-visual-parity.md)), and final cross-screen verification ([TASK-035](TASK-035-global-visual-check.md)).

## Why

[DS-040](../design-system/README.md#ds-040) makes the prototype's layout, ordering, colors, and components binding for all eight screens excluding demo-only elements. The Accounts screen combines list, badges, counters, alerts, and three dialogs, so its prototype alignment must be verified as a whole while keeping the approved account rules and copy.

## How

1. Restyle `AccountsPage` to the prototype Accounts screen: page header (title/subtitle, Add account action for System Admin), the `never_logged · edit_no_password` info alert (product copy), card with the accounts table and pagination. Use prototype columns in order: full name (with self badge on the current user's row), username, role badge, status badge (active/inactive with dot/glyph + text), created date `DD/MM/YYYY`, and actions.
2. Restyle row actions as prototype icon buttons: edit, reset password (`key` icon), and enable/disable power toggle (disabled for the current user's own row); keep localized accessible names including row identity, 44px touch hit areas, and no delete action. Use the shared dialog shell (max-width 460px) and `shadow.lg`.
3. Restyle the Create account dialog: edit-mode info alert and self-edit warning alert where applicable, full name field with `0/100` counter, username field with `0/50` counter, role and status selects (disabled for self where required), initial password field with `0/128` counter on create only, general error alert, cancel and save buttons; keep validation/limits and focus behavior from [TASK-020](TASK-020-accounts-administration-frontend.md).
4. Restyle the Edit account dialog: no password field, prototype info alert explaining edit/no-password separation, self-edit warning alert when editing self, counters and disabled controls as required; preserve existing mutation behavior and error mapping.
5. Restyle the Reset password dialog: prototype info alert, account name + username context line, new-password field with `0/128` counter, cancel and reset button with key icon; keep no forced input direction (remove any `dir="ltr"`/`dir="auto"` if present), 44px hit areas, and localized errors.
6. Update AccountsPage and dialog tests for prototype classes, column order, badge styles, icon action buttons, counters, disabled self controls, and dialog shell; run frontend typecheck, lint, format:check, tests, and build.

## Acceptance criteria

- **Given** a System Admin opens the Accounts page in Arabic and English, **When** compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), **Then** the page header, info alert, table columns/order/badges/self badge, icon actions, and pagination match the prototype excluding demo-only elements.
- **Given** the current user's own row, **When** actions render, **Then** edit and reset password remain available with localized names, the enable/disable toggle is disabled, and no delete action exists; the Viewer still cannot reach the page.
- **Given** the Create and Edit account dialogs, **When** opened, **Then** they use the 460px dialog shell, proper alerts (edit info and self warning where applicable), full-name/username counters, role/status controls with self restrictions, initial password only on create, and localized inline/general errors.
- **Given** the Reset password dialog, **When** opened, **Then** it shows the info alert, account context line, new-password field with `0/128` counter, and key-icon reset action matching the prototype.
- **Given** Arabic RTL and English LTR, **When** the Accounts page and dialogs render, **Then** inputs and layout follow page direction with no forced `dir` attribute and no clipped controls at mobile widths.
- **Given** the accounts frontend code, **When** typecheck, lint, format:check, tests, and build run, **Then** all pass.

## Blockers

- Q1 not approved: [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md) records the visual-parity route only; this task's Q1 awaits the technical owner's written answer.
- Dependencies not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md).

## Open questions

- Should [TASK-032](TASK-032-accounts-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? : recommended: option A (see Planning decisions)

## Planning decisions

**Q1:** Should [TASK-032](TASK-032-accounts-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).
