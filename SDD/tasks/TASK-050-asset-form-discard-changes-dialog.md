# TASK-050: Replace the native unsaved-changes confirm on the asset form with the shared confirmation dialog

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-016](TASK-016-asset-form-frontend.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-035](TASK-035-global-visual-check.md), [TASK-047](TASK-047-fix-dialog-footer-clipping.md)
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040), [components.md](../design-system/components.md), [iconography.md](../design-system/iconography.md)
- **Touches:** frontend/src/features/assets/components/form/DiscardChangesDialog.tsx, frontend/src/features/assets/components/form/DiscardChangesDialog.test.tsx, frontend/src/features/assets/components/form/AssetForm.tsx, frontend/src/features/assets/components/form/AssetForm.test.tsx, frontend/src/shared/i18n/locales/ar/asset-form.json, frontend/src/shared/i18n/locales/en/asset-form.json
- **Thread:** None
- **Issue:** [#156](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/156)

## What

Replace the native browser `window.confirm` shown when leaving the asset create/edit form with unsaved changes by the shared styled confirmation dialog: a normal modal with a title and body explaining the changes will be lost, a destructive red "Discard changes" confirm button, a cancel/"Keep editing" button, and a close button, in Arabic and English and in both reading directions.

**Out of scope:** Changing what counts as an unsaved change, the save flow, validation, navigation targets, the `beforeunload` browser behavior, other forms or dialogs, and the shared `AlertDialog` primitive. The asset form's cancel and back actions keep their current behavior apart from the confirmation surface.

## Why

The owner reported on 2026-12-20 (chat, with a screenshot of `/assets/new`) that the unsaved-changes prompt appears as the raw Chrome dialog ("localhost:5173 says / هل تريد تجاهل التغييرات غير المحفوظة؟") and asked for a normal application modal instead. `AssetForm.tsx` calls `window.confirm(t('confirm.cancel'))`, which is unstyled, untranslated at the browser chrome level, and inconsistent with every other confirmation in the app. [components.md](../design-system/components.md) Dialog defines the shared modal shell, focus behavior, and destructive confirm styling that this prompt must follow; no new design-system decision is needed. The owner chose a destructive red confirm plus cancel in writing on 2026-12-20 (recorded below).

## How

1. Add `frontend/src/features/assets/components/form/DiscardChangesDialog.tsx` using the shared `AlertDialog` shell from the other confirmation dialogs (zero-padding content with the fixed footer classes from [TASK-047](TASK-047-fix-dialog-footer-clipping.md), warning icon, close button): a title and body stating the unsaved changes will be lost, a destructive red confirm button wired to an `onDiscard` callback, a cancel button labelled to keep editing, and Escape/overlay closing that only closes the dialog without discarding. Add the localized strings to `frontend/src/shared/i18n/locales/ar/asset-form.json` and `frontend/src/shared/i18n/locales/en/asset-form.json` (title, body, discard confirm, keep editing, close), replacing the unused `confirm.cancel` key if nothing else reads it.
2. Update `frontend/src/features/assets/components/form/AssetForm.tsx` so both cancel and back call a guard that opens the dialog when the form has unsaved changes (the existing `isDirty`/`photoChanged` logic) instead of `window.confirm`; discarding navigates to `/assets`, while cancel/Escape keeps the form and its values. Keep the saving guard, edit and create modes, and the form fields unchanged.
3. Add `frontend/src/features/assets/components/form/DiscardChangesDialog.test.tsx` covering the dialog copy in Arabic and English, the destructive confirm style, discard/cancel/close/Escape callbacks, and no discard on close; update `frontend/src/features/assets/components/form/AssetForm.test.tsx` so the three current `window.confirm` tests assert the styled dialog opens instead of the native prompt, that cancel/Escape keeps the typed values, and that discarding navigates. Run the affected tests, the full frontend unit suite, type check, lint, format check, and production build; with the local stack running, spot-check `/assets/new` and an edit route in Arabic and English at desktop and mobile widths by typing a value and pressing cancel/back; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the asset create form with unsaved changes in Arabic or English, **When** the admin presses cancel or back, **Then** the shared styled modal opens (no native browser dialog) with a title, a body naming the lost-changes consequence, a destructive red discard confirm, and a cancel/keep-editing action and close button.
- **Given** the discard modal, **When** the admin chooses cancel, close, or Escape, **Then** the modal closes and the form keeps its typed values with no navigation.
- **Given** the discard modal, **When** the admin confirms discard, **Then** the form navigates to `/assets` and no save request runs; **Given** the edit form with unsaved changes, **Then** the same modal appears before leaving.
- **Given** a form with no unsaved changes, **When** cancel or back is pressed, **Then** it leaves immediately without opening the modal; **Given** a save is in progress, **Then** cancel/back stay disabled as today.
- **Given** the modal and updated form tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the unsaved-changes prompt on the asset form be routed and styled?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Route a new Fix task and replace the native `window.confirm` with the shared styled modal, using a destructive red "Discard changes" confirm plus cancel (Recommended) | yes | yes |
| B | Record it as a note and defer it | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the owner in the chat on 2026-12-20 after reporting the native Chrome prompt, with a destructive red "Discard changes" button and a cancel/keep-editing action.

**Q2:** Which confirm-button style should the discard dialog use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Destructive red "Discard changes" plus cancel/keep editing, because discarding loses the entered values (Recommended) | yes | yes |
| B | Primary green "Discard changes" plus cancel | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the owner in the chat on 2026-12-20.

## Spec changes

- None. [components.md](../design-system/components.md) Dialog already defines the shared modal shell, focus behavior, and destructive confirm styling this prompt now follows; no new decision ID was needed.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/assets/components/form/DiscardChangesDialog.tsx | Added | New `AlertDialog`-based unsaved-changes confirmation: warning icon, title, body stating the entered values will be lost, a destructive red discard button, a keep-editing cancel, and a close button; the confirm closes the modal then calls `onDiscard`, while cancel/close/Escape only close without discarding; zero-padding content and the fixed footer classes from [TASK-047](TASK-047-fix-dialog-footer-clipping.md) (How step 1) |
| frontend/src/features/assets/components/form/DiscardChangesDialog.test.tsx | Added | Tests for the English and Arabic title/body/actions, the destructive discard variant, confirm calling `onDiscard` once and closing, and keep-editing/close/Escape closing without discarding (How step 3) |
| frontend/src/features/assets/components/form/AssetForm.tsx | Modified | Removed `window.confirm`/`confirmDiscard`; cancel and back now navigate immediately when the form is clean and otherwise open `DiscardChangesDialog` via `discardOpen` state, while `handleDiscard` closes it and navigates to `/assets`; the saving guard, edit/create modes, and form fields are unchanged (How step 2) |
| frontend/src/features/assets/components/form/AssetForm.test.tsx | Modified | Removed the `window.confirm` mock and replaced the three native-prompt tests with: clean cancel leaves with no dialog; dirty cancel opens the styled dialog with the destructive confirm, keep-editing and Escape keep the typed value, and confirm navigates with no save; dirty back navigation and the edit form open the same dialog (How step 3) |
| frontend/src/shared/i18n/locales/en/asset-form.json | Modified | Replaced `confirm.cancel` with `confirm.discardTitle`, `discardBody`, `discardConfirm`, `keepEditing`, and `close` (How step 1) |
| frontend/src/shared/i18n/locales/ar/asset-form.json | Modified | Arabic equivalents of the same `confirm` keys (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the asset create form with unsaved changes in Arabic or English, When the admin presses cancel or back, Then the shared styled modal opens (no native browser dialog) with a title, a body naming the lost-changes consequence, a destructive red discard confirm, and a cancel/keep-editing action and close button. | `DiscardChangesDialog.test.tsx` and the updated `AssetForm.test.tsx` pass; temporary Playwright checks on the running stack in `en`/`ar` at 1440×900 and 390×844 found no native browser dialogs (`nativeDialogs: 0`), measured the exact title/body, `data-variant="destructive"`, background `rgb(185, 28, 28)` (red), one keep-editing and one close button, `dir` ltr/rtl, and the footer inside the dialog bounds (screenshots `task050/discard-en-1440.png`, `discard-ar-390.png`) | Pass |
| 2 | Given the discard modal, When the admin chooses cancel, close, or Escape, Then the modal closes and the form keeps its typed values with no navigation. | Unit tests assert keep-editing/close/Escape close with `onDiscard` never called; Playwright typed `Unsaved light`, pressed Escape and keep-editing, confirmed the value stayed and the URL remained `/assets/new` in all four runs | Pass |
| 3 | Given the discard modal, When the admin confirms discard, Then the form navigates to `/assets` and no save request runs; Given the edit form with unsaved changes, Then the same modal appears before leaving. | Unit tests assert navigation to the assets page with `createMutate`/`updateMutate` untouched; Playwright confirmed the confirm button navigates to `/assets` in all runs and opened the same dialog on an edit route (English desktop) before discarding | Pass |
| 4 | Given a form with no unsaved changes, When cancel or back is pressed, Then it leaves immediately without opening the modal; Given a save is in progress, Then cancel/back stay disabled as today. | Updated `AssetForm.test.tsx` clean-cancel test asserts no dialog and immediate navigation; Playwright confirmed a clean `/assets/new` cancel navigates without a modal; the `saving` guard in `handleCancel` and `disabled={saving}` on both actions are unchanged | Pass |
| 5 | Given the modal and updated form tests, full frontend unit suite, type check, lint, format check, and production build, When they run after the change, Then all pass. | `DiscardChangesDialog.test.tsx` 4/4 and `AssetForm.test.tsx` 24/24 pass; full suite 644/647 pass with only the same 3 pre-existing unrelated failures documented under Deviations; `tsc -b --noEmit`, `eslint` on the changed TS/TSX files, `prettier --write` on the changed files, and `vite build` pass | Pass (pre-existing failures noted) |

Commands run: `node node_modules/vitest/vitest.mjs run src/features/assets/components/form/DiscardChangesDialog.test.tsx src/features/assets/components/form/AssetForm.test.tsx`; full `node node_modules/vitest/vitest.mjs run` (644 passed, 3 failed as noted); `node node_modules/typescript/bin/tsc -b --noEmit`; `node node_modules/eslint/bin/eslint.js` on the changed TS/TSX files; `node node_modules/prettier/bin/prettier.cjs --write` on the changed files; `node node_modules/vite/bin/vite.js build`; temporary Playwright script `C:\Users\Lenovo\AppData\Local\Temp\opencode\verify_050_discard.js` against `http://localhost:5173` covering create and edit routes in `en`/`ar` at 1440×900 and 390×844 (`nativeDialogs: 0`, `pageErrors: []`); `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, `index`.

### Deviations
- The discard confirm button has no icon; the warning icon sits in the dialog title, since discarding typed values is not an entity delete. The dialog closes itself before calling `onDiscard` so the modal never stays open if the parent keeps rendering.
- Full-suite failures are the same pre-existing unrelated ones recorded for [TASK-046](TASK-046-custom-date-picker.md), [TASK-047](TASK-047-fix-dialog-footer-clipping.md), [TASK-048](TASK-048-table-action-tooltips.md), and [TASK-049](TASK-049-account-status-confirm-dialog.md): `env.test.ts` from the local git-ignored `frontend/.env` value `VITE_API_BASE_URL=http://localhost:3000/api/v1`, and `ResetPasswordDialog.test.tsx` + `AccountsPage.test.tsx` (the reset-password dialog test) from the pre-existing uncommitted edit in `ResetPasswordDialog.tsx` that comments out the info alert (preserved untouched).

### Follow-ups
- None.
