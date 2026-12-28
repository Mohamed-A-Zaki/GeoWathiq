# TASK-032: Align the Accounts administration screen and dialogs with the approved prototype under DS-040

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md)
- **Blocked by:** None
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

None. All listed dependencies are `Done` (Q1 approved 2026-12-18, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Open questions

None

## Planning decisions

**Q1:** Should [TASK-032](TASK-032-accounts-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/users/pages/AccountsPage.tsx | Updated | Added the prototype page-header with Add account action, the `neverLogged · editNoPassword` info alert with icon, and the card wrapping the accounts table and pagination bar while preserving loading, empty, error, and not-authorized states (How step 1) |
| frontend/src/features/users/components/AccountsTable.tsx | Updated | Prototype column order (full name with self badge, username in `BidiText`, role badge, status badge, created date, actions) and inline ghost icon actions (edit, reset password, enable/disable power toggle disabled for self with localized tooltip) plus 44px touch hit areas; no delete action (How steps 1-2) |
| frontend/src/features/users/components/CharacterCounter.tsx | Created | Shared account-form `data-slot="field-counter"` live code-point counter `x/max` in tabular numerals with over-limit danger styling (How steps 3-5) |
| frontend/src/features/users/components/CreateUserDialog.tsx | Updated | Removed the `activeByDefault` paragraph, added prototype help text and counters for full name `0/100`, username `0/50`, initial password `0/128`, tightened form spacing, and kept validation, payload (no `status`), and focus behavior (How step 3) |
| frontend/src/features/users/components/EditUserDialog.tsx | Updated | Added the edit-separation info alert, self-edit warning alert, help text and counters for name/username, responsive two-column role/status grid, no password field, and unchanged mutation/error mapping (How step 4) |
| frontend/src/features/users/components/ResetPasswordDialog.tsx | Updated | Added the info alert, account name/username (`BidiText`) context line, new-password help text and `0/128` counter, key-icon submit, and kept confirm-password validation and reset behavior with no forced input direction (How step 5) |
| frontend/src/features/users/pages/AccountsPage.test.tsx | Updated | Prototype layout, card/pagination bar, badges, self-row actions/tooltip, info alert, dialog opening, Arabic RTL, sorting, pagination, error, and empty-state assertions (How step 6) |
| frontend/src/features/users/components/CreateUserDialog.test.tsx | Updated | Help text, counters (including live code-point updates and over-limit styling), removed active-by-default copy, no status select, no forced `dir`, validation, payload, error, and password-clear assertions (How step 6) |
| frontend/src/features/users/components/EditUserDialog.test.tsx | Updated | Info/self-warning alerts, self-disabled role/status, counters, no password field, unchanged error/payload assertions (How step 6) |
| frontend/src/features/users/components/ResetPasswordDialog.test.tsx | Updated | Info alert, context line with `BidiText`, `0/128` counter, key-icon submit, no forced `dir`, validation, payload, error, and clear assertions (How step 6) |
| frontend/src/shared/i18n/locales/en/users.json | Updated | English prototype keys for info alert text, self badge, named row actions, dialog alerts, field hints, and reset context (How steps 1-5) |
| frontend/src/shared/i18n/locales/ar/users.json | Updated | Arabic equivalents of the new prototype keys (How steps 1-5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a System Admin opens the Accounts page in Arabic and English, When compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), Then the page header, info alert, table columns/order/badges/self badge, icon actions, and pagination match the prototype excluding demo-only elements. | `AccountsPage.test.tsx > shows 10 of 25 accounts with prototype columns, badges, info alert, icon actions, and pagination`; `AccountsPage.test.tsx > renders Arabic labels and mirrored pagination chevrons`; `AccountsPage.test.tsx` sorting, pagination, loading/empty/error and not-authorized tests. | Pass |
| 2 | Given the current user's own row, When actions render, Then edit and reset password remain available with localized names, the enable/disable toggle is disabled, and no delete action exists; the Viewer still cannot reach the page. | `AccountsPage.test.tsx` self-row assertions: `Edit User 1`, `Reset password for User 1`, disabled `Disable User 1` with `cannotSelfDisable` tooltip, no delete button; `router.test.tsx` Viewer `/accounts` guard path; `AccountsPage.test.tsx` Arabic action names. | Pass |
| 3 | Given the Create and Edit account dialogs, When opened, Then they use the 460px dialog shell, proper alerts (edit info and self warning where applicable), full-name/username counters, role/status controls with self restrictions, initial password only on create, and localized inline/general errors. | `CreateUserDialog.test.tsx` shell, empty fields, hints/counters, live counter, validation, payload, error and password-clear tests; `EditUserDialog.test.tsx` shell, info/self alerts, no password, self-disabled selects, counters, payload, and error tests. | Pass |
| 4 | Given the Reset password dialog, When opened, Then it shows the info alert, account context line, new-password field with `0/128` counter, and key-icon reset action matching the prototype. | `ResetPasswordDialog.test.tsx > is separate from profile editing, shows the info note and context line, and never prefills the passwords`; counter, validation, payload, error and clear tests. | Pass |
| 5 | Given Arabic RTL and English LTR, When the Accounts page and dialogs render, Then inputs and layout follow page direction with no forced `dir` attribute and no clipped controls at mobile widths. | `AccountsPage.test.tsx` RTL/default-direction and `BidiText` assertions; dialog tests assert no `dir` attributes on inputs/dialog; responsive grid/spacing classes use logical layout tokens. Full responsive/E2E verification remains [TASK-035](TASK-035-global-visual-check.md). | Pass |
| 6 | Given the accounts frontend code, When typecheck, lint, format:check, tests, and build run, Then all pass. | `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test`, `yarn build`. | Pass |

Commands run from `frontend/`: `yarn typecheck` : passed; `yarn lint` : passed; `yarn format:check` : passed; `yarn test` : 72 files / 590 tests passed; `yarn build` : passed (`tsc -b && vite build`, existing chunk-size warning only). Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is **frontend behavior** (Accounts page/dialog markup, counters, and styling), so the "Frontend behavior" row applies: affected users-feature tests, type-check, and lint ran during editing; the full frontend unit suite, type-check, lint, build, and full format check ran before `Done`.

### Deviations
- The Create account dialog keeps no status select and its create payload still excludes `status`, because account status defaults to active on the server ([PRD-003](../prds/PRD-003-account-management.md), [TASK-020](TASK-020-accounts-administration-frontend.md)); the prototype modal's status markup is create/edit demo markup. The old "New accounts are active by default." paragraph was removed to match the prototype shell.
- Existing approved product copy was kept where the prototype uses shorter demo labels (for example the page title/subtitle, `Create account`, `Save changes`, and `Reset password` labels), per the [DS-040](../design-system/README.md#ds-040) copy rule that product copy wins over demo labels; only new keys needed for prototype info alerts, hints, counters, named action labels, and reset context were added to the users locales.
- The Edit account role and status selects are placed in a responsive two-column grid on `sm+` to match the prototype modal layout while keeping the existing self-disable hints and mutation behavior unchanged.

### Follow-ups
- `e2e/users.spec.ts` and `e2e/responsive.spec.ts` still click the removed `Actions` dropdown/menuitem controls for the Accounts screen; `e2e/` is owned by in-progress [TASK-023](TASK-023-test-harness-and-measurement.md) and outside this task's `Touches`. (Both test files and all test tooling were removed on 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md).)
- [TASK-033](TASK-033-categories-visual-parity.md) and [TASK-035](TASK-035-global-visual-check.md) remain in progress/blocked per their own records; this task is Done.
