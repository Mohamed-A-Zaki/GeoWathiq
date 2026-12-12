# TASK-063: Contain the Leaflet map stacking context

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Fix
- **Depends on:** [TASK-030](TASK-030-map-page-foundation.md), [TASK-028](TASK-028-location-picker-and-nearby-warning.md)
- **Blocked by:** None
- **Sources:** [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [DS-016](../design-system/README.md#ds-016), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md)
- **Touches:** `frontend/src/features/map/components/MapView.tsx`, `frontend/src/features/assets/components/AssetLocationPicker.tsx`
- **Thread:** None
- **Issue:** [#69](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/69)

## What
The Leaflet viewport stays below every application layer: the sidebar/drawer and its overlay are not covered by the map, and an open Select or Dropdown menu renders above it.

**Out of scope:** marker styling, map feed data, filter behaviour, and the z-index scale itself.

## Why
Leaflet's panes use internal `z-index` values (`400`–`1000`) and its container does not create a stacking context, so those values compete in the page's root stacking context. The design system's layers are much lower (`--z-dropdown: 20`, `--z-overlay: 30`, `--z-modal: 40`), so the map paints over the sidebar/drawer and over an open Select menu (screenshots: the edit-page location map covers the "الحالة" dropdown, and the map covers the mobile navigation sheet).

## How
1. Add the `isolate` utility (`isolation: isolate`) to the `MapContainer` className in `MapView.tsx` and `AssetLocationPicker.tsx` so Leaflet's internal z-indexes are scoped to the map.
2. Keep the map's own overlays (messages, loading, tile status) as siblings of the container so they stay above it by DOM order.
3. Do not change `--z-*` tokens or the Select/Dropdown/Sheet z-index; the map must sit at the base layer.
4. Verify `tsc -b --noEmit`, `vitest run`, `eslint`, and `vite build`.

## Acceptance criteria
- **Given** the asset edit page, **When** a Select above the map is opened, **Then** the menu renders above the map.
- **Given** the asset edit page, **When** the map is visible, **Then** it does not cover the sidebar.
- **Given** the map page on mobile, **When** the navigation sheet is opened, **Then** the sheet and its overlay render above the map.
- **Given** the map, **When** it is focused or has controls, **Then** its own zoom/attribution controls stay usable inside the viewport.
- **Given** the frontend, **When** `tsc -b --noEmit`, `vitest run`, `eslint`, and `vite build` execute, **Then** they pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should the map be kept below the UI layers?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create a stacking context on the map container (`isolation: isolate`) | ✅ | ✅ |
| B | Raise every application layer above `z-index: 1000` | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A.

## Implementation record

### Result
Both Leaflet containers (`MapView` and `AssetLocationPicker`) now carry the `isolate` utility, so Leaflet's `z-index: 400–1000` panes are scoped to the map's own stacking context and can no longer paint over the header, the navigation sheet, or an open Select/Dropdown.

### Verification
| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `vitest run` (frontend, 96 tests) | Pass |
| `npm run build` (contains `isolation:isolate`) | Pass |
| Manual: open Select above the edit-page map | Pending user check |

## Spec changes
None.
