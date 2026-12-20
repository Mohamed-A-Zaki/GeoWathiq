# TASK-046: Replace the native registration-date inputs with a shared custom date picker on the asset and map filters

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-019](TASK-019-map-page-filters-details.md)
- **Blocked by:** None
- **Sources:** [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-020](../design-system/README.md#ds-020), [DS-023](../design-system/README.md#ds-023), [DS-024](../design-system/README.md#ds-024), [DS-031](../design-system/README.md#ds-031), [DS-040](../design-system/README.md#ds-040), [DS-041](../design-system/README.md#ds-041), [components.md](../design-system/components.md), [ANSWERS-2026-12-19-ui-adjustments.md](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)
- **Touches:** frontend/src/shared/ui/date-picker.tsx, frontend/src/shared/ui/date-picker.test.tsx, frontend/src/shared/components/filters/asset-filter-bar.tsx, frontend/src/shared/components/filters/asset-filter-bar.test.tsx, frontend/src/features/map/pages/map-page.test.tsx, frontend/src/shared/i18n/locales/ar/common.json, frontend/src/shared/i18n/locales/en/common.json
- **Thread:** None
- **Issue:** [#152](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/152)

## What

Replace the two native `<input type="date">` registration-date From/To fields in the shared `AssetFilterBar` with a shared custom `DatePicker` popover calendar that is Arabic/English, RTL-aware, displays `DD/MM/YYYY` with Western digits, and exchanges ISO `YYYY-MM-DD` values, so the Asset registry list and the Map both use the same designed date picker instead of the browser popup.

**Out of scope:** Changing the asset API, query parameters, date range validation rules, filter layout/order, or map behavior (no task); other date or date-time fields elsewhere in the app are not converted in this task; the stale unused `frontend/src/shared/components/asset-filter-bar.tsx` copy is not revived or edited.

## Why

[PRD-042](../prds/PRD-042-date-display-and-timezone.md) and [DS-020](../design-system/README.md#ds-020) require displayed dates in `DD/MM/YYYY` Gregorian format with Western digits in both locales, and [components.md](../design-system/components.md) Filters specifies the registration-date From/To fields reused by the registry list and the Map ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md)). The current shared filter bar uses native browser date inputs, so the popup shows the browser/OS locale and `mm/dd/yyyy` on some machines and covers the Map in LTR English ([DS-041](../design-system/README.md#ds-041), owner answer 2026-12-19). The owner chose the custom designed picker (option A) in [ANSWERS-2026-12-19-ui-adjustments.md](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md).

## How

1. Add `frontend/src/shared/ui/date-picker.test.tsx` with regression tests for the shared `DatePicker`: renders the localized `DD/MM/YYYY` value (for example `19/12/2026`) and placeholder; opens a popover calendar on click and keyboard; shows localized month/year and weekday names (`ar` Arabic, `en` English) with Sunday first; selecting a day emits the ISO `YYYY-MM-DD` value and closes the popover; previous/next month navigation and RTL/LTR placement; keyboard roving focus, Enter/Space selection, Escape close with focus return, and the clear action; run the test and confirm it fails before implementation.
2. Implement `frontend/src/shared/ui/date-picker.tsx` on the Radix `Popover` primitive (from the existing `radix-ui` package, [TDR-004](../tdrs/TDR-004-shadcn-ui.md)) with a calendar grid rendered inside the shared component (no new date library, no native date input), styling from the design tokens per the Date picker section of [components.md](../design-system/components.md): 36px field with leading calendar icon and `DD/MM/YYYY` display, popover surface with month/year header and mirrored month buttons, weekday row and 34px day buttons, today outline, selected primary fill, clear action, full localized `aria-label`s and `aria-haspopup`/expanded state, escape/close behavior, and RTL/LTR handling via the active language and Radix Direction. Add the localized date-picker strings (placeholder, clear, previous/next month, month names or month formatting keys, weekday labels, accessibility labels) to `frontend/src/shared/i18n/locales/ar/common.json` and `frontend/src/shared/i18n/locales/en/common.json` under a new `datePicker` group; keep Western digits and Gregorian dates ([PRD-042](../prds/PRD-042-date-display-and-timezone.md)).
3. Update `frontend/src/shared/components/filters/asset-filter-bar.tsx` to use `DatePicker` for the `from` and `to` fields in place of the two `<Input type="date">` controls, keeping their labels, ids, `min-w-[132px] flex-[0_1_150px]` field sizing, `aria-invalid`/`aria-describedby` wiring to the existing date-range error, and the same `onChange` emissions (`from`/`to` as ISO `YYYY-MM-DD`). Extend `asset-filter-bar.test.tsx` and update `frontend/src/features/map/pages/map-page.test.tsx` (which previously fired `change` on the native date inputs) to assert the fields are no longer native date inputs, display `DD/MM/YYYY` when values are set, select days through the popover, and still update values and show `from <= to` errors in Arabic and English.
4. Run `date-picker.test.tsx`, `asset-filter-bar.test.tsx`, the full frontend unit suite, type check, lint, format check, and production build. With the local stack running, recapture the `assets` and `map` visual cells in both locales where applicable and confirm the date fields and popovers match the [DS-041](../design-system/README.md#ds-041) contract without page errors; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the Asset registry or Map filter bar in Arabic or English, **When** the registration-date From or To field renders with a value, **Then** it shows the date as `DD/MM/YYYY` (Western digits, Gregorian) with a leading calendar icon and no native browser date input is used.
- **Given** either date field, **When** the user opens it by click or keyboard, **Then** a token-styled calendar popover opens in the active language and direction with localized month/year, weekdays starting Sunday, keyboard navigation, and Escape returning focus to the field.
- **Given** a day selected in the popover, **When** it is chosen, **Then** the popover closes, the field displays `DD/MM/YYYY`, and the filter emits the corresponding ISO `YYYY-MM-DD` value to the Asset list and Map with the same combined query parameters and results as before.
- **Given** an invalid range (`from` after `to`) or an existing cleared filter state, **When** the fields update or reset, **Then** the existing date error and clear-filters behavior remain unchanged and the picker shows no value after clear.
- **Given** the new and updated tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the registration-date From/To fields in the shared asset/map filter bar be replaced by a shared custom designed date picker (Arabic/English, RTL, `DD/MM/YYYY`, design tokens) instead of the browser native date input?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Custom designed picker shared by the Asset registry and Map filters, Arabic/English, RTL, `DD/MM/YYYY` per [PRD-042](../prds/PRD-042-date-display-and-timezone.md) (Recommended) | yes | yes |
| B | Style the native field only and keep the browser popup | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)); recorded as [DS-041](../design-system/README.md#ds-041).

## Spec changes

- Added [DS-041](../design-system/README.md#ds-041) (shared custom date picker) to [design-system/README.md](../design-system/README.md) and the Date picker section plus updated Filters wording in [components.md](../design-system/components.md), recorded in [ANSWERS-2026-12-19-ui-adjustments.md](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md).

## Implementation record

- **Started:** 2026-12-19
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/ui/date-picker.tsx | Added | Shared `DatePicker` on the Radix `Popover` primitive with calendar grid, token styling, Arabic/English Gregorian labels, Sunday-first for Arabic and locale week start for English, `DD/MM/YYYY` display, ISO value exchange, keyboard roving focus/Home/End/PageUp/PageDown/Escape, and clear action (How step 2) |
| frontend/src/shared/ui/date-picker.test.tsx | Added | Regression tests for display/placeholder, popover open, localized Arabic/English month and weekdays, ISO selection, keyboard navigation and Escape focus return, clear action, and month navigation (How step 1); failed before the component existed, then 6/6 passed |
| frontend/src/shared/components/filters/asset-filter-bar.tsx | Modified | Replaced the two native `<Input type="date">` controls with `DatePicker`, keeping labels, ids, field sizing, `aria-invalid`/`aria-describedby`, and ISO `from`/`to` emissions (How step 3) |
| frontend/src/shared/components/filters/asset-filter-bar.test.tsx | Modified | Replaced the native date change assertions with popover date selection, asserts no native date inputs, `DD/MM/YYYY` display, ISO emissions, and placeholder after clear; error tests still pass via the labeled triggers (How step 3) |
| frontend/src/features/map/pages/map-page.test.tsx | Modified | Replaced `fireEvent.change` on the removed native date inputs with opening the shared pickers and selecting days, asserting the same ISO URL/filter behavior (How step 3; added to Touches during implementation) |
| frontend/src/shared/i18n/locales/ar/common.json | Modified | Added localized `datePicker` strings (placeholder, clear, previous/next month, dialog label) (How step 2) |
| frontend/src/shared/i18n/locales/en/common.json | Modified | Added localized `datePicker` strings (placeholder, clear, previous/next month, dialog label) (How step 2) |
| docs/testing/evidence/visual-parity/screenshots, capture-manifest.json, comparison | Modified | Recaptured the app screenshots for the four asset-registry and interactive-map cells (admin/viewer, ar/en, desktop/compact/mobile = 24) with 0 page errors, merged them into the 132-entry manifest, and rebuilt the 8 matching comparison sheets (How step 4) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the Asset registry or Map filter bar in Arabic or English, When the registration-date From or To field renders with a value, Then it shows `DD/MM/YYYY` (Western digits, Gregorian) with a leading calendar icon and no native browser date input is used. | `asset-filter-bar.test.tsx` asserts no `input[type="date"]`, triggers show `01/12/2026` / `31/12/2026`, `aria-haspopup="dialog"`; `date-picker.test.tsx` checks `19/12/2026`; recaptured `asset-registry-*` and `interactive-map-*` app cells show the 36px field with calendar icon and localized placeholder (`Select date` / `اختر التاريخ`) | Pass |
| 2 | Given either date field, When the user opens it by click or keyboard, Then a token-styled calendar popover opens in the active language and direction with localized month/year, weekdays starting Sunday, keyboard navigation, and Escape returning focus to the field. | `date-picker.test.tsx` checks the dialog name, month/year (`December 2026` / `ديسمبر 2026`), Arabic Sunday weekday label, roving focus ArrowRight, and Escape close returning focus to the trigger; all 6 tests pass | Pass |
| 3 | Given a day selected in the popover, When it is chosen, Then the popover closes, the field displays `DD/MM/YYYY`, and the filter emits the corresponding ISO `YYYY-MM-DD` value to the Asset list and Map with the same combined query parameters and results as before. | `date-picker.test.tsx` (emits `2026-12-20`, closes, updates display) and `asset-filter-bar.test.tsx` (emits `2026-12-02` / `2026-12-30`) pass; `map-page.test.tsx` 11/11 passes writing `from`/`to` ISO values to the URL and map feed params | Pass |
| 4 | Given an invalid range (`from` after `to`) or an existing cleared filter state, When the fields update or reset, Then the existing date error and clear-filters behavior remain unchanged and the picker shows no value after clear. | `asset-filter-bar.test.tsx` inverted-range alert plus `aria-invalid` on the labeled trigger and clear-filters test (placeholders `Select date`); `assets-page.test.tsx` and `map-page.test.tsx` inverted-range tests pass | Pass |
| 5 | Given the new and updated tests, full frontend unit suite, type check, lint, format check, and production build, When they run after the change, Then all pass. | `date-picker.test.tsx` 6/6, `asset-filter-bar.test.tsx` 6/6, `map-page.test.tsx` 11/11 pass; full suite 607/611 pass with 4 pre-existing unrelated failures documented under Deviations; `tsc -b --noEmit`, `eslint .`, `prettier --check`, and `vite build` all pass | Pass (unrelated pre-existing failures noted) |
| 6 | Given the recaptured assets and map cells, When reviewed in both locales, Then the registration-date fields match the [DS-041](../design-system/README.md#ds-041) contract without page errors. | App capture for `asset-registry` and `interactive-map` cells produced 24 screenshots with 0 page errors; spot-checked Arabic and English desktop captures show the custom picker fields in both, and the 8 comparison sheets were rebuilt | Pass |

Commands run: `node node_modules/vitest/vitest.mjs run src/shared/ui/date-picker.test.tsx src/shared/components/filters/asset-filter-bar.test.tsx` (initial run failed before implementation/parent fix, then 12/12 passed); `node node_modules/vitest/vitest.mjs run src/features/map/pages/map-page.test.tsx` (11/11); full `node node_modules/vitest/vitest.mjs run` (607 passed, 4 failed as noted); `tsc -b --noEmit`; `eslint .`; `prettier --check "src/**/*.{ts,tsx}"`; `vite build`; `node node_modules/vitest/vitest.mjs run src/shared/config/env.test.ts` with `VITE_API_BASE_URL=/api/v1` (5/5); temporary check against the `HEAD` version of `ResetPasswordDialog.tsx` (26/26 across the two affected test files, then the working copy restored byte-identical); `node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env e2e/visual/capture-visual-parity.mjs` for `asset-registry` and `interactive-map` with `VISUAL_SITE=app` and demo credentials; manifest merge and `e2e/visual/build-comparison-sheets.mjs` for both filters; `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, `index`.

### Deviations
- `frontend/src/features/map/pages/map-page.test.tsx` was added to Touches and updated because it previously drove the native date inputs with `fireEvent.change`; the component behavior is unchanged.
- The full suite has 4 failures unrelated to this task and present from the working tree/environment: `env.test.ts` expects the default `/api/v1` while the local git-ignored `frontend/.env` sets `http://localhost:3000/api/v1` (passes 5/5 with the default env value), and `ResetPasswordDialog.test.tsx` + `AccountsPage.test.tsx` assert the info note that the pre-existing uncommitted edit in `ResetPasswordDialog.tsx` (which this task preserved) comments out (both files pass 26/26 with the `HEAD` version).
- `frontend/src/shared/i18n/locales/*/common.json` month and weekday names are generated with `Intl.DateTimeFormat` under `INTL_LOCALES`; only the fixed action strings live in the locale JSON files.

### Follow-ups
- None.
