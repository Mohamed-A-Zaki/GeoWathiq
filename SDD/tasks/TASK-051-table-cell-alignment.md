# TASK-051: Align table cell text and headers to the page direction in the Accounts and Categories tables

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-033](TASK-033-categories-visual-parity.md), [TASK-035](TASK-035-global-visual-check.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-018](../design-system/README.md#ds-018), [DS-031](../design-system/README.md#ds-031), [DS-040](../design-system/README.md#ds-040), [components.md](../design-system/components.md), [rtl-and-i18n.md](../design-system/rtl-and-i18n.md), [answer](../open-questions/ANSWERS-2026-12-20-ui-adjustments.md)
- **Touches:** frontend/src/features/users/components/AccountsTable.tsx, frontend/src/features/categories/components/CategoriesTable.tsx, frontend/src/features/users/pages/AccountsPage.test.tsx, frontend/src/features/categories/pages/CategoriesPage.test.tsx
- **Thread:** None
- **Issue:** [#157](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/157)

## What

Make table text and column headers align to the page direction in both locales: all cell content aligns left in English (LTR) and right in Arabic (RTL), matching its column header, regardless of whether the cell text is Arabic, English, or mixed. Fix the Accounts table Username column and the Categories table Arabic-name and English-name columns, which currently force `text-end` or let a block-level `<bdi>` align by the content script instead of the page direction.

**Out of scope:** Table column order, sorting, pagination, typography, colors, the shared `Table` primitive markup, tooltips, dialogs, data fetching, and the role/status badges. Asset and dashboard tables are already start-aligned and stay unchanged.

## Why

On 2026-12-20 the technical owner reported in the chat with English screenshots of `/accounts` and `/categories` that table alignment is wrong: English/LTR text must align left and Arabic/RTL text must align right. The screenshots show the Username values right-aligned under a left-aligned header, the English-name values right-aligned under a left-aligned header, and the Arabic-name column mixing left and right alignment because each Arabic value renders right-aligned while English values render left-aligned. [components.md](../design-system/components.md) Table requires start-aligned headers and cells and states "RTL: logical column order; no cell forces direction"; [DS-031](../design-system/README.md#ds-031) and [DS-018](../design-system/README.md#ds-018) require page-level direction with logical properties. The current `text-end` classes on the Username and English-name cells, and the block-level `<bdi>` (whose implicit `dir="auto"`) on the category-name cells, break that rule.

## How

1. In `frontend/src/features/categories/components/CategoriesTable.tsx`, render the Arabic-name and English-name cell text inside a block wrapper that inherits the page direction and uses start alignment (`text-start`, no `text-end`), keeping `<BidiText>` inline inside the wrapper for script isolation; preserve the current font weights and text colors. Leave the wrapping description cell as a normal page-direction block.
2. In `frontend/src/features/users/components/AccountsTable.tsx`, apply the same wrapper pattern to the Username cell so the `<BidiText>` token is isolated without its own block direction forcing alignment; remove `text-end` and keep `whitespace-nowrap`, tabular numerals, and the text color.
3. Update `frontend/src/features/users/pages/AccountsPage.test.tsx` and `frontend/src/features/categories/pages/CategoriesPage.test.tsx` to assert the wrappers use `text-start` and never `text-end` (and that the Username/name cells still render the `<bdi>` isolation). Run the affected tests, the full frontend unit suite, type check, lint on the changed files, format check, and production build; with the running stack, spot-check `/accounts` and `/categories` in Arabic and English at desktop and mobile widths and verify the computed `text-align` of both headers and cells resolves to left in English and right in Arabic for Arabic, English, and mixed text. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the Accounts table in English (LTR), **When** it renders, **Then** the Username header and every username value align left with the column start, and no username cell forces end alignment.
- **Given** the Accounts table in Arabic (RTL), **When** it renders, **Then** the Username header and every username value align right with the column start.
- **Given** the Categories table in English (LTR), **When** it renders, **Then** the Arabic-name and English-name headers and all their values (Arabic, English, or mixed script) align left; **Given** Arabic (RTL), **Then** they align right.
- **Given** the affected pages and updated tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the reported table alignment problem be routed and fixed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Route a new Fix task and align every table header/cell to the page direction (start in LTR, end in RTL) while keeping `<bdi>` isolation inline (Recommended) | yes | yes |
| B | Keep the current alignments and only note them | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner in the chat on 2026-12-20 as part of the three-task routing choice ([answer](../open-questions/ANSWERS-2026-12-20-ui-adjustments.md)).

## Spec changes

- None. [components.md](../design-system/components.md) Table already requires start alignment and forbids cells forcing direction; this task restores that existing contract.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/users/components/AccountsTable.tsx | Modified | Wrapped the Username cell in a page-direction block (`div` with `text-start whitespace-nowrap text-[13px] text-[var(--color-text-primary)] tabular-nums`) and kept `<BidiText>` inline inside it, removing the block `text-end` from the `<bdi>` (How step 2) |
| frontend/src/features/categories/components/CategoriesTable.tsx | Modified | Wrapped the Arabic-name and English-name cells in page-direction blocks (`div` with `text-start` and the existing font weight/color) with inline `<BidiText>` inside, removing the block wrapper and `text-end` from the `<bdi>` (How step 1) |
| frontend/src/features/users/pages/AccountsPage.test.tsx | Modified | Asserts the Username `<bdi>` is inline (not `block`/`text-end`) inside a `text-start` wrapper without `text-end` (How step 3) |
| frontend/src/features/categories/pages/CategoriesPage.test.tsx | Modified | Asserts both category-name `<bdi>` values are inline (not `block`/`text-end`) inside `text-start` wrappers without `text-end` (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the Accounts table in English (LTR), When it renders, Then the Username header and every username value align left with the column start, and no username cell forces end alignment. | `AccountsPage.test.tsx` Username assertions pass; Playwright on `/accounts` in `en` at 1440?900 and 390?844 confirmed the header and all 10 username cells resolve to `text-align: left` and each `<bdi>` left edge equals the cell content left (screenshots `task051/accounts-en-desktop.png`, `accounts-en-mobile.png`) | Pass |
| 2 | Given the Accounts table in Arabic (RTL), When it renders, Then the Username header and every username value align right with the column start. | Playwright on `/accounts` in `ar` at 1440?900 and 390?844 confirmed the header and all 10 username cells resolve to `text-align: right`, each `<bdi>` right edge equals the cell content right, and all first-row cells align right (screenshots `task051/accounts-ar-desktop.png`, `accounts-ar-mobile.png`) | Pass |
| 3 | Given the Categories table in English (LTR), When it renders, Then the Arabic-name and English-name headers and all their values align left; Given Arabic (RTL), Then they align right. | `CategoriesPage.test.tsx` assertions pass; Playwright on `/categories` in `en` and `ar` at 1440?900 and 390?844 confirmed the name headers and all rows (Arabic, English, and mixed values, e.g. `Lois O'Connor` in the Arabic-name column) resolve to left in English and right in Arabic with each `<bdi>` at the cell content start and every first-row cell aligned to the page direction (screenshots `task051/categories-{en,ar}-{desktop,mobile}.png`) | Pass |
| 4 | Given the affected pages and updated tests, full frontend unit suite, type check, lint, format check, and production build, When they run after the change, Then all pass. | Targeted run of `AccountsPage.test.tsx` and `CategoriesPage.test.tsx`: 43/44 pass with only the pre-existing reset-password dialog test failure documented under Deviations; full suite 644/647 pass with only the same 3 pre-existing unrelated failures; `tsc -b --noEmit`, `eslint` on the changed files, `prettier --check` on the changed files, and `vite build` pass | Pass (pre-existing failures noted) |

Commands run: `node node_modules/vitest/vitest.mjs run src/features/users/pages/AccountsPage.test.tsx src/features/categories/pages/CategoriesPage.test.tsx`; full `node node_modules/vitest/vitest.mjs run` (644 passed, 3 failed as noted); `node node_modules/typescript/bin/tsc -b --noEmit`; `node node_modules/eslint/bin/eslint.js` on the changed TS/TSX files; `node node_modules/prettier/bin/prettier.cjs --check` on the changed files; `node node_modules/vite/bin/vite.js build`; temporary Playwright script `C:\\Users\\Lenovo\\AppData\\Local\\Temp\\opencode\\verify_051_alignment.js` against `http://localhost:5173` covering `/accounts` and `/categories` in `en`/`ar` at 1440?900 and 390?844 (`issues=0`, no page or console errors); `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, `index`.

### Deviations
- None in the implementation. Full-suite failures are the same pre-existing unrelated ones recorded for [TASK-046](TASK-046-custom-date-picker.md), [TASK-047](TASK-047-fix-dialog-footer-clipping.md), [TASK-048](TASK-048-table-action-tooltips.md), [TASK-049](TASK-049-account-status-confirm-dialog.md), and [TASK-050](TASK-050-asset-form-discard-changes-dialog.md): `env.test.ts` from the local git-ignored `frontend/.env` value `VITE_API_BASE_URL=http://localhost:3000/api/v1`, and `ResetPasswordDialog.test.tsx` + `AccountsPage.test.tsx` (the reset-password dialog test) from the pre-existing uncommitted edit in `ResetPasswordDialog.tsx` that comments out the info alert (preserved untouched).

### Follow-ups
- None.
