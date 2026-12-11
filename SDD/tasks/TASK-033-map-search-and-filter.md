# TASK-033: The map search and filters update the visible markers

- **Status:** Ready
- **Date:** 2026-12-11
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
