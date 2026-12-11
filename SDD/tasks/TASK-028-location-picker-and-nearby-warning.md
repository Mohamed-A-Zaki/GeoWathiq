# TASK-028: The asset form can set a location by pin and warns about nearby assets

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-024](TASK-024-nearby-asset-check.md), [TASK-025](TASK-025-assets-api-hooks.md)
- **Blocked by:** None
- **Sources:** [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [DB-006](../DATABASE.md#db-006), [DS-016](../design-system/README.md#ds-016), [ARCH-016](../ARCHITECTURE.md#arch-016)
- **Touches:** `frontend/src/features/assets/components/AssetLocationPicker.tsx`, `frontend/package.json`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#32](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/32)

## What
The asset form has a map picker that sets a required point by click or drag and shows the existing assets within 50 metres without blocking the save.

**Out of scope:** the rest of the form fields and the save flow ([TASK-029](TASK-029-asset-form.md)), and the read-only map page ([TASK-030](TASK-030-map-page-foundation.md)–[TASK-033](TASK-033-map-search-and-filter.md)).

## Why
[PRD-033](../prds/PRD-033-map-location-capture.md) requires a pin-captured location and [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) requires the 50 m warning. [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) chose Leaflet/OSM and [ARCH-016](../ARCHITECTURE.md#arch-016) owns the proximity query. Without this component the form cannot satisfy the mandatory-location rule.

## How
1. Install `leaflet`, `react-leaflet`, and `@types/leaflet`; import Leaflet's CSS once and add the OSM tile layer with the required attribution.
2. Create `features/assets/components/AssetLocationPicker.tsx` with a controlled `{ lat, lng } | null` value, a click-to-place marker, drag-to-move, and a clear action; start the view over Riyadh (24.7136, 46.6753) when no value exists and center on the value when editing.
3. On each settled position, call `useNearbyAssets` after a 300 ms debounce, passing the coordinates and the current asset id as `excludeId`; render an inline `Alert` listing the nearby asset numbers and names.
4. Keep the warning advisory: never disable the save button because of it; only missing coordinates block saving.
5. Provide a keyboard-operable coordinate fallback (latitude/longitude inputs synced with the marker), a focusable map container, and the nearby list as text; do not mirror the tiles in RTL.
6. Add the `location` translation keys.

## Acceptance criteria
- **Given** an empty picker, **When** the admin clicks the map, **Then** a marker appears and the value is set to those coordinates.
- **Given** a placed marker, **When** it is dragged and released, **Then** the value updates to the final position.
- **Given** an existing asset within 50 metres, **When** the pin settles, **Then** an inline warning lists it and the save remains available.
- **Given** no asset within 50 metres, **When** the pin settles, **Then** no warning is shown.
- **Given** no pin, **When** the form is validated, **Then** the location is reported as required.
- **Given** keyboard-only use, **When** the coordinate inputs change, **Then** the marker moves to the entered point.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
