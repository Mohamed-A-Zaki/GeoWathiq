# TASK-031: Every asset appears on the map as a status marker and clusters at scale

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-030](TASK-030-map-page-foundation.md), [TASK-023](TASK-023-asset-search-filter-and-map-feed.md), [TASK-025](TASK-025-assets-api-hooks.md)
- **Blocked by:** None
- **Sources:** [PRD-024](../prds/PRD-024-map-assets-by-status.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [DB-006](../DATABASE.md#db-006), [DS-007](../design-system/README.md#ds-007), [DS-016](../design-system/README.md#ds-016), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-024](../ARCHITECTURE.md#arch-024)
- **Touches:** `frontend/src/features/map/components/`, `frontend/src/features/map/pages/MapPage.tsx`, `frontend/package.json`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#35](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/35)

## What
The map displays all assets as markers distinguished by status, clusters them when zoomed out, and keeps a readable legend.

**Out of scope:** the details panel ([TASK-032](TASK-032-map-asset-details-panel.md)), search/filter ([TASK-033](TASK-033-map-search-and-filter.md)), and any map editing (location capture lives in [TASK-028](TASK-028-location-picker-and-nearby-warning.md)).

## Why
[PRD-024](../prds/PRD-024-map-assets-by-status.md) requires every asset on the map with status-distinct markers, and [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) notes that clustering is needed for about 10,000 assets. [DS-007](../design-system/README.md#ds-007) makes status a separate semantic color set and [ARCH-023](../ARCHITECTURE.md#arch-023) keeps the components in the map feature.

## How
1. Fetch the lightweight map feed with `useMapAssets` and render one marker per asset at its coordinates; use a status-specific icon from `shared/assets/` or a Lucide glyph with the `color.map.marker.*` tokens.
2. Install and configure `react-leaflet-cluster` (or the marker-cluster plugin compatible with the installed React/Leaflet versions); cluster when zoomed out and expand as the user zooms in.
3. Keep the legend in sync with the marker colors and include the status text and icon shape so status is not conveyed by hue alone.
4. On marker click, select the asset (the details panel is [TASK-032](TASK-032-map-asset-details-panel.md)) and announce the asset number/name to assistive technology.
5. Handle an empty feed with a clear map-level message and keep the tile layer visible; do not use the asset photo as the marker.

## Acceptance criteria
- **Given** assets in all three statuses, **When** the map loads, **Then** each asset appears at its coordinates with the matching status marker and legend entry.
- **Given** a dense area, **When** the map is zoomed out, **Then** nearby markers cluster; zooming in expands the cluster into individual markers.
- **Given** 10,000 assets, **When** the map renders, **Then** the marker layer is clustered rather than rendering 10,000 individual DOM markers at once.
- **Given** a marker, **When** it is selected by keyboard or pointer, **Then** the asset is marked as selected and its number/name is announced.
- **Given** an empty result, **When** the map renders, **Then** a clear empty message appears and the map remains usable.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
