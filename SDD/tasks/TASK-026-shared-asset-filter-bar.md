# TASK-026: The shared asset filter bar provides search, category, and status filters

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-020](TASK-020-categories-frontend.md), [TASK-025](TASK-025-assets-api-hooks.md)
- **Blocked by:** None
- **Sources:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [DS-016](../design-system/README.md#ds-016), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-035](../ARCHITECTURE.md#arch-035)
- **Touches:** `frontend/src/shared/components/asset-filter-bar.tsx`, `frontend/src/shared/lib/hooks/use-debounced-value.ts`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#30](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/30)

## What
One controlled filter bar supplies the search, category, and status filters and active-filter chips to both the assets list and the map.

**Out of scope:** the list table ([TASK-027](TASK-027-assets-list-page.md)) and the map filtering behavior ([TASK-033](TASK-033-map-search-and-filter.md)).

## Why
[PRD-022](../prds/PRD-022-asset-search-and-filtering.md) and [PRD-026](../prds/PRD-026-map-search-and-filtering.md) require the same fields on both views. [ARCH-035](../ARCHITECTURE.md#arch-035) moves a block to `shared/` when two features need it, and [ARCH-022](../ARCHITECTURE.md#arch-022) places composed shared components in `shared/components/`. Duplicating the bar would let the two views drift.

## How
1. Create `frontend/src/shared/components/asset-filter-bar.tsx` with controlled `search`, `categoryId`, and `status` values, an `onChange`, and a `onClear` callback.
2. Use the shadcn Input, Select, and Button primitives; the category options arrive as props (the shared component must not import the categories feature), and the status options come from the shared asset status constants.
3. Debounce the search input by 300 ms with `use-debounced-value.ts`, show active-filter chips with individual removal, and a clear-all action.
4. Keep the bar keyboard-operable and labelled, announce applied filters, place the search icon on the inline-start side, and let chips wrap in RTL.
5. Add the `filters` translation keys and export the component from the shared layer.

## Acceptance criteria
- **Given** the filter bar, **When** a category is selected, **Then** `onChange` receives the category id and an active-filter chip appears.
- **Given** a search term typed, **When** 300 ms pass without another keystroke, **Then** `onChange` fires once with the term.
- **Given** active filters, **When** clear-all is used, **Then** search, category, and status are cleared together.
- **Given** Arabic, **When** the bar renders, **Then** the search icon is on the start side and the chips use logical spacing.
- **Given** keyboard use, **When** tabbing through the controls, **Then** each control is reachable and labelled.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/components/asset-filter-bar.tsx | Created | Controlled search/category/status filter bar with active-filter chips, individual removal, clear-all, live announcement, start-side search icon, and RTL-safe logical spacing (How steps 1–4) |
| frontend/src/shared/lib/hooks/use-debounced-value.ts | Created | Generic 300 ms debounce hook used by the search input (How step 3) |
| frontend/src/shared/lib/asset-status.ts | Created | Shared ordered status values and label keys (How step 2; chosen location) |
| frontend/src/shared/i18n/locales/en/common.json | Modified | Added the `filters` keys, including the three status labels (How step 5) |
| frontend/src/shared/i18n/locales/ar/common.json | Modified | Added the Arabic `filters` keys, including the three status labels (How step 5) |
| frontend/src/shared/components/asset-filter-bar.test.tsx | Created | Component coverage for category selection, debounced search, clear-all, Arabic logical layout, and keyboard labels |
| frontend/src/shared/lib/hooks/use-debounced-value.test.ts | Created | Debounce delay and timer-restart coverage |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the filter bar, when a category is selected, then `onChange` receives the category id and an active-filter chip appears | `asset-filter-bar.test.tsx > emits the category id and shows an active-filter chip when a category is selected` (asserts `categoryId: 'cat-light'`, the chip remove button, and the live announcement) | Pass |
| 2 | Given a search term typed, when 300 ms pass without another keystroke, then `onChange` fires once with the term | `asset-filter-bar.test.tsx > emits the search term once after 300 ms without another keystroke` (two keystrokes, no call before 300 ms, exactly one call with `pump station`); `use-debounced-value.test.ts` | Pass |
| 3 | Given active filters, when clear-all is used, then search, category, and status are cleared together | `asset-filter-bar.test.tsx > clears search, category, and status together from clear-all` (asserts `onClear` called once, empty input, all-category/all-status values, no chips, and the no-filters announcement) | Pass |
| 4 | Given Arabic, when the bar renders, then the search icon is on the start side and the chips use logical spacing | `asset-filter-bar.test.tsx > keeps the search icon on the start side and wraps chips with logical spacing in Arabic` (asserts `dir="rtl"`, `ps-9`/`start-3` classes with no physical `pl-9`/`left-3`, `pe-1` chip spacing, and `flex-wrap`) | Pass |
| 5 | Given keyboard use, when tabbing through the controls, then each control is reachable and labelled | `asset-filter-bar.test.tsx > keeps every control reachable and labelled by keyboard` (tab order: search input, category combobox, status combobox, each with its accessible name) | Pass |

Commands run:
- `yarn typecheck` (frontend): exit 0
- `yarn lint` (frontend): exit 0, no findings
- `yarn format:check` (frontend): all matched files pass after formatting
- `yarn test` (frontend): 8 test files, 27 tests passed
- `yarn build` (frontend): exit 0 (only the existing chunk-size warning)

### Deviations
- The How names "shared asset status constants" that did not exist, and the file was outside **Touches**. The user chose `frontend/src/shared/lib/asset-status.ts` (options offered: that module; inside `asset-filter-bar.tsx`; Not decided yet), so the ordered values and label keys live there.
- The user chose the existing `common` i18n namespace for the `filters` keys and status labels (options offered: `common`; a new `assets` namespace registered in `i18n/index.ts`; Not decided yet). No i18n config change was needed.
- The shared status constant declares its own `AssetStatusValue` union because shared code must not import a feature ([ARCH-008](../ARCHITECTURE.md#arch-008)); it is structurally identical to the feature's `AssetStatus`.
- "Export the component from the shared layer" is a named export from `frontend/src/shared/components/asset-filter-bar.tsx`, matching the existing direct-path import convention; there is no shared barrel to update.
- Colocated tests were added under `shared/` as required by [ARCH-033](../ARCHITECTURE.md#arch-033); they were not in **Touches**.

### Follow-ups
- A later Refactor could derive `AssetStatus` in `frontend/src/features/assets/types.ts` from the shared `AssetStatusValue` so the union has one source.
- [TASK-027](TASK-027-assets-list-page.md) and [TASK-033](TASK-033-map-search-and-filter.md) should map `AssetFilterBar`'s empty-string values to optional `AssetFilterParams` fields when wiring the list and map.
- The shared status labels under `common.filters.status.*` can be reused by the list and map status badges to keep the wording consistent.
