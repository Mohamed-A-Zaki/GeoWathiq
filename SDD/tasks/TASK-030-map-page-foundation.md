# TASK-030: The map page renders the OpenStreetMap view inside the app

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/map/index.ts` | Created | Public feature entry point exporting the page ([ARCH-010](../ARCHITECTURE.md#arch-010)) |
| `frontend/src/features/map/pages/MapPage.tsx` | Created | Map page with title, status legend shell, and a responsive map region (How steps 1-3) |
| `frontend/src/features/map/components/MapView.tsx` | Created | Leaflet `MapContainer`, OSM tiles, logical zoom/attribution positions, keyboard-focusable container, tile loading/error state (How steps 2, 4, 5) |
| `frontend/src/features/map/components/StatusLegend.tsx` | Created | Always-visible status legend with marker color, Lucide icon, and localized text (How step 3) |
| `frontend/src/features/map/pages/MapPage.test.tsx` | Created | Unit tests for the map, legend, accessibility, RTL controls, tile states, and both roles |
| `frontend/src/shared/i18n/locales/en/map.json` | Created | `map` namespace strings (How step 5) |
| `frontend/src/shared/i18n/locales/ar/map.json` | Created | Arabic `map` namespace strings (How step 5, [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)) |
| `frontend/src/shared/i18n/index.ts` | Modified | Registers the `map` namespace in resources and `ns` (How step 5) |
| `frontend/src/app/router.tsx` | Modified | Lazy `/map` route under the protected shell with a Suspense fallback (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a signed-in user, When `/map` is opened, Then the Leaflet map renders with OSM tiles and attribution | Temporary Playwright harness (3/3 passed), Viewer test: `.leaflet-tile` `src` matched `tile.openstreetmap.org`, the OpenStreetMap attribution link was visible, and the Leaflet container rendered | Pass |
| 2 | Given a small viewport, When the page renders, Then the map remains usable and the controls do not overlap the shell | Temporary harness, 390×844 System Admin test: map width ≤ 390 px and height ≥ 300 px; map and zoom-control tops were below the header bottom; horizontal overflow ≤ 1 px | Pass |
| 3 | Given Arabic, When the page renders, Then the controls use logical positions and the map content is not mirrored | Temporary harness, Arabic test: `html[dir=rtl]`; zoom control x > map center and attribution x < map center; map container `dir="ltr"`; computed transform `none`/identity | Pass |
| 4 | Given the status legend, When it renders, Then all three statuses are listed with text and their color/icon | Temporary harness (english and Arabic) plus `MapPage.test.tsx > lists all three statuses in the legend with text and an icon`: 3 list items, 3 icons, and the Good / Needs maintenance / Out of service labels (Arabic in RTL) visible | Pass |
| 5 | Given a Viewer or System Admin, When the route is opened, Then both can see the map (read-only) | Temporary harness ran the same `/map` route with mocked `viewer` and `system_admin` sessions; both rendered the map and legend, and no add/edit/delete buttons were present | Pass |

Commands run:
- `frontend`: `yarn format` → wrote the new/changed TypeScript files.
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass.
- `frontend`: `yarn format:check` → pass.
- `frontend`: `yarn test` → 13 files, 62 tests passed (8 in `MapPage.test.tsx`).
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` → pass (the map page emits its own `map-*.js` chunk; the existing >500 kB main-chunk warning remains).
- Temporary Playwright harness against the running frontend + API → 3/3 tests passed; the temporary spec was removed afterwards.

### Deviations
- **Registered the `map` namespace in `frontend/src/shared/i18n/index.ts`:** the file is outside the task's `Touches` list (which lists only `frontend/src/shared/i18n/locales/`), but How step 5 requires the namespace to be registered. Asked as a choice; the user chose "Edit index.ts (Recommended)". Recorded here for the claim scope.
- **`frontend/package.json` unchanged:** the task lists it in `Touches`, but `leaflet` and `react-leaflet` were already installed by [TASK-028](TASK-028-location-picker-and-nearby-warning.md), so no dependency change was needed.
- **Verification mocks:** the temporary Playwright harness mocked `/auth/me` for the two roles and fulfilled OSM tile requests with a 1×1 PNG, so the acceptance checks were deterministic and did not depend on external tile availability.

### Follow-ups
- [TASK-031](TASK-031-map-markers-status-and-clustering.md) will add markers and clustering to `MapView` and extend the existing `StatusLegend` component.
- [TASK-032](TASK-032-map-asset-details-panel.md) will add the read-only asset details panel over the map.
- [TASK-033](TASK-033-map-search-and-filter.md) will add the shared filter bar above the map.
