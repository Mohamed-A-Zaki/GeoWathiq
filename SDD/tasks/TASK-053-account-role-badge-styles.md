# TASK-053: Give System Admin and Viewer distinct role badge styles in the Accounts table

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-035](TASK-035-global-visual-check.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-003](../prds/PRD-003-account-management.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-040](../design-system/README.md#ds-040), [DS-043](../design-system/README.md#ds-043), [components.md](../design-system/components.md), [tokens.md](../design-system/tokens.md), [answer](../open-questions/ANSWERS-2026-12-20-ui-adjustments.md)
- **Touches:** frontend/src/shared/ui/badge.tsx, frontend/src/styles/theme.css, frontend/src/features/users/components/AccountsTable.tsx, frontend/src/features/users/pages/AccountsPage.test.tsx, frontend/src/shared/ui/primitives.test.tsx
- **Thread:** None
- **Issue:** [#159](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/159)

## What

Add a dark solid `roleAdmin` badge variant and render it for System Admin accounts in the Accounts table Role column, while Viewer and the self ("You") badge keep the existing light `role` badge. Per [DS-043](../design-system/README.md#ds-043): System Admin uses `color.secondary.700` background and border with white text; Viewer uses `color.secondary.50` background, `color.secondary.700` text, and border `#D3DEE8`.

**Out of scope:** Role labels, role permissions, account create/edit forms, sorting, status badges, other badge variants, and the toast close button.

## Why

On 2026-12-20 the technical owner reported in the chat that the System Admin role badge in the Accounts table renders the same light style as the Viewer badge, and asked for two distinct styles. [components.md](../design-system/components.md) Badge and [DS-043](../design-system/README.md#ds-043) define the dark `roleAdmin` variant for System Admin and keep the light `role` variant for Viewer and self. The owner chose the dark-admin/light-viewer pairing in writing on 2026-12-20.

## How

1. Add `--badge-bg-role-admin: var(--color-secondary-700)`, `--badge-fg-role-admin: var(--color-neutral-0)`, and `--badge-border-role-admin: var(--color-secondary-700)` to the Badge component tokens in `frontend/src/styles/theme.css`, and add the matching `roleAdmin` variant (`border-[var(--badge-border-role-admin)] bg-[var(--badge-bg-role-admin)] text-[var(--badge-fg-role-admin)]`) to `frontend/src/shared/ui/badge.tsx`.
2. In `frontend/src/features/users/components/AccountsTable.tsx`, render the Role cell badge with `variant="roleAdmin"` when the role is `system_admin` and `variant="role"` for `viewer`; leave the self ("You") badge on `variant="role"` and keep the localized role labels unchanged.
3. Update `frontend/src/features/users/pages/AccountsPage.test.tsx` to assert System Admin renders `data-variant="roleAdmin"` with the dark token classes while Viewer and the self badge render `data-variant="role"` with the light token classes (distinct styles in the same table); add `roleAdmin` coverage to `frontend/src/shared/ui/primitives.test.tsx`. Run the affected tests, the full frontend unit suite, type check, lint on the changed files, format check, and production build; with the running stack, spot-check `/accounts` in Arabic and English at desktop and mobile widths and verify the System Admin badge is dark with white text and the Viewer badge is light, with sufficient contrast. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the Accounts table containing both roles, **When** it renders in Arabic or English, **Then** each System Admin row shows the dark `roleAdmin` badge (`secondary-700` background, white text) and each Viewer row shows the light `role` badge (`secondary-50` background, `secondary-700` text).
- **Given** the current user's own row, **When** it renders, **Then** the self ("You") badge keeps the light `role` style and every role badge keeps its localized text.
- **Given** the badge primitive, **When** rendered with `variant="roleAdmin"`, **Then** it applies the dark token classes and full-radius badge shape.
- **Given** the updated tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the Accounts role badge problem be routed and styled?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Route a new Fix task and add a dark solid System Admin badge (`secondary-700` background, white text) while Viewer keeps the light badge (Recommended) | yes | yes |
| B | Use a green System Admin badge and neutral grey Viewer badge | | |
| C | Use an amber System Admin badge and neutral grey Viewer badge | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner in the chat on 2026-12-20 ([answer](../open-questions/ANSWERS-2026-12-20-ui-adjustments.md)).

## Spec changes

- [DS-043](../design-system/README.md#ds-043) adds the distinct role badge styles; [components.md](../design-system/components.md) Badge and [tokens.md](../design-system/tokens.md) Badge are updated with the `roleAdmin` variant.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/styles/theme.css | Modified | Added the `roleAdmin` badge component tokens: `--badge-bg-role-admin: var(--color-secondary-700)`, `--badge-fg-role-admin: var(--color-neutral-0)`, and `--badge-border-role-admin: var(--color-secondary-700)`, keeping the existing light `role` tokens unchanged (How step 1) |
| frontend/src/shared/ui/badge.tsx | Modified | Added the `roleAdmin` variant (`border-[var(--badge-border-role-admin)] bg-[var(--badge-bg-role-admin)] text-[var(--badge-fg-role-admin)]`) alongside the existing light `role` variant (How step 1) |
| frontend/src/features/users/components/AccountsTable.tsx | Modified | Role cell renders `variant="roleAdmin"` for `system_admin` and `variant="role"` for other roles, keeping the localized role label; the self badge in the name cell stays `variant="role"` (How step 2) |
| frontend/src/features/users/pages/AccountsPage.test.tsx | Modified | Updated the System Admin expectation to `data-variant="roleAdmin"` with the dark token classes and asserts Viewer and the self badge keep `data-variant="role"` with the light token classes (How step 3) |
| frontend/src/shared/ui/primitives.test.tsx | Modified | Added `role` and `roleAdmin` badge variants to the badge primitive test, asserting each applies its token classes and full-radius shape and that `roleAdmin` does not use the light `role` background (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the Accounts table containing both roles, When it renders in Arabic or English, Then each System Admin row shows the dark `roleAdmin` badge (`secondary-700` background, white text) and each Viewer row shows the light `role` badge (`secondary-50` background, `secondary-700` text). | Playwright walked all five `/accounts` pages (50 rows) in `en` and `ar` at 1440?900 and 390?844: in every run 10 System Admin rows rendered `data-variant="roleAdmin"` with computed background `rgb(44, 71, 92)`, white text, matching border, and 9.71:1 contrast; 40 Viewer rows rendered `data-variant="role"` with background `rgb(237, 241, 245)`, text `rgb(44, 71, 92)`, border `rgb(211, 222, 232)`, and 8.55:1 contrast; each row kept its localized role label (`System Admin` / `???? ??????`, `Viewer` / `?????? ?????????`) (screenshots `task053/accounts-viewers-{en,ar}-{desktop,mobile}.png`, `accounts-admins-{en,ar}-{desktop,mobile}.png`) | Pass |
| 2 | Given the current user's own row, When it renders, Then the self ("You") badge keeps the light `role` style and every role badge keeps its localized text. | On the `admin.02` self row in all four runs the self badge rendered with the localized text (`You` / `?????`), `data-variant="role"`, light `rgb(237, 241, 245)` background and `rgb(44, 71, 92)` text; `AccountsPage.test.tsx` asserts the self badge and Viewer keep `data-variant="role"` with the light token classes | Pass |
| 3 | Given the badge primitive, When rendered with `variant="roleAdmin"`, Then it applies the dark token classes and full-radius badge shape. | `primitives.test.tsx` renders both `role` and `roleAdmin`, asserting `data-variant="roleAdmin"`, `rounded-[var(--badge-radius)]`, `border-[var(--badge-border-role-admin)]`, `bg-[var(--badge-bg-role-admin)]`, `text-[var(--badge-fg-role-admin)]`, and absence of the light `role` background | Pass |
| 4 | Given the updated tests, full frontend unit suite, type check, lint, format check, and production build, When they run after the change, Then all pass. | Targeted run of `AccountsPage.test.tsx` and `primitives.test.tsx`: 29/30 pass with only the pre-existing reset-password dialog test failure documented under Deviations; full suite 646/649 pass with only the same 3 pre-existing unrelated failures; `tsc -b --noEmit`, `eslint` on the changed TS/TSX files, `prettier --check` on the changed TS/TSX files, and `vite build` pass | Pass (pre-existing failures noted) |

Commands run: `node node_modules/vitest/vitest.mjs run src/features/users/pages/AccountsPage.test.tsx src/shared/ui/primitives.test.tsx`; full `node node_modules/vitest/vitest.mjs run` (646 passed, 3 failed as noted); `node node_modules/typescript/bin/tsc -b --noEmit`; `node node_modules/eslint/bin/eslint.js` on the changed TS/TSX files; `node node_modules/prettier/bin/prettier.cjs --check` on the changed TS/TSX files (not `theme.css`, whose committed uppercase hex literals are asserted verbatim by `theme.test.ts` and `markers.test.ts`); `node node_modules/vite/bin/vite.js build`; temporary Playwright script `C:\\Users\\Lenovo\\AppData\\Local\\Temp\\opencode\\verify_053_badges.js` against `http://localhost:5173` covering all five `/accounts` pages in `en`/`ar` at 1440?900 and 390?844 (`issues=0`, 50 rows per run, no page or console errors); `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, `index`.

### Deviations
- None in the implementation. Full-suite failures are the same pre-existing unrelated ones recorded for [TASK-046](TASK-046-custom-date-picker.md), [TASK-047](TASK-047-fix-dialog-footer-clipping.md), [TASK-048](TASK-048-table-action-tooltips.md), [TASK-049](TASK-049-account-status-confirm-dialog.md), [TASK-050](TASK-050-asset-form-discard-changes-dialog.md), [TASK-051](TASK-051-table-cell-alignment.md), and [TASK-052](TASK-052-toast-close-button.md): `env.test.ts` from the local git-ignored `frontend/.env` value `VITE_API_BASE_URL=http://localhost:3000/api/v1`, and `ResetPasswordDialog.test.tsx` + `AccountsPage.test.tsx` (the reset-password dialog test) from the pre-existing uncommitted edit in `ResetPasswordDialog.tsx` that comments out the info alert (preserved untouched).
- Local environment note (same as [TASK-052](TASK-052-toast-close-button.md)): `admin.01` was `inactive` in the local database during verification, so browser verification signed in as the active System Admin `admin.02` with the same demo password; no account state was changed by this task.

### Follow-ups
- None.
