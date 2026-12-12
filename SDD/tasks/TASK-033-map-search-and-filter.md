# TASK-033: The map search and filters update the visible markers

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-026](TASK-026-shared-asset-filter-bar.md), [TASK-031](TASK-031-map-markers-status-and-clustering.md)
- **Blocked by:** None
- **Sources:** [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [DB-011](../DATABASE.md#db-011), [DS-016](../design-system/README.md#ds-016), [ARCH-022](../ARCHITECTURE.md#arch-022)
- **Touches:** `frontend/src/features/map/pages/MapPage.tsx`, `frontend/src/features/map/components/`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#37](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/37)

## What
The shared filter bar is placed on the map and its search, category, and status changes update the marker set.

**Out of scope:** the list filtering ([TASK-027](TASK-027-assets-list-page.md)) and the backend filter implementation ([TASK-023](TASK-023-asset-search-filter-and-map-feed.md)).

## Why
[PRD-026](../prds/PRD-026-map-search-and-filtering.md) requires the same search/filter fields as the list to apply to map markers, and [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) fixes those fields. [ARCH-022](../ARCHITECTURE.md#arch-022) shares the filter bar between the two views, and [DB-011](../DATABASE.md#db-011) indexes the fields.

## How
1. Place the shared `AssetFilterBar` in a compact toolbar above or beside the map, passing the categories from `useCategories` and the three statuses.
2. Hold the filter state on the map page and pass it to `useMapAssets`; refetch the map feed whenever a filter changes, using the same search/category/status semantics as the list.
3. Keep the legend and the visible marker count in sync with the filtered result; show an empty message when the filters match nothing.
4. Keep the controls keyboard-operable and labelled, and use logical positions in RTL.
5. Add the map filter translation keys and a clear-all action.

## Acceptance criteria
- **Given** the map with all assets, **When** a status is selected, **Then** only markers with that status remain and the legend/count reflect it.
- **Given** a category filter, **When** it is applied, **Then** only assets in that category remain on the map.
- **Given** a search term matching an asset number, name, or category, **When** it is applied, **Then** only matching markers remain.
- **Given** filters that match nothing, **When** the map updates, **Then** an empty message appears and the map remains usable.
- **Given** clear-all, **When** it is used, **Then** all assets return to the map.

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
| `frontend/src/features/map/pages/MapPage.tsx` | Modified | Holds search/category/status state, loads categories from `useCategories`, passes the shared filter params to `useMapAssets`, renders the compact `AssetFilterBar`, and shows the visible marker count (How steps 1, 2, 3, 5) |
| `frontend/src/features/map/components/MapView.tsx` | Modified | Shows a filter-specific empty message with a clear-filters action while keeping the tile layer usable (How steps 3, 5) |
| `frontend/src/shared/i18n/locales/en/map.json` | Modified | Adds the map filter result-count, filtered-empty, and clear-filters strings (How step 5) |
| `frontend/src/shared/i18n/locales/ar/map.json` | Modified | Adds the Arabic map filter strings (How step 5) |
| `frontend/src/features/map/pages/MapPage.test.tsx` | Modified | Covers status, category, search (number/name/category), filtered-empty, clear-all, count, and Arabic filter layout (acceptance criteria 1–5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the map with all assets, When a status is selected, Then only markers with that status remain and the legend/count reflect it | `MapPage.test.tsx > filters the markers by status and keeps the count and full legend` (asserts `{ status: 'good' }`, one remaining marker, `Assets shown: 1`, and all three legend entries) | Pass |
| 2 | Given a category filter, When it is applied, Then only assets in that category remain on the map | `MapPage.test.tsx > filters the markers by category` (asserts `{ categoryId: 'cat-1' }`, one remaining Pumps marker, and `Assets shown: 1`) | Pass |
| 3 | Given a search term matching an asset number, name, or category, When it is applied, Then only matching markers remain | `MapPage.test.tsx > filters the markers with the search term …` (three cases: `AST-003`, `Pump two`, `Valves`; each asserts the debounced `{ search }` parameter and the single matching marker) | Pass |
| 4 | Given filters that match nothing, When the map updates, Then an empty message appears and the map remains usable | `MapPage.test.tsx > shows a filtered empty message and returns all assets when cleared` (asserts the filtered-empty text, zero markers, `Assets shown: 0`, and the map plus tile layer still rendered) | Pass |
| 5 | Given clear-all, When it is used, Then all assets return to the map | `MapPage.test.tsx > restores every marker after clear-all` (filter-bar clear-all restores `{}` and all three markers) and the filtered-empty test's Clear filters action | Pass |

Commands run:
- `yarn typecheck` (frontend): exit 0
- `yarn lint` (frontend): exit 0, no findings
- `yarn format:check` (frontend): all matched files pass
- `yarn test` (frontend): 15 test files, 95 tests passed
- `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` (frontend): exit 0 (only the existing chunk-size warning)

### Deviations
- The filtered-empty overlay carries its own "Clear filters" action in addition to the filter bar's clear-all (How step 5); this keeps the empty-state recovery next to the message while the map stays usable.
- The colocated `MapPage.test.tsx` was updated even though only `MapPage.tsx` is named under **Touches**; colocated tests are required by [ARCH-033](../ARCHITECTURE.md#arch-033).

### Follow-ups
- Search matching by asset number, name, and category is executed by the backend map feed ([TASK-023](TASK-023-asset-search-filter-and-map-feed.md)); the map now forwards the same `search`, `categoryId`, and `status` parameters as the list.
- The visible count is the total filtered marker count; per-status counts in the legend were not requested.
- Selecting a marker then changing a filter closes the details panel while the new feed loads, because the selected asset is absent from the in-flight result; revisit only if the flicker becomes undesirable.
