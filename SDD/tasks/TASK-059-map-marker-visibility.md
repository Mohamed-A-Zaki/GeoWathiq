# TASK-059: Map and location-picker marker visibility

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [DS-007](../design-system/README.md#ds-007), [DS-016](../design-system/README.md#ds-016), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md)
- **Touches:** `frontend/src/features/assets/components/AssetLocationPicker.tsx`, `frontend/src/features/assets/components/asset-location-picker.css`, `frontend/src/features/map/components/map-markers.css`, `frontend/src/features/map/components/AssetMarkers.tsx`
- **Thread:** None
- **Issue:** [#65](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/65)

## What
The selected asset's pin is visible on the location-picker map, and the status markers on the asset map are visible and coloured on every zoom level.

**Out of scope:** clustering behaviour, marker popups/panels, the map feed endpoint, and the status legend.

## Why
The location picker uses Leaflet's default PNG icon via `Icon.Default.mergeOptions`. That image is not reliably bundled/served, so the pin renders as a broken/tiny image (screenshots: edit page shows a malformed marker where the asset pin should be). The map markers rely on a `divIcon` whose size/colour fallbacks are not defined, so a missing modifier class leaves them invisible. Both violate [PRD-024](../prds/PRD-024-map-assets-by-status.md) / [PRD-033](../prds/PRD-033-map-location-capture.md).

## How
1. In `AssetLocationPicker.tsx`, replace the default Leaflet icon options with an explicit `L.divIcon` pin (`className: 'geo-asset-pin'`, a dot child, `iconSize`, `iconAnchor`) and remove the `marker-icon*.png` imports and `Icon.Default.mergeOptions`.
2. Add `asset-location-picker.css` (imported by the picker) styling `.geo-asset-pin` / `.geo-asset-pin__dot` with the primary and focus tokens, explicit size, border and background.
3. In `map-markers.css`, give `.geo-map-marker` a default `--geo-marker-color` (primary), explicit `display:flex; width:100%; height:100%`, and keep the per-status modifier overrides so a marker is never transparent.
4. In `AssetMarkers.tsx`, keep the `divIcon` markup but ensure the inner dot element fills the icon box.
5. Run `tsc -b --noEmit` and `vitest run` (map and asset suites).

## Acceptance criteria
- **Given** an asset with a saved location, **When** the edit page opens, **Then** a visible pin is drawn at that location on the location-picker map.
- **Given** the location is changed by a map click or drag, **When** the pin moves, **Then** the pin remains visible.
- **Given** at least one asset, **When** the map page renders at city zoom, **Then** each marker is visible with its status colour.
- **Given** a marker's status modifier class, **When** it is missing, **Then** the default marker colour still renders a visible marker.
- **Given** the frontend, **When** `tsc -b --noEmit` and `vitest run` execute, **Then** they pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** Which marker rendering should the location picker use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | A self-contained `divIcon` pin styled with tokens (no PNG dependency) | ✅ | ✅ |
| B | Keep Leaflet's default PNG icon | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A.

## Implementation record

### Result
The location picker now uses a self-contained styled `divIcon` pin (no PNG dependency) and the map markers define a default colour and override Leaflet's div-icon chrome.

### Verification
| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `vitest run` (frontend, 95 tests) | Pass |
| `npm run build` | Pass |

## Spec changes
None.
