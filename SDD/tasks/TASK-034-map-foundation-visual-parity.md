# TASK-034: Align the Leaflet map foundation markers, clusters, legend, and canvas styling with the approved prototype under DS-040

- **Status:** Blocked
- **Date:** 2026-12-18
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-017](TASK-017-map-foundation-markers-clustering.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)
- **Blocked by:** Q1 not approved: this task's Q1 is `Not decided yet` ([visual-parity answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md)); dependency not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md); clear when the technical owner records a written Q1 answer and [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md) is `Done`.
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-043](../ARCHITECTURE.md#arch-043), [DS-005](../design-system/README.md#ds-005), [DS-007](../design-system/README.md#ds-007), [DS-009](../design-system/README.md#ds-009), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-013](../design-system/README.md#ds-013), [DS-014](../design-system/README.md#ds-014), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-024](../design-system/README.md#ds-024), [DS-031](../design-system/README.md#ds-031), [DS-032](../design-system/README.md#ds-032), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/map/components, frontend/src/features/map/styles, frontend/src/features/map/lib
- **Thread:** None
- **Issue:** [#140](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/140)

## What

Bring the reusable Leaflet map foundation (canvas card, status markers, cluster markers, selection state, legend, overlay stacking, and attribution positioning) to visual parity with the approved prototype under [DS-040](../design-system/README.md#ds-040) without changing map data, clustering logic, or Leaflet behavior.

**Out of scope:** Map page filters/details layout ([TASK-019](TASK-019-map-page-filters-details.md)), asset location picker ([TASK-018](TASK-018-asset-location-picker-frontend.md)), and adding demo-only illustrative SVG maps or demo toasts.

## Why

[DS-040](../design-system/README.md#ds-040) makes the prototype's layout, ordering, colors, and components binding for all eight screens excluding demo-only elements, and [DS-032](../design-system/README.md#ds-032) requires color+glyph markers, a text legend, self-contained `divIcon` markers, and an isolated stacking context. The map foundation is shared by the Map page and picker, so its visual primitives must match the prototype's map chrome before map-screen parity can hold.

## How

1. Align the map canvas and card styling: `#EAF0F3` canvas background, radius 8px, 1px `color.border.default`, overflow hidden, prototype min-heights (540px card, 400px at ≤980px, picker 230px handled by [TASK-018](TASK-018-asset-location-picker-frontend.md)) via shared classes/tokens from [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), and Leaflet container isolation (`isolation: isolate; z-index: 0`).
2. Restyle status markers as 28×28px circles with 2px white borders, `shadow.marker`, white glyphs 11px/700 (`✓` good on `color.success.700`, `!` needs maintenance on `color.warning.500`, `×` out of service on `color.danger.500`), z-index 3 inside the map context, 120ms ease-out transform transition, hover scale 1.12, selected outline 3px `color.secondary.600` offset 2px.
3. Restyle cluster markers to min-width/height 40px, padding 0 6px, full radius, 3px white border, primary-700 fill, white 12px/800 count, z-index 5, `shadow.cluster`, hover scale 1.08, expanded state secondary-700, focus outline 3px `color.secondary.600` offset 3px; keep cluster expansion/zoom behavior from [TASK-017](TASK-017-map-foundation-markers-clustering.md).
4. Restyle the legend to the prototype `.legend`/`.legend-item`/`.legend-dot` specs (`rgba(255,255,255,.94)` background, 1px border, radius 6px, padding 6px 10px, 11.5px, `shadow.md`, 9px dots with 1.5px white border and ring shadow) and keep it always visible over the map overlay area with pointer-events handling; ensure overlay z-index 5 and attribution z-index 4 with prototype positioning and real Leaflet attribution.
5. Add/update tests for marker classes/glyphs, selected state class, cluster size/expanded/focus classes, legend markup/styles, stacking-context CSS, and reduced-motion behavior; ensure no demo-only map hint or illustrative SVG map is added. Run frontend typecheck, lint, format:check, tests, and build.

## Acceptance criteria

- **Given** the map foundation renders assets by status, **When** compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), **Then** markers are 28px colored circles with white borders, white `✓`/`!`/`×` glyphs, marker shadows, and hover transform matching the prototype.
- **Given** assets are clustered, **When** clusters render, **Then** clusters are at least 40px circles with 3px white borders, primary-700 background, white count, shadow, hover scale, expanded secondary-700 state, and focus outline matching the prototype.
- **Given** a selected marker, **When** selection state applies, **Then** it receives the prototype secondary-600 outline with offset while other markers remain unselected; **Given** reduced motion, **Then** marker/cluster transform transitions are disabled.
- **Given** the map legend and overlay, **When** rendered, **Then** legend sizing/colors/positions and map stacking context match the prototype, and real Leaflet attribution is positioned bottom-end without using the demo hint.
- **Given** Arabic RTL and English LTR, **When** the map renders, **Then** the map canvas remains unmirrored per [DS-031](../design-system/README.md#ds-031) while overlay chrome follows page direction.
- **Given** the map foundation code, **When** typecheck, lint, format:check, tests, and build run, **Then** all pass.

## Blockers

- Q1 not approved: [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md) records the visual-parity route only; this task's Q1 awaits the technical owner's written answer.
- Dependency not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md).

## Open questions

- Should [TASK-034](TASK-034-map-foundation-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? : recommended: option A (see Planning decisions)

## Planning decisions

**Q1:** Should [TASK-034](TASK-034-map-foundation-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).
