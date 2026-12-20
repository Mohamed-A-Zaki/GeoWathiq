# TASK-034: Align the Leaflet map foundation markers, clusters, legend, and canvas styling with the approved prototype under DS-040

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-017](TASK-017-map-foundation-markers-clustering.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)
- **Blocked by:** None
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

None. [TASK-017](TASK-017-map-foundation-markers-clustering.md) and [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md) are Done; Q1 approved 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Open questions

None

## Planning decisions

**Q1:** Should [TASK-034](TASK-034-map-foundation-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/map/styles/map.css | Updated | Prototype canvas/card tokens, 28px status marker dots with shadows/hover/selection, 40px cluster pills with expanded/focus states, overlay legend and dot styles, bottom-end Leaflet attribution, and reduced-motion guards (How steps 1-4) |
| frontend/src/features/map/lib/markers.ts | Updated | Replaced Lucide icon definitions with the shared text glyphs (`✓`, `!`, `×`) used by marker `divIcon` markup (How step 2) |
| frontend/src/features/map/lib/cluster.ts | Updated | Toggles the cluster expanded class and `aria-expanded` on `spiderfied`/`unspiderfied` and removes those listeners on cleanup while preserving clustering behavior (How step 3) |
| frontend/src/features/map/components/MapLegend.tsx | Updated | Renders the status glyph as a decorative text span alongside each color swatch instead of a Lucide SVG (How step 4) |
| frontend/src/features/map/lib/markers.test.ts | Updated | Covers marker/cluster prototype token values, text glyph markup without SVG/icons, selected/expanded/focus CSS, legend/attribution CSS, and reduced-motion rules (How step 5) |
| frontend/src/features/map/components/MapLegend.test.tsx | Updated | Asserts the text glyphs and decorative no-SVG legend markup in English and Arabic (How step 5) |
| frontend/src/features/map/components/MarkerLayer.test.tsx | Updated | Asserts marker text glyphs at high zoom and exercises cluster markup plus the spiderfied/unspiderfied expanded-state class toggle (How steps 2, 3, 5) |
| frontend/src/features/map/components/MapCanvas.test.tsx | Updated | Asserts legend overlay/class, text glyphs in Arabic, real Leaflet attribution, and absence of the demo hint or an illustrative root SVG map (How steps 4, 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the map renders assets by status, Then markers are 28px colored circles with white borders, white `✓`/`!`/`×` glyphs, marker shadows, and hover transform matching the prototype. | `markers.test.ts > status marker definitions and icons > builds self-contained 28px divIcon markers with a distinct text glyph per status`; `markers.test.ts > map foundation visual parity styles > matches the approved prototype values through the shared map tokens`, `styles 28px status markers, text glyphs, hover scale, selection outline, and z-index 3`; `MarkerLayer.test.tsx > groups nearby markers at low zoom and expands them at high zoom with distinct status classes, glyphs, and accessible labels` | Pass |
| 2 | Given assets are clustered, Then clusters are at least 40px circles with 3px white borders, primary-700 background, white count, shadow, hover scale, expanded secondary-700 state, and focus outline matching the prototype. | `markers.test.ts > status marker definitions and icons > builds cluster icons with a readable count and localized accessible label`; `markers.test.ts > map foundation visual parity styles > styles 40px clusters, count typography, hover scale, expanded state, and focus outline`; `MarkerLayer.test.tsx > toggles the expanded state class on the cluster element when it is spiderfied and unspiderfied` | Pass |
| 3 | Given a selected marker, Then it receives the prototype secondary-600 outline with offset while others remain unselected; Given reduced motion, Then marker/cluster transform transitions are disabled. | `MarkerLayer.test.tsx > highlights only the selected marker, keeps it highlighted after cluster expansion, and toggles without rebuilding the group`; `markers.test.ts > map foundation visual parity styles > styles 28px status markers, text glyphs, hover scale, selection outline, and z-index 3`, `disables marker and cluster transitions and transforms under reduced motion` | Pass |
| 4 | Given the map legend and overlay, Then legend sizing/colors/positions and map stacking context match the prototype, and real Leaflet attribution is positioned bottom-end without the demo hint. | `markers.test.ts > map foundation visual parity styles > styles the prototype legend, overlay stacking, and bottom-end Leaflet attribution`; `MapLegend.test.tsx` (all tests); `MapCanvas.test.tsx > loads tiles only from the configured URL template, shows the configured attribution, and keeps the legend always visible` | Pass |
| 5 | Given Arabic RTL and English LTR, Then the map canvas remains unmirrored per [DS-031](../design-system/README.md#ds-031) while overlay chrome follows page direction. | `MapCanvas.test.tsx > keeps the unmirrored map, tiles, bounds, and legend translated in Arabic RTL mode`; `MapCanvas.props.test.tsx > MapCanvas map configuration > keeps the KSA bounds, configured tiles, and unmirrored container in Arabic without a dir override`; `MapLegend.test.tsx > renders translated Arabic status names plus color class and glyphs without mirroring`; `MarkerLayer.test.tsx > localizes marker and cluster accessible labels in Arabic` | Pass |
| 6 | Given the map foundation code, When typecheck, lint, format:check, tests, and build run, Then all pass. | `yarn typecheck`; `yarn lint`; `prettier --check` on touched TS/TSX files; `yarn test`; `yarn build`; repo-wide `yarn format:check` (see Deviations) | Pass (scoped; repo-wide format check pre-existing failure outside Touches) |

Commands run from `frontend/`: `yarn typecheck` -> passed; `yarn lint` -> passed; `node node_modules/prettier/bin/prettier.cjs --check <touched files>` -> passed; `yarn test` -> 72 files / 586 tests passed; `yarn build` -> passed (`tsc -b && vite build`, existing main-chunk size warning only); `yarn format:check` -> failed only on pre-existing uncommitted `src/features/auth/pages/SignInPage.tsx` and `SignInPage.test.tsx` (outside `Touches`). Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is **frontend behavior** (marker/legend markup, cluster expanded-state class, and styling), so the "Frontend behavior" row applies: affected map tests, type-check, and lint ran during editing; the full frontend unit suite, type-check, lint, build, and scoped format check ran before `Done`.

### Deviations
- Marker and cluster `z-index` token declarations use `!important` so the prototype `3`/`5` values override Leaflet's inline latitude-based marker z-index inside the isolated map context; clustering, zoom, selection, and cleanup behavior remain unchanged.
- The legend's accessible `h2` is visually hidden so the overlay chrome matches the prototype (which has no visible heading) while preserving the section's accessible name.
- Repo-wide `yarn format:check` is blocked by pre-existing unrelated uncommitted changes in `frontend/src/features/auth/pages/SignInPage.tsx` and `SignInPage.test.tsx`; those files are outside this task's `Touches` and were not modified. All files touched by this task pass Prettier's check.
- Legacy unimported v1 files under `frontend/src/features/map/components/` (`StatusLegend.tsx`, `AssetMarkers.tsx`, `status-marker.ts`, `map-markers.css`) still contain the old Lucide icon mapping; the active `MapCanvas`/`MapLegend` path uses the text glyphs.

### Follow-ups
- Format the pre-existing dirty `SignInPage.tsx` and `SignInPage.test.tsx` in their owning task before a project-wide format checkpoint.
- If the legacy v1 map component files remain unused after the visual-parity wave, remove or migrate them in a dedicated cleanup task so no old Lucide glyph mapping remains in the map feature.

