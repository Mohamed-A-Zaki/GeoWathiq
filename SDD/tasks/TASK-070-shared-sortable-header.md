# TASK-070: The asset sortable header becomes a shared sortable column header

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Refactor
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [DS-016](../design-system/README.md#ds-016), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-035](../ARCHITECTURE.md#arch-035)
- **Touches:** `frontend/src/shared/components/sortable-header.tsx`, `frontend/src/features/assets/components/AssetsTable.tsx`
- **Thread:** None
- **Issue:** [#76](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/76)

## What
The sortable table-header control used by the asset table is a shared `SortableHeader` component with unchanged asset behavior.

**Out of scope:** column definitions, `aria-sort` placement (stays on each feature's `TableHead`), the shared pagination control ([TASK-069](TASK-069-shared-list-pagination.md)), and adopting the header on users/categories ([TASK-072](TASK-072-users-list-pagination-and-sorting.md) and the [FEAT-002](../features/FEAT-002-asset-registry.md) planning round).

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) requires the account and category lists to sort from column headers exactly like the asset table. [ARCH-035](../ARCHITECTURE.md#arch-035) moves code to `shared/` when two or more features need it, and [ARCH-022](../ARCHITECTURE.md#arch-022) places composed shared components in `shared/components/`. The asset table's header control is private and cannot be reused without duplication.

## How
1. Create `frontend/src/shared/components/sortable-header.tsx` exporting `SortableHeader` with `label`, `ariaLabel`, `active`, `order`, and `onSort` props. It renders a text-start button with the label and a neutral `ChevronsUpDown` icon when inactive, `ArrowUp` when active ascending, and `ArrowDown` when active descending.
2. Keep the existing classes, icon sizes, focus treatment, and `aria-label` behavior. The component receives the translated label and accessible name from its feature; it must not call `useTranslation` or import any feature.
3. Replace the private `SortHeader` in `frontend/src/features/assets/components/AssetsTable.tsx` with `SortableHeader`. Each asset sortable header passes the existing `assets` namespace text: `t('columns.<name>')` as the label and `t('sort.label', { column: label })` as the accessible name. Keep `aria-sort` on the surrounding `TableHead` exactly as it is.
4. Do not change the asset table's columns, sorting requests, or visual output. Do not add or move test cases: the existing asset list tests already cover sorting and `aria-sort`; the test count must stay the same.
5. Run the frontend type check, lint, format check, and test suite.

## Acceptance criteria
- **Given** an inactive sortable column, **When** it renders, **Then** the neutral sort icon and the accessible name are present, exactly as before.
- **Given** the active column sorted ascending, **When** it renders, **Then** the ascending icon is shown; descending shows the descending icon.
- **Given** a sortable header, **When** it is activated, **Then** the feature's `onSort` callback runs and the asset list still updates the sort and `aria-sort`.
- **Given** the refactor is complete, **When** the existing frontend tests run, **Then** they pass with the same test count, and type check, lint, and format check pass.
- **Given** the codebase, **When** the change is reviewed, **Then** no duplicated sortable-header control remains in `frontend/src/features/assets/components/`.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Should the pagination and sort header be shared components or feature-local copies?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Extract shared components and use them in all three lists | Yes | Yes |
| B | Add feature-local copies for users and categories | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen. This question was asked once for [TASK-069](TASK-069-shared-list-pagination.md) and [TASK-070](TASK-070-shared-sortable-header.md).

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/components/sortable-header.tsx | Created | Shared `SortableHeader` with neutral/ascending/descending icons and injected label/aria-label (How steps 1-2) |
| frontend/src/features/assets/components/AssetsTable.tsx | Modified | Uses `SortableHeader` for the three sortable columns and removes the private `SortHeader` (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Inactive column shows the neutral icon and accessible name | `AssetListPage.test.tsx > sorts from the header and marks the active column` | Pass |
| 2 | Active ascending/descending shows the matching arrow | Same test | Pass |
| 3 | Activation calls `onSort` and updates sort/`aria-sort` | Same test | Pass |
| 4 | Existing tests keep their count; type check, lint, and format check pass | `yarn test`: 17 files / 100 tests passed; `yarn typecheck`, `yarn lint`, `yarn format:check`: passed | Pass |
| 5 | No duplicated sortable-header control remains in the assets components | No `SortHeader` remains; only `SortableHeader` imports/usages | Pass |

Before/after: 2 files, 310 lines (was 313); longest function `SortableHeader` 24 lines (was `SortHeader` 27); maximum nesting 3 (unchanged).

Commands run: `yarn test`: 17 files / 100 tests passed; `yarn typecheck`: passed; `yarn lint`: passed; `yarn format:check`: passed.

### Deviations
- None.

### Follow-ups
- None.
