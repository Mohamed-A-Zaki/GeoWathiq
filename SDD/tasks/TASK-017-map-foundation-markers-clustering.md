# TASK-017: Create the configurable Leaflet map canvas with KSA bounds, status markers, clustering, and always-visible legend

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md)
- **Blocked by:** Q1 task-planning approval not recorded; Product Design / linked DS visual approval not recorded; dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-024](../ARCHITECTURE.md#arch-024), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-035](../ARCHITECTURE.md#arch-035), [ARCH-038](../ARCHITECTURE.md#arch-038), [DS-001](../design-system/README.md#ds-001), [DS-007](../design-system/README.md#ds-007), [DS-010](../design-system/README.md#ds-010), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-024](../design-system/README.md#ds-024), [DS-031](../design-system/README.md#ds-031), [DS-032](../design-system/README.md#ds-032), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036)
- **Touches:** frontend/package.json, frontend/src/features/map/components/MapCanvas.tsx, frontend/src/features/map/components/MarkerLayer.tsx, frontend/src/features/map/components/MapLegend.tsx, frontend/src/features/map/lib/leaflet.ts, frontend/src/features/map/lib/markers.ts, frontend/src/features/map/lib/cluster.ts, frontend/src/features/map/styles/map.css, frontend/src/shared/config/map.ts, frontend/src/shared/i18n/locales/ar/map.json, frontend/src/shared/i18n/locales/en/map.json
- **Thread:** None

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

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Product Design visual approval not recorded: the linked design-system decisions remain `Not approved` until the client records written visual approval ([product-design/README.md](../product-design/README.md)).
- Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-017 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-017 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
