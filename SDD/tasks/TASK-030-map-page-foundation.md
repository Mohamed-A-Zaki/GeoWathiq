# TASK-030: The map page renders the OpenStreetMap view inside the app

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-015](TASK-015-app-shell-and-role-navigation.md), [TASK-023](TASK-023-asset-search-filter-and-map-feed.md), [TASK-025](TASK-025-assets-api-hooks.md)
- **Blocked by:** None
- **Sources:** [PRD-024](../prds/PRD-024-map-assets-by-status.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [DS-016](../design-system/README.md#ds-016), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-024](../ARCHITECTURE.md#arch-024), [ARCH-031](../ARCHITECTURE.md#arch-031)
- **Touches:** `frontend/src/features/map/`, `frontend/src/app/router.tsx`, `frontend/src/shared/i18n/locales/`, `frontend/package.json`
- **Thread:** None
- **Issue:** [#34](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/34)

## What
The `/map` route renders a full Leaflet map with OpenStreetMap tiles, the status legend shell, and responsive RTL-safe controls.

**Out of scope:** asset markers and clustering ([TASK-031](TASK-031-map-markers-status-and-clustering.md)), the details panel ([TASK-032](TASK-032-map-asset-details-panel.md)), and search/filter ([TASK-033](TASK-033-map-search-and-filter.md)).

## Why
[PRD-024](../prds/PRD-024-map-assets-by-status.md) requires the assets on an interactive map, and [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) chose Leaflet with OSM tiles. [ARCH-003](../ARCHITECTURE.md#arch-003) gives the map its own frontend feature, and [ARCH-031](../ARCHITECTURE.md#arch-031) fixes the route location. Without this task there is no map surface for the marker and detail work.

## How
1. Create `frontend/src/features/map/` with a public `index.ts` and `pages/MapPage.tsx`; add the lazy `/map` route behind the protected shell.
2. Render a `MapContainer` with the OSM tile layer and attribution, zoom controls, and a view centered over Riyadh at an appropriate city zoom; make it fill the available content area and stay usable on small screens.
3. Add the status legend shell with the three statuses and their colors/icons (the markers arrive in [TASK-031](TASK-031-map-markers-status-and-clustering.md)); keep it always visible and not color-only.
4. Make the map container keyboard-focusable, keep the Leaflet controls on the correct logical side in RTL, and do not mirror the tiles.
5. Add the `map` translation namespace and a loading/error state for the tile view.

## Acceptance criteria
- **Given** a signed-in user, **When** `/map` is opened, **Then** the Leaflet map renders with OSM tiles and attribution.
- **Given** a small viewport, **When** the page renders, **Then** the map remains usable and the controls do not overlap the shell.
- **Given** Arabic, **When** the page renders, **Then** the controls use logical positions and the map content is not mirrored.
- **Given** the status legend, **When** it renders, **Then** all three statuses are listed with text and their color/icon.
- **Given** a Viewer or System Admin, **When** the route is opened, **Then** both can see the map (read-only).

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
