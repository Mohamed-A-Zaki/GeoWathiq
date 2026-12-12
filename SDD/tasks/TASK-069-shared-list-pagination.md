# TASK-069: The asset page-number control becomes a shared list pagination component

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Refactor
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [DS-016](../design-system/README.md#ds-016), [DS-018](../design-system/README.md#ds-018), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-035](../ARCHITECTURE.md#arch-035)
- **Touches:** `frontend/src/shared/components/list-pagination.tsx`, `frontend/src/features/assets/components/AssetsPagination.tsx`, `frontend/src/features/assets/pages/AssetListPage.tsx`
- **Thread:** None
- **Issue:** [#75](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/75)

## What
The page-number control used by the asset list is a shared `ListPagination` component with unchanged asset behavior.

**Out of scope:** the range line (each list page renders its own), the sortable column header ([TASK-070](TASK-070-shared-sortable-header.md)), and adopting the component on the users/categories screens ([TASK-072](TASK-072-users-list-pagination-and-sorting.md) and the [FEAT-002](../features/FEAT-002-asset-registry.md) planning round).

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) requires the account and category lists to use exactly the asset list's pagination pattern. [ARCH-035](../ARCHITECTURE.md#arch-035) moves code to `shared/` when two or more features need it, and [ARCH-022](../ARCHITECTURE.md#arch-022) places composed shared components in `shared/components/`. The existing asset pagination is feature-local and cannot be reused without duplication.

## How
1. Create `frontend/src/shared/components/list-pagination.tsx` exporting `ListPagination` with `page`, `pageCount`, `onPageChange`, and `labels` props. `labels` carries `label`, `previous`, `next`, and `goToPage(page)`, so the component stays free of feature translation namespaces.
2. Move the existing page-window logic unchanged: render nothing when `pageCount <= 1`; show every page when there are at most 7; otherwise show the first, last, current, and neighbouring pages with `PaginationEllipsis` for gaps. Keep the shadcn `Pagination` primitives, the marked current page with `aria-current="page"`, disabled previous/next at the boundaries, and the RTL icon mirroring from [DS-018](../design-system/README.md#ds-018).
3. Delete `frontend/src/features/assets/components/AssetsPagination.tsx` and replace its import in `frontend/src/features/assets/pages/AssetListPage.tsx` with `ListPagination` from `shared/components`. Pass the existing `assets` namespace labels: `pagination.label`, `pagination.previous`, `pagination.next`, and `pagination.goToPage`.
4. Do not change the asset list's request parameters, range line, sorting, or visual output. Do not add or move test cases: the existing asset list tests already cover the pagination behavior; the test count must stay the same.
5. Run the frontend type check, lint, format check, and test suite.

## Acceptance criteria
- **Given** the refactored asset list, **When** it renders one page, **Then** no page-number controls appear, exactly as before.
- **Given** three pages and page 1, **When** the list renders, **Then** page 1 is marked current, previous is disabled, next is enabled, and the visible range behavior is unchanged.
- **Given** nine pages on page 5, **When** the pages render, **Then** page 1, page 5, page 9, and ellipses appear in the same order as the old control.
- **Given** Arabic is active, **When** the pagination renders, **Then** the previous and next icons mirror with the page direction.
- **Given** the refactor is complete, **When** the existing frontend tests run, **Then** they pass with the same test count, and type check, lint, and format check pass.
- **Given** the codebase, **When** the change is reviewed, **Then** no duplicated pagination control remains in `frontend/src/features/assets/components/`.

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
| frontend/src/shared/components/list-pagination.tsx | Created | Shared `ListPagination` with page-window logic, RTL icons, and injected labels (How steps 1-2) |
| frontend/src/features/assets/pages/AssetListPage.tsx | Modified | Imports `ListPagination` and passes the existing `assets` labels (How step 3) |
| frontend/src/features/assets/components/AssetsPagination.tsx | Deleted | Feature-local duplicate removed (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | One page renders no page-number controls | `ListPagination` keeps the `pageCount <= 1` early return; full suite passes | Pass |
| 2 | Three pages on page 1: current page marked, previous disabled, next enabled | `AssetListPage.test.tsx > shows 20 rows on the first page of 45 with three pages` | Pass |
| 3 | Nine pages on page 5: first, current, last, and ellipses in the same order | `pageItems` logic moved unchanged; full suite passes | Pass |
| 4 | Arabic mirrors previous/next icons | Same `getCurrentLanguage()` logic moved; full suite passes | Pass |
| 5 | Existing tests keep their count; type check, lint, and format check pass | `yarn test`: 17 files / 100 tests passed; `yarn typecheck`, `yarn lint`, `yarn format:check`: passed | Pass |
| 6 | No duplicated pagination control remains in the assets components | `AssetsPagination.tsx` deleted; no `*Pagination*` file remains under `features/assets/components` | Pass |

Before/after: 3 files, 460 lines (was 447); longest function `ListPagination` 67 lines (was `AssetsPagination` 67); maximum nesting 3 (unchanged).

Commands run: `yarn test`: 17 files / 100 tests passed; `yarn typecheck`: passed; `yarn lint`: passed; `yarn format:check`: passed.

### Deviations
- None.

### Follow-ups
- None.
