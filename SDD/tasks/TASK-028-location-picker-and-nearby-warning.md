# TASK-028: The asset form can set a location by pin and warns about nearby assets

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/assets/components/AssetLocationPicker.tsx` | Created | Controlled Leaflet pin picker, OSM tiles, coordinate fallback, debounced 50 m warning, and inline error slot (How steps 1–5) |
| `frontend/src/features/assets/components/AssetLocationPicker.test.tsx` | Created | Colocated coverage for click, drag, inputs, clear, nearby warning, save availability, required validation, and error state ([ARCH-033](../ARCHITECTURE.md#arch-033)) |
| `frontend/package.json` | Modified | Added `leaflet`, `react-leaflet`, and `@types/leaflet` (How step 1) |
| `frontend/yarn.lock` | Modified | Lockfile updated by the dependency install |
| `frontend/src/shared/i18n/locales/en/assets.json` | Modified | Added the `location` keys (How step 6) |
| `frontend/src/shared/i18n/locales/ar/assets.json` | Modified | Added the Arabic `location` keys (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an empty picker, when the admin clicks the map, then a marker appears and the value is set to those coordinates | `AssetLocationPicker.test.tsx > sets a marker when the map is clicked` | Pass |
| 2 | Given a placed marker, when it is dragged and released, then the value updates to the final position | `AssetLocationPicker.test.tsx > updates to the final position when the marker is dragged` | Pass |
| 3 | Given an existing asset within 50 metres, when the pin settles, then an inline warning lists it and the save remains available | `AssetLocationPicker.test.tsx > warns about nearby assets after the debounce without blocking save` (asserts the debounce, the `excludeId` call, the asset number/name, and an enabled save button) | Pass |
| 4 | Given no asset within 50 metres, when the pin settles, then no warning is shown | `AssetLocationPicker.test.tsx > shows no warning when no asset is within 50 metres` | Pass |
| 5 | Given no pin, when the form is validated, then the location is reported as required | `AssetLocationPicker.test.tsx > reports a missing location as required when the form is validated` (a test-only form harness validates the picker's `null` value and renders the `error` prop); `... > renders the error passed by the form` | Pass |
| 6 | Given keyboard-only use, when the coordinate inputs change, then the marker moves to the entered point | `AssetLocationPicker.test.tsx > moves the marker when the coordinate inputs change` | Pass |

Extra checks:
- `... > clears the marker and both coordinate inputs` covers the clear action.
- `... > starts over Riyadh when empty and centers on the value when editing` covers the initial view (How step 2).
- The map container gets its accessible name, description, and `role="application"` from `MapAccessibility`; Leaflet makes the container focusable by default (How step 5).
- The nearby list is rendered as text, and the tiles are not mirrored in RTL (How step 5).

Commands run:
- `yarn typecheck` → exit 0
- `yarn lint` → exit 0, no findings
- `yarn format:check` → all matched files pass
- `yarn test` → 10 files, 47 tests passed
- `yarn build` → exit 0; only the existing chunk-size warning (931.38 kB / 286.22 kB gzip)

### Deviations
- **Colocated test outside Touches:** [ARCH-033](../ARCHITECTURE.md#arch-033) requires a colocated test and every acceptance criterion needs a check, so `AssetLocationPicker.test.tsx` was added next to the component even though the task's `Touches` lists only the component file.
- **Criterion 5 verification:** the user chose the offered "Picker + form harness (Recommended)" option. TASK-028 verifies the picker's `value === null` contract and the `error` slot with a test-only form harness; [TASK-029](TASK-029-asset-form.md) must wire the real form validation and pass its error message to the picker.
- **Lockfile:** `frontend/yarn.lock` changed as a direct result of installing the three dependencies; it is not named in `Touches`.

### Follow-ups
- [TASK-029](TASK-029-asset-form.md) must render the asset form with `noValidate` (or otherwise let its zod validation run) and pass `error={fieldState.error?.message}` and the editing asset id as `excludeId` to the picker.
- None otherwise.
