# TASK-031: Every asset appears on the map as a status marker and clusters at scale

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/package.json` | Modified | Adds `react-leaflet-cluster` and its marker-cluster types (How step 2) |
| `frontend/yarn.lock` | Modified | Locks the clustering dependency tree |
| `frontend/src/features/map/components/AssetMarkers.tsx` | Created | Fetches no data itself; renders one clustered marker per map point, status glyphs, selection, and keyboard activation (How steps 1, 2, 4) |
| `frontend/src/features/map/components/map-markers.css` | Created | Marker/token colors, selected ring, focus style, cluster colors (How steps 2-3) |
| `frontend/src/features/map/components/status-marker.ts` | Created | One status-to-icon/color mapping shared by the markers and legend (How step 3) |
| `frontend/src/features/map/components/MapView.tsx` | Modified | Adds the clustered marker layer and feeding/loading/error/empty map notices (How steps 1, 5) |
| `frontend/src/features/map/components/StatusLegend.tsx` | Modified | Uses the shared status marker mapping so the legend stays in sync (How step 3) |
| `frontend/src/features/map/pages/MapPage.tsx` | Modified | Fetches `useMapAssets`, owns selection and the polite announcement (How step 4) |
| `frontend/src/features/map/pages/MapPage.test.tsx` | Modified | Tests markers, statuses, clustering wrapper, selection, keyboard, empty, loading, and error states |
| `frontend/src/shared/i18n/locales/en/map.json` | Modified | Marker title/selection and feed state strings |
| `frontend/src/shared/i18n/locales/ar/map.json` | Modified | Arabic marker title/selection and feed state strings |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given assets in all three statuses, When the map loads, Then each asset appears at its coordinates with the matching status marker and legend entry | Unit `MapPage.test.tsx > renders one clustered marker per asset at its coordinates with its status glyph` (3 markers, positions, good/maintenance/out classes, keyboard marker labels) plus temporary Playwright test 1 (3 markers, all three status classes, all three legend labels) | Pass |
| 2 | Given a dense area, When the map is zoomed out, Then nearby markers cluster; zooming in expands the cluster into individual markers | Temporary Playwright test 2: 200 assets at one point rendered as a cluster labeled `200` with zero individual markers; clicking the cluster through zoom levels expanded to visible individual markers | Pass |
| 3 | Given 10,000 assets, When the map renders, Then the marker layer is clustered rather than rendering 10,000 individual DOM markers at once | Temporary Playwright test 3: 10,000 feed points rendered a cluster labeled `10000`; `.geo-map-marker` DOM count stayed below 100 | Pass |
| 4 | Given a marker, When it is selected by keyboard or pointer, Then the asset is marked as selected and its number/name is announced | Temporary Playwright test 1: pointer click set `geo-map-marker--selected` and `aria-pressed="true"`; focusing another marker and pressing Enter selected it and updated the polite live region to its number/name. Unit tests cover pointer and keyboard selection | Pass |
| 5 | Given an empty result, When the map renders, Then a clear empty message appears and the map remains usable | Temporary Playwright test 4: `No assets to show on the map.` shown while `.leaflet-container` and loaded tiles remained visible with no markers/clusters. Unit test `shows a clear empty message while keeping the map usable` also passes | Pass |

Commands run:
- `frontend`: `yarn format` → wrote the new/changed TypeScript files.
- `frontend`: `yarn lint` → pass.
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn format:check` → pass.
- `frontend`: `yarn test` → 13 files, 68 tests passed (14 in `MapPage.test.tsx`).
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` → pass (map chunk ~247 kB, map CSS ~2 kB; the existing >500 kB main-chunk warning remains).
- Temporary Playwright harness against the running frontend with mocked auth/feed/tiles → 4/4 tests passed; the temporary spec was removed afterwards.

### Deviations
- **`react-leaflet-cluster@4.1.3`:** the task allowed this library or a compatible marker-cluster plugin. Version 4.1.3 was selected after checking its peer dependencies (`react-leaflet ^5`, React 19, Leaflet ^1.9), which match the project. `@types/leaflet.markercluster@1.5.6` was added as a dev dependency for its transitive `leaflet.markercluster` types.
- **Feed state messages:** in addition to the required empty message, the map shows loading and error notices (with a retry button) so a slow or failed feed is not mistaken for an empty map.
- **Selection ownership:** `MapPage` owns `selectedAssetId` and the announcement; [TASK-032](TASK-032-map-asset-details-panel.md) can consume the same selection for the details panel.
- **Verification mocks:** the temporary Playwright harness mocked `/auth/me`, `/assets/map`, and OSM tile requests for deterministic clustering and accessibility checks.

### Follow-ups
- [TASK-032](TASK-032-map-asset-details-panel.md) should render the read-only details panel from the selected asset and keep the marker selected state.
- [TASK-033](TASK-033-map-search-and-filter.md) should pass the shared filter params into `useMapAssets`; the map already reacts to the returned feed.
- Cluster icons are not individually keyboard-focusable; keyboard users can use the zoom controls and then reach the expanded markers. Revisit only if cluster keyboard navigation becomes a requirement.
