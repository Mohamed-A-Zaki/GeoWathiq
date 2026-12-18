# TASK-017: Create the configurable Leaflet map canvas with KSA bounds, status markers, clustering, and always-visible legend

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-024](../ARCHITECTURE.md#arch-024), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-035](../ARCHITECTURE.md#arch-035), [ARCH-038](../ARCHITECTURE.md#arch-038), [DS-001](../design-system/README.md#ds-001), [DS-005](../design-system/README.md#ds-005), [DS-007](../design-system/README.md#ds-007), [DS-010](../design-system/README.md#ds-010), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-024](../design-system/README.md#ds-024), [DS-031](../design-system/README.md#ds-031), [DS-032](../design-system/README.md#ds-032), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/package.json, frontend/src/features/map/components/MapCanvas.tsx, frontend/src/features/map/components/MarkerLayer.tsx, frontend/src/features/map/components/MapLegend.tsx, frontend/src/features/map/lib/leaflet.ts, frontend/src/features/map/lib/markers.ts, frontend/src/features/map/lib/cluster.ts, frontend/src/features/map/styles/map.css, frontend/src/shared/config/map.ts, frontend/src/shared/i18n/locales/ar/map.json, frontend/src/shared/i18n/locales/en/map.json
- **Thread:** None
- **Issue:** [#123](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/123)

## What

Build a reusable read-only Leaflet map canvas that loads tiles from validated runtime configuration, opens over the Saudi Arabia bounds, renders every status with distinct color and glyph markers under clustering, and shows an always-visible text legend.

**Out of scope:** Map page routing, shared filter bar, data fetching, marker selection details panel ([TASK-019](TASK-019-map-page-filters-details.md)), and map display of 10,000 assets in a running browser (measured by [TASK-023](TASK-023-test-harness-and-measurement.md)).

## Why

[PRD-024](../prds/PRD-024-map-assets-by-status.md) requires every non-deleted asset on the map distinguished by status without relying on color alone; [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) selects Leaflet/react-leaflet with configurable tile URLs and marker clustering; [DS-007](../design-system/README.md#ds-007) and [DS-032](../design-system/README.md#ds-032) require semantic status colors plus glyphs and an accessible legend; [DS-031](../design-system/README.md#ds-031) keeps map content unmirrored in RTL.

## How

1. Add `leaflet`, `react-leaflet`, `leaflet.markercluster`, and matching type packages to `frontend/package.json`; create `frontend/src/shared/config/map.ts` reading `VITE_TILE_URL` and `VITE_TILE_ATTRIBUTION` with a clear startup error when the tile URL is missing, never hard-coding a tile host outside that config, and expose the KSA initial bounds from shared validation.
2. Implement `frontend/src/features/map/lib/leaflet.ts` and `markers.ts`: build self-contained `divIcon` markers with isolated stacking context, status class, color token, distinct glyph/shape, and localized accessible label for `good`, `needs_maintenance`, and `out_of_service`; define a glyph even if CSS colors fail to load.
3. Implement `MapCanvas` with `MapContainer`, tile layer (`VITE_TILE_URL`, attribution), KSA bounds initial view, marker layer, and an explicit opt-out from RTL mirroring on the map container so tiles and controls are not flipped in Arabic; keep Leaflet CSS scoped under `features/map/styles/map.css`.
4. Implement `MarkerLayer` with `leaflet.markercluster` through a React wrapper in `cluster.ts`: cluster nearby markers at low zoom and expand at higher zoom, render cluster icons with readable counts and isolated stacking, clean up cluster groups on unmount or data change, and emit marker selection through an `onSelect(assetId)` callback without any edit/delete actions.
5. Implement `MapLegend` showing all three statuses at all times with color, glyph, and localized Arabic/English status names; add localized map legend and marker labels, then add Vitest/RTL tests for config validation, three distinct status marker glyphs/classes and accessible labels, legend completeness, selection callback, cluster grouping at low zoom versus expansion at high zoom, cleanup on rerender, and unmirrored RTL container.

## Acceptance criteria

- **Given** `VITE_TILE_URL` and attribution are configured, **When** the map canvas mounts, **Then** tile requests use only that configured URL template and the attribution is displayed.
- **Given** `VITE_TILE_URL` is missing, **When** the map config loads, **Then** a clear non-secret error names the missing variable and no request is sent to a hard-coded tile host.
- **Given** assets in all three statuses, **When** rendered, **Then** each marker has the matching status color class, a distinct glyph/shape, and a localized accessible label distinguishable without color.
- **Given** nearby markers at a low zoom level, **When** the marker layer renders, **Then** a cluster symbol displays the grouped count; **When** zoomed in to separate them, **Then** individual status markers appear.
- **Given** an asset marker, **When** selected, **Then** `onSelect` receives that asset id and no edit or delete control is rendered by the canvas.
- **Given** the map in Arabic RTL mode, **Then** the KSA initial bounds apply and the map canvas, tile layer, and legend are not mirrored; **When** the legend renders, **Then** all three statuses show translated names plus color and glyph.
- **Given** the map data changes or the canvas unmounts, **When** React rerenders or cleans up, **Then** the previous cluster group and marker listeners are removed without duplicates or leaks visible in tests.
- **Given** the map foundation code, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-017 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-17
- **Finished:** 2026-12-17
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/package.json | Modified | Added the `leaflet.markercluster` dependency alongside the existing `leaflet`, `react-leaflet`, `@types/leaflet`, and `@types/leaflet.markercluster` packages (How step 1). |
| frontend/src/shared/config/map.ts | Created | Validated public map configuration: `loadMapConfig`/`resolveMapConfig` read `VITE_TILE_URL` and `VITE_TILE_ATTRIBUTION`, freeze trimmed values, default attribution to `''`, throw a non-secret `MapConfigError` naming `VITE_TILE_URL` when missing, and expose `KSA_INITIAL_BOUNDS` from shared validation (How step 1; AC1, AC2). |
| frontend/src/shared/config/map.test.ts | Created | Verifies KSA initial bounds, trimmed/frozen config, optional attribution, clear missing-URL error, Vite env reading, and the absence of a hard-coded tile host (How step 1, 5; AC1, AC2). |
| frontend/src/features/map/lib/leaflet.ts | Created | Single Leaflet entry point that registers `leaflet.markercluster`, exposes `L`, marker/cluster pixel sizes, and imports the scoped map stylesheet (How steps 2-4). |
| frontend/src/features/map/lib/markers.ts | Created | Status marker definitions (status class, color token, Lucide glyph, locale key) shared by markers and legend, self-contained status `divIcon` markup with inline glyph and escaped label, and cluster `divIcon` with visible count and accessible label (How step 2; AC3, AC4). |
| frontend/src/features/map/lib/markers.test.ts | Created | Verifies three distinct status classes, color tokens, glyphs, and label keys; icon markup; label escaping; CSS-scoped vendor imports and unmirrored opt-out; and cluster icon count/label (How steps 2-3, 5; AC1, AC3, AC4). |
| frontend/src/features/map/lib/cluster.ts | Created | `useMarkerClusterGroup` React wrapper around `leaflet.markercluster`: builds read-only markers with localized accessible labels and pointer/keyboard selection through `onSelect`, clusters at low zoom and expands at high zoom, and removes the previous group and every marker listener on data/locale change or unmount (How step 4; AC3-AC5, AC7). |
| frontend/src/features/map/styles/map.css | Created | Scoped Leaflet and marker-cluster vendor CSS imports plus map canvas, status marker, cluster icon, always-visible legend overlay, and explicit unmirrored-container rules with isolated stacking contexts (How steps 2-4; AC6). |
| frontend/src/features/map/components/MapCanvas.tsx | Created | Reusable read-only canvas with `MapContainer` over `KSA_INITIAL_BOUNDS`, configured `TileLayer`, `MarkerLayer`, labeled `MapRegion`, always-visible `MapLegend` overlay, and unmirrored container class (How step 3; AC1, AC2, AC6). |
| frontend/src/features/map/components/MarkerLayer.tsx | Created | Connects `useMarkerClusterGroup` to i18n marker/cluster labels and the `onSelect(assetId)` callback with no edit/delete surface (How step 4; AC3-AC5). |
| frontend/src/features/map/components/MapLegend.tsx | Created | Always renders all three statuses with color class, decorative glyph, and localized status name; used as the map's `aria-describedby` target (How step 5; AC6). |
| frontend/src/features/map/components/MapCanvas.test.tsx | Created | Real-Leaflet tests for configured tile requests/attribution/legend, missing `VITE_TILE_URL` error with no map/tile request, and Arabic RTL unmirrored bounds/legend (How step 5; AC1, AC2, AC6). |
| frontend/src/features/map/components/MapCanvas.props.test.tsx | Created | Mocked react-leaflet tests for KSA bounds initial view, bounds padding, tile URL/attribution, unmirrored class without a `dir` override, and map region label/description in English and Arabic (How steps 3, 5; AC1, AC6). |
| frontend/src/features/map/components/MapLegend.test.tsx | Created | Verifies always-visible legend completeness, localized English/Arabic status names plus color class and glyphs, and section/accessibility labeling (How step 5; AC6). |
| frontend/src/features/map/components/MarkerLayer.test.tsx | Created | Real-Leaflet tests for low-zoom cluster count, high-zoom individual status markers with classes/glyphs/labels, pointer and keyboard selection without edit/delete actions, Arabic cluster/marker labels, and cluster-group/listener cleanup on data change and unmount (How step 4, 5; AC3, AC4, AC5, AC7). |
| frontend/src/shared/i18n/locales/ar/map.json | Modified | Added Arabic marker label, cluster accessible label, legend title/status names (corrected good to `بحالة جيدة`), and kept existing map labels (How step 5). |
| frontend/src/shared/i18n/locales/en/map.json | Modified | Added matching English marker label, cluster accessible label, and legend status names (How step 5). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given `VITE_TILE_URL` and attribution are configured, When the map canvas mounts, Then tile requests use only that configured URL template and the attribution is displayed. | `src/shared/config/map.test.ts > map configuration > validates, trims, and freezes the configured tile URL and attribution`, `... defaults a missing or blank attribution to an empty string`, `... reads the approved Vite env variables at load time`, `... never hard-codes a tile host in the map config module`; `src/features/map/components/MapCanvas.test.tsx > MapCanvas > loads tiles only from the configured URL template, shows the configured attribution, and keeps the legend always visible`; `src/features/map/components/MapCanvas.props.test.tsx > MapCanvas map configuration > opens on the KSA initial bounds with the configured tile layer and an unmirrored container` | Pass |
| 2 | Given `VITE_TILE_URL` is missing, When the map config loads, Then a clear non-secret error names the missing variable and no request is sent to a hard-coded tile host. | `src/shared/config/map.test.ts > map configuration > throws a clear non-secret error naming VITE_TILE_URL when missing`, `... fails loadMapConfig when VITE_TILE_URL is missing`; `src/features/map/components/MapCanvas.test.tsx > MapCanvas > throws a clear non-secret error naming VITE_TILE_URL and creates no map or tile request when the tile URL is missing` | Pass |
| 3 | Given assets in all three statuses, When rendered, Then each marker has the matching status color class, a distinct glyph/shape, and a localized accessible label distinguishable without color. | `src/features/map/lib/markers.test.ts > status marker definitions and icons > defines distinct status classes, colors, labels, and glyphs for all three statuses`, `... builds self-contained divIcon markers with a distinct inline glyph per status`, `... escapes marker labels embedded in marker markup`, `... styles each status with its approved color token and keeps glyphs independent of CSS backgrounds`; `src/features/map/components/MarkerLayer.test.tsx > MarkerLayer > groups nearby markers at low zoom and expands them at high zoom with distinct status classes, glyphs, and accessible labels`, `... localizes marker and cluster accessible labels in Arabic` | Pass |
| 4 | Given nearby markers at a low zoom level, When the marker layer renders, Then a cluster symbol displays the grouped count; When zoomed in to separate them, Then individual status markers appear. | `src/features/map/components/MarkerLayer.test.tsx > MarkerLayer > groups nearby markers at low zoom and expands them at high zoom with distinct status classes, glyphs, and accessible labels` (single cluster showing `3` at zoom 6, three individual `.geo-map-marker` elements at zoom 14); `src/features/map/lib/markers.test.ts > status marker definitions and icons > builds cluster icons with a readable count and localized accessible label` | Pass |
| 5 | Given an asset marker, When selected, Then `onSelect` receives that asset id and no edit or delete control is rendered by the canvas. | `src/features/map/components/MarkerLayer.test.tsx > MarkerLayer > selects an asset by pointer and keyboard without exposing edit or delete actions` | Pass |
| 6 | Given the map in Arabic RTL mode, Then the KSA initial bounds apply and the map canvas, tile layer, and legend are not mirrored; When the legend renders, Then all three statuses show translated names plus color and glyph. | `src/features/map/components/MapCanvas.test.tsx > MapCanvas > keeps the unmirrored map, tiles, bounds, and legend translated in Arabic RTL mode`; `src/features/map/components/MapCanvas.props.test.tsx > MapCanvas map configuration > keeps the KSA bounds, configured tiles, and unmirrored container in Arabic without a dir override`; `src/features/map/components/MapLegend.test.tsx > MapLegend > renders translated Arabic status names plus color class and glyphs without mirroring`, `... always renders all three statuses with color class, glyph, and localized English names`, `... labels the legend section with its title and keeps glyphs decorative` | Pass |
| 7 | Given the map data changes or the canvas unmounts, When React rerenders or cleans up, Then the previous cluster group and marker listeners are removed without duplicates or leaks visible in tests. | `src/features/map/components/MarkerLayer.test.tsx > MarkerLayer > removes the previous cluster group and every marker listener when the data changes` (first group removed from map and its markers no longer listen to `click`/`add`/`remove`, second group shows updated count and is removed with all marker/cluster DOM on unmount) | Pass |
| 8 | Given the map foundation code, When type-check, lint, build, and Vitest tests run, Then all pass. | `yarn typecheck` -> passed (`tsc -b --noEmit`); `yarn lint` -> passed (`eslint .`); `yarn format:check` -> passed (all matched files use Prettier style); `yarn test` -> 43 test files / 343 tests passed; `yarn build` -> passed (`tsc -b && vite build`, 3423 modules; only Vite's chunk-size warning above 500 kB). Because the canvas is not mounted by a route until [TASK-019](TASK-019-map-page-filters-details.md), a temporary Vite entry importing `src/features/map/styles/map.css` was built to verify the vendor CSS `@import`s resolve and bundle with the scoped map rules, then the temporary entry/config were removed. | Pass |

Commands run: `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> all matched files use Prettier style; `yarn test` -> 43 test files / 343 tests passed; `yarn build` -> passed with chunk-size warning only; temporary Vite CSS-entry build -> passed and removed. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is **frontend behavior** (map canvas, marker/cluster library, labels, and localized copy, plus shared map config), so the "Frontend behavior" row applies: during editing affected Vitest + Testing Library tests, type-check, and lint were run; before Done the affected tests, the full frontend unit suite (shared config/locale code changed), type-check, lint/format, and build ran and passed. Cross-browser E2E, accessibility, and performance suites remain for the checkpoints in [TASK-023](TASK-023-test-harness-and-measurement.md).

### Deviations
- **Cluster animation and chunked loading disabled.** `L.markerClusterGroup` is configured with `animate: false` and `chunkedLoading: false` in `cluster.ts` so zoom-driven cluster expansion and cleanup are synchronous and leave no pending animation/chunk timers (cluster icons otherwise linger in the DOM while fading out). Clustering behavior is unchanged and Leaflet's own map zoom animation still runs; large-dataset performance is measured in [TASK-023](TASK-023-test-harness-and-measurement.md).
- **Direct Vite env read for map config.** `shared/config/map.ts` reads `VITE_TILE_URL` and `VITE_TILE_ATTRIBUTION` directly instead of reusing `env.tileUrl` from `shared/config/env.ts`, because [TASK-003](TASK-003-frontend-platform-foundation.md) Q5 keeps an OSM fallback default there while this task requires a startup error and no hard-coded tile host when `VITE_TILE_URL` is missing. `env.ts`/`env.test.ts` and their approved variable set were left untouched; attribution is optional and defaults to `''`.
- **Unmirrored opt-out without a `dir` attribute.** The map container opts out of RTL mirroring through the `geo-map-canvas--unmirrored` class and scoped CSS rules (`direction` inherit, neutralized transforms on panes/tiles/markers/controls) instead of setting `dir="ltr"`, per [DS-031](../design-system/README.md#ds-031) and How step 3. The legend overlay stays a physical bottom-left sibling with inherited direction.

### Follow-ups
- [TASK-019](TASK-019-map-page-filters-details.md) owns wiring `MapCanvas` into the read-only `/map` page (routing, shared filters, data fetching, selection details, and a fallback if `MapCanvas` throws `MapConfigError`); the legacy v1 `MapView.tsx` remains untouched until that task.
- When integrating `MapCanvas` in [TASK-019](TASK-019-map-page-filters-details.md), pass a stable/memoized `assets` array: `useMarkerClusterGroup` rebuilds the cluster group whenever the `assets` reference changes.
- 10,000-asset map performance measurement remains with [TASK-023](TASK-023-test-harness-and-measurement.md); the production build still emits Vite's main-chunk size warning (>500 kB), to be revisited by the owning map/performance work.
