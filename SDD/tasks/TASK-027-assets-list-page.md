# TASK-027: Users can browse, search, filter, sort, and delete assets from the list

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-025](TASK-025-assets-api-hooks.md), [TASK-026](TASK-026-shared-asset-filter-bar.md)
- **Blocked by:** None
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-018](../prds/PRD-018-asset-deletion.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [DS-016](../design-system/README.md#ds-016), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-030](../ARCHITECTURE.md#arch-030)
- **Touches:** `frontend/src/features/assets/pages/`, `frontend/src/features/assets/components/`, `frontend/src/app/router.tsx`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#31](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/31)

## What
The assets list shows a paginated, sortable, searchable table with admin-only edit and delete actions and a confirmation before deletion.

**Out of scope:** the create/edit form ([TASK-029](TASK-029-asset-form.md)), the map ([TASK-030](TASK-030-map-page-foundation.md)–[TASK-033](TASK-033-map-search-and-filter.md)), and the dashboard ([TASK-035](TASK-035-dashboard-frontend.md)).

## Why
[PRD-022](../prds/PRD-022-asset-search-and-filtering.md) requires search and filtering, [PRD-018](../prds/PRD-018-asset-deletion.md) requires a confirmation before the permanent delete, and [PRD-023](../prds/PRD-023-asset-registration-date.md) makes the registration date visible. The design system's table guidance (sort indicators, empty/loading states, trailing actions) and [ARCH-023](../ARCHITECTURE.md#arch-023) place the components in the feature.

**Follow-up:** [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) changes the asset list from 20-row pages to 10-row pages; [TASK-078](TASK-078-assets-ten-row-page-size.md) implements it. The rest of the list behavior stays as recorded.

## How
1. Build `features/assets/pages/AssetListPage.tsx` with a TanStack Table of asset number (mono), name, category, status badge, registration date, and a trailing actions menu; use the compact table tokens.
2. Read `page`, `search`, `categoryId`, `status`, `sort`, and `order` from the URL search params, pass them to `useAssets`, and write changes back to the URL; request 20 rows per page by default.
3. Render the shared asset filter bar above the table; show the total count and shadcn pagination; keep sortable headers with `aria-sort` and the sorted/filtered indicator.
4. Show loading skeletons, an empty state with a create action for admins, and an error state with retry.
5. For System Admins, show Create, Edit (route to the form), and Delete; the delete uses an AlertDialog naming the asset and refreshes the list on success. For Viewers, hide all mutating actions.
6. Add the `/assets` route and the `assets` translation namespace.

## Acceptance criteria
- **Given** 45 matching assets, **When** the list opens, **Then** 20 rows are visible and pagination reaches page 3 with the remaining 5.
- **Given** a search term, category, or status, **When** a filter changes, **Then** the URL and the request update and the total reflects the filtered set.
- **Given** a sortable header, **When** it is activated, **Then** the list is ordered by that field and `aria-sort` reflects the direction.
- **Given** an admin, **When** Delete is confirmed, **Then** the asset is removed and the list refreshes; cancelling keeps it.
- **Given** a Viewer, **When** the list renders, **Then** no create, edit, or delete actions are shown.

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
| frontend/src/features/assets/pages/AssetListPage.tsx | Created | URL-driven list screen: URL search params, filter bar, total range, table, pagination, loading/error/empty states, admin create/delete, viewer suppression (How steps 1–5) |
| frontend/src/features/assets/components/AssetsTable.tsx | Created | TanStack Table with asset number (mono/LTR), name, category, status badge, registration date, sortable headers with `aria-sort`, and admin-only trailing actions menu (How steps 1 and 3) |
| frontend/src/features/assets/components/AssetsPagination.tsx | Created | shadcn Pagination structure with windowed page numbers, first/last disabled states, current page marker, localized labels, and RTL-mirrored previous/next icons (How step 3; [DS-016](../design-system/README.md#ds-016)) |
| frontend/src/features/assets/components/DeleteAssetDialog.tsx | Created | AlertDialog naming the asset and asset number, pending state, `ASSET_NOT_FOUND` mapping, and success close; the delete hook refreshes the list (How step 5) |
| frontend/src/features/assets/pages/AssetListPage.test.tsx | Created | Page coverage: 20 rows/three pages, last-page remainder, URL filters/request/total, sorting/aria-sort, delete confirm/cancel, not-found mapping, viewer actions, empty, error/retry, and loading |
| frontend/src/shared/i18n/locales/en/assets.json | Created | English `assets` namespace for the page, table, pagination, and delete dialog (How step 6) |
| frontend/src/shared/i18n/locales/ar/assets.json | Created | Arabic `assets` namespace with matching keys (How step 6) |
| frontend/src/shared/i18n/index.ts | Modified | Registered the `assets` namespace in imports, `resources`, and `ns` (How step 6) |
| frontend/src/features/assets/index.ts | Modified | Public `AssetListPage` export for the app router ([ARCH-006](../ARCHITECTURE.md#arch-006)) |
| frontend/src/features/categories/index.ts | Modified | Public `useCategories` export for the list's filter options ([ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-010](../ARCHITECTURE.md#arch-010)) |
| frontend/src/app/router.tsx | Modified | Added the protected `/assets` child route (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given 45 matching assets, when the list opens, then 20 rows are visible and pagination reaches page 3 with the remaining 5 | `AssetListPage.test.tsx > shows 20 rows on the first page of 45 with three pages` (asserts `pageSize: 20`, 21 table rows including the header, the "Showing 1–20 of 45" range, page 1 current, and a page-3 button); `> shows the remaining five rows on the last page` (asserts `page: 3`, 5 body rows, "Showing 41–45 of 45", page 3 current, next disabled) | Pass |
| 2 | Given a search term, category, or status, when a filter changes, then the URL and the request update and the total reflects the filtered set | `AssetListPage.test.tsx > writes search and filters to the URL and resets to page 1` (asserts the URL search/category/status, page removal, and the request containing all three filters; the mock returns a filtered total of 1 and the page renders "Showing 1–1 of 1" with one row) | Pass |
| 3 | Given a sortable header, when it is activated, then the list is ordered by that field and `aria-sort` reflects the direction | `AssetListPage.test.tsx > sorts from the header and marks the active column` (asserts `sort=name&order=asc`, the request, `aria-sort="ascending"`, then a second activation sends `order=desc` and shows `aria-sort="descending"`) | Pass |
| 4 | Given an admin, when Delete is confirmed, then the asset is removed and the list refreshes; cancelling keeps it | `AssetListPage.test.tsx > deletes after confirmation and closes the dialog` (asserts `deleteMutate` with the asset id and closes on `onSuccess`); `> cancels deletion without calling the API`; `useAssetMutations.test.tsx > invalidates the list, detail, map, and dashboard after delete` ([TASK-025](TASK-025-assets-api-hooks.md)) proves the list refresh | Pass |
| 5 | Given a Viewer, when the list renders, then no create, edit, or delete actions are shown | `AssetListPage.test.tsx > hides admin actions for a viewer` (asserts no "Actions" row buttons and no "Add asset" link while the table still renders) | Pass |

Additional coverage in `AssetListPage.test.tsx`: the mapped `ASSET_NOT_FOUND` message, the filtered empty state with clear-all, the load error with retry, and the loading status/skeleton.

Commands run:
- `yarn typecheck` (frontend): exit 0
- `yarn lint` (frontend): exit 0, no findings
- `yarn format:check` (frontend): all matched files pass
- `yarn test` (frontend): 9 test files, 38 tests passed
- `yarn build` (frontend): exit 0 (only the existing chunk-size warning)

### Deviations
- **Touches additions approved by the user:** `frontend/src/features/assets/index.ts` and `frontend/src/features/categories/index.ts` now expose `AssetListPage` and `useCategories` so the app and the assets feature use the public entries ([ARCH-006](../ARCHITECTURE.md#arch-006)); the shared filter bar still receives category options as props.
- **Touches addition approved by the user:** `frontend/src/shared/i18n/index.ts` registers the new `assets` namespace (imports, `resources`, `ns`); the task's How required the namespace but its Touches named only `locales/`.
- The page sends optional filters only when present and always requests `pageSize: 20`; the defaults are page 1, `createdAt desc`.
- An out-of-range URL page (for example a hand-edited `page=99`) is replaced with the last page after the first response, so an existing asset list never stays on an empty page.
- The Create and Edit links target `/assets/new` and `/assets/:id/edit`, which [TASK-029](TASK-029-asset-form.md) adds; until that task is built they fall through the router's redirect.

### Follow-ups
- [TASK-029](TASK-029-asset-form.md) must add the `/assets/new` and `/assets/:id/edit` routes used by the list's create and row-edit links.
- [TASK-033](TASK-033-map-search-and-filter.md) can reuse the same URL-param conventions and the `assets` namespace's shared wording.
- A later Refactor could derive the feature's `AssetStatus` from the shared `AssetStatusValue` (already noted in [TASK-026](TASK-026-shared-asset-filter-bar.md)) and share the empty-state/range primitives with the map and dashboard.
