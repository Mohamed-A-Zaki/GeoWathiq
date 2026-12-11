# TASK-026: The shared asset filter bar provides search, category, and status filters

- **Status:** Ready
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
