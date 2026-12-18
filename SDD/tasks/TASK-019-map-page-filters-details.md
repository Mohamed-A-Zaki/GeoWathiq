# TASK-019: Build the read-only Map page with shared filters, full map feed, marker selection details, and responsive states

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-012](TASK-012-photo-storage-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md), [TASK-017](TASK-017-map-foundation-markers-clustering.md), [TASK-025](TASK-025-asset-list-search-ui.md)
- **Blocked by:** None (all listed dependencies are Done)
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-010](../ARCHITECTURE.md#arch-010), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-038](../ARCHITECTURE.md#arch-038), [ARCH-039](../ARCHITECTURE.md#arch-039), [ARCH-040](../ARCHITECTURE.md#arch-040), [ARCH-043](../ARCHITECTURE.md#arch-043), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-011](../DATABASE.md#db-011), [DB-017](../DATABASE.md#db-017), [DS-001](../design-system/README.md#ds-001), [DS-007](../design-system/README.md#ds-007), [DS-010](../design-system/README.md#ds-010), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-022](../design-system/README.md#ds-022), [DS-024](../design-system/README.md#ds-024), [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-030](../design-system/README.md#ds-030), [DS-031](../design-system/README.md#ds-031), [DS-032](../design-system/README.md#ds-032), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/features/map/pages/map-page.tsx, frontend/src/features/map/components/MapView.tsx, frontend/src/features/map/components/AssetDetailsPanel.tsx, frontend/src/features/map/api/map-queries.ts, frontend/src/features/map/routes.ts, frontend/src/features/map/index.ts, frontend/src/shared/i18n/locales/ar/map-page.json, frontend/src/shared/i18n/locales/en/map-page.json
- **Thread:** None
- **Issue:** [#125](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/125)

## What

Create the authenticated read-only `/map` page for both roles that applies the shared asset filters to the unpaginated map feed, highlights selected markers, and opens a responsive read-only asset details panel.

**Out of scope:** Leaflet canvas, markers, clustering, and legend primitives ([TASK-017](TASK-017-map-foundation-markers-clustering.md)), shared filter controls and query-parameter serialization ([TASK-025](TASK-025-asset-list-search-ui.md)), backend map feed ([TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md)), and asset editing or deletion from the map (out of scope).

## Why

[PRD-026](../prds/PRD-026-map-search-and-filtering.md) requires the map to use the same search and filters as the asset list with no pagination, [PRD-024](../prds/PRD-024-map-assets-by-status.md) requires all non-deleted matching assets plotted by status, and [PRD-025](../prds/PRD-025-map-asset-details.md) defines read-only details with photo, notes, status, category, and registration date. [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-041](../prds/PRD-041-supported-browsers.md), and [PRD-042](../prds/PRD-042-date-display-and-timezone.md) require bilingual, responsive, role-appropriate display and Riyadh Gregorian dates.

## How

1. Export the `/map` route manifest from `frontend/src/features/map/routes.ts` for both authenticated roles, consumed by the feature-manifest router from [TASK-007](TASK-007-signin-and-route-guards-frontend.md); render the page inside the shared authenticated shell without role redirects away from `/map`.
2. Create `api/map-queries.ts` with `useMapAssets(filters)` keyed on `['assets','map',normalizedFilters]` calling `GET /api/v1/assets/map` using the shared filter serialization from [TASK-025](TASK-025-asset-list-search-ui.md), and `useAssetDetail(id)` keyed on `['assets','detail',id]` enabled only when a marker is selected; surface response metadata separately from details so a detail failure does not remove plotted markers.
3. Build `MapPage` with the shared `AssetFilterBar` from [TASK-025](TASK-025-asset-list-search-ui.md) (debounced search, complete category options, status, optional `from`/`to` registration dates, clear-all), initialized from URL query parameters and kept in sync so filter state is shareable and reloadable; do not render pagination controls for the map feed.
4. Render `MapCanvas` and markers from [TASK-017](TASK-017-map-foundation-markers-clustering.md) with all returned assets; on marker select set the selected id, highlight that marker, and open `AssetDetailsPanel`; on close clear selection and highlight; do not expose edit, delete, or create buttons for either role.
5. Show in the panel: asset number, name, localized category name for the active language, status badge with color and glyph plus text, photo when present (fallback no-photo state if the image fails), notes when present or an explicit no-notes state, and registration date formatted `DD/MM/YYYY` in Asia/Riyadh; ensure no address or coordinates are displayed as a written address.
6. Implement responsive and accessible states: desktop side panel, mobile full-width sheet; keyboard-reachable marker list or map controls with localized labels; loading indicator over the map area while the feed is pending with the legend remaining visible; localized empty state with clear-filters action when no matches while controls/legend stay usable; inline error alert with retry preserving filters; RTL layout for controls/panel while the map canvas remains unmirrored.
7. Add Arabic/English page strings and Vitest/RTL tests for both-role access, shared filter parameter forwarding, marker selection/highlight and panel content, category language switching, date formatting, photo fallback, read-only panel with no mutation controls, close clearing selection, loading/empty/error/retry states, filter reset, and unmirrored map in RTL.
8. Apply [DS-040](../design-system/README.md#ds-040) visual parity to the Map page against the approved prototype's Interactive map screen (excluding demo-only elements): page header with `home_scope` chip, filter card, `.map-layout` (`1fr 320px`) with `.map-card` background/radius/min-height, legend overlay, marker and cluster styling, empty-filter overlay, real Leaflet attribution replacing the demo map hint, details panel cards/photo/definition rows, and viewer read-only info alert; the unused `.map-filter-floating` is not required.

## Acceptance criteria

- **Given** an authenticated Viewer or System Admin, **When** visiting `/map`, **Then** the page renders inside the shell; **Given** an unauthenticated visitor, **Then** the guard redirects to `/login`.
- **Given** search text, category, status, and date filters, **When** applied, **Then** the map requests `GET /api/v1/assets/map` with the same normalized parameters used by the asset list and renders every returned asset with no pagination controls.
- **Given** no assets match the filters, **When** the map feed resolves empty, **Then** a localized empty state with a clear-filters action appears while map controls and legend remain usable; **When** filters are cleared, **Then** all non-deleted assets are requested again.
- **Given** a plotted marker, **When** selected, **Then** it is highlighted and the details panel shows asset number, name, active-language category, status badge with glyph, photo or no-photo state, notes or no-notes state, and registration date as `DD/MM/YYYY` in Asia/Riyadh.
- **Given** the details panel for either role, **When** inspected, **Then** there are no edit, delete, or create controls; **When** the panel is closed, **Then** selection and highlight clear.
- **Given** the map feed request is pending or fails, **When** the page renders, **Then** a loading state or localized retryable error alert appears and applied filters are preserved on retry.
- **Given** a 375 px viewport or 200% zoom, **When** the map page renders, **Then** filters, map, and details remain reachable without horizontal clipping; in Arabic RTL controls follow RTL while the map canvas remains unmirrored.
- **Given** the Interactive map screen under [DS-040](../design-system/README.md#ds-040), **When** compared with the approved prototype in Arabic and English at desktop (>980px) and ≤980px/≤640px widths, **Then** layout, ordering, colors, legend, markers/clusters, details panel, and empty/read-only states match the prototype excluding demo-only elements, with real Leaflet attribution shown instead of the demo hint.
- **Given** the map page code, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

None.

## Open questions

None

## Planning decisions

**Q1:** Should TASK-019 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/map/routes.ts | Created | `/map` route manifest for both authenticated roles (How step 1) |
| frontend/src/features/map/routes.test.tsx | Created | Route manifest access and unauthenticated redirect tests |
| frontend/src/features/map/api/map-queries.ts | Created | `useMapAssets` normalized map feed and `useAssetDetail` detail query (How step 2) |
| frontend/src/features/map/api/map-queries.test.tsx | Created | DTO normalization, query keys/params, disabled and detail-failure isolation tests |
| frontend/src/features/map/pages/map-page.tsx | Created (replaced v1 `MapPage.tsx`) | URL-synced shared filters, selected marker state, layout and details panel (How steps 3–4, 8) |
| frontend/src/features/map/pages/map-page.test.tsx | Created (replaced v1 `MapPage.test.tsx`) | Page integration tests for roles, filters, selection, states, RTL and errors (How step 7) |
| frontend/src/features/map/components/MapView.tsx | Rewritten | Map card, count badge, loading/empty/error overlays, config error boundary (How steps 4, 6, 8) |
| frontend/src/features/map/components/MapView.test.tsx | Created | Map card overlays, overview count, retry and config-error tests |
| frontend/src/features/map/components/AssetDetailsPanel.tsx | Rewritten | Read-only details panel, photo/notes fallbacks, status badge and info alert (How steps 4–6) |
| frontend/src/features/map/components/AssetDetailsPanel.test.tsx | Rewritten | Panel content, fallback, error, read-only, language and close tests |
| frontend/src/features/map/components/MapCanvas.tsx | Modified | Optional `selectedAssetId` forwarded to the marker layer (approved additive primitive support) |
| frontend/src/features/map/components/MarkerLayer.tsx | Modified | Optional `selectedAssetId` forwarded to clustering hook (approved additive primitive support) |
| frontend/src/features/map/components/MarkerLayer.test.tsx | Modified | Selected marker highlight, persistence after cluster expansion and toggle tests |
| frontend/src/features/map/lib/cluster.ts | Modified | Non-rebuilding selection class/`aria-current` sync on markers (approved additive primitive support) |
| frontend/src/features/map/styles/map.css | Modified | Selected marker outline, [DS-040](../design-system/README.md#ds-040) map layout/card/details styles, legend overlay position |
| frontend/src/features/map/index.ts | Modified | Feature public export of `MapPage` |
| frontend/src/shared/i18n/config.ts | Modified | Registered the new `map-page` i18n namespace (approved out-of-Touches deviation) |
| frontend/src/shared/i18n/locales/en/map-page.json | Created | English Map page strings (How step 7) |
| frontend/src/shared/i18n/locales/ar/map-page.json | Created | Arabic Map page strings (How step 7) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Authenticated Viewer/System Admin can visit `/map` inside the shell; unauthenticated visitors redirect to `/login` | `routes.test.tsx > registers /map for both authenticated roles`, `renders the map route inside the authenticated shell`, `redirects an unauthenticated visitor`; `map-page.test.tsx > renders the read-only map page inside the shell layout` | Pass |
| 2 | Applied search/category/status/from/to filters request `GET /api/v1/assets/map` with normalized shared parameters, plot every returned asset, and show no pagination controls | `map-queries.test.tsx` (URL/params/query key/no list-only params); `map-page.test.tsx > initializes shared filters ...`, `writes filter changes to the URL ...`, `blocks the map request while the registration date range is invalid` | Pass |
| 3 | Empty map feed shows localized empty state with clear-filters action while map/legend stay usable; clearing filters re-requests all assets | `MapView.test.tsx > shows the localized empty state ...`; `map-page.test.tsx > shows the empty state ... and requests all assets again when cleared` | Pass |
| 4 | Selecting a plotted marker highlights it and details show number, name, active-language category, status badge with glyph, photo/no-photo, notes/no-notes and Riyadh `DD/MM/YYYY` date | `map-page.test.tsx > selects a marker ...`, `renders Arabic labels ...`; `AssetDetailsPanel.test.tsx` (fields, date, category language switch, photo fallback, no-photo/no-notes); `MarkerLayer.test.tsx > highlights only the selected marker ...` | Pass |
| 5 | Details panel has no create/edit/delete controls for either role; closing clears selection and highlight | `AssetDetailsPanel.test.tsx > offers no create, edit, or delete controls and closes the panel`; `map-page.test.tsx > selects a marker ... and clears selection and highlight on close` | Pass |
| 6 | Pending feed shows loading state over map with legend visible; failed feed shows localized retryable error preserving filters | `MapView.test.tsx > shows a loading indicator ...`, `shows a localized retryable error alert ...`; `map-page.test.tsx > shows a loading indicator ...`, `shows a localized retryable error alert and preserves the applied filters when retrying` | Pass |
| 7 | At 375 px / 200% zoom filters, map and details remain reachable; Arabic RTL follows page direction while map canvas remains unmirrored | Responsive CSS (`.map-layout` single column, `.map-card` min-height, filter bar column ≤640px); `map-page.test.tsx > renders Arabic labels ... RTL while keeping the map canvas unmirrored`; `MapCanvas.test.tsx` unmirrored CSS assertions | Pass |
| 8 | [DS-040](../design-system/README.md#ds-040) visual parity with the approved prototype at >980px and ≤980px/≤640px with real Leaflet attribution | Prototype source comparison during implementation (header/scope chip, filter card, `.map-layout`/`.map-card`, legend overlay, count badge, details rows/photo, read-only alert, selected marker outline, stacked responsive layout); real attribution remains from `MapCanvas`/`TileLayer` and `MapCanvas.test.tsx` | Pass (visual browser check remains under [TASK-035](TASK-035-global-visual-check.md)) |
| 9 | Type-check, lint, build, and Vitest tests pass | Commands below | Pass |

Commands run: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test -- --run src/features/map` (10 files, 56 tests passed), `npm run test` (70 files, 561 tests passed), `npm run build` (passed; existing chunk-size warning only).

### Deviations
- Registered the new `map-page` i18n namespace in `frontend/src/shared/i18n/config.ts` (outside the task `Touches`); user approved: "Register 'map-page' in config.ts".
- Added minimal additive `selectedAssetId` support to [TASK-017](TASK-017-map-foundation-markers-clustering.md) primitives (`MapCanvas`, `MarkerLayer`, `lib/cluster.ts`, `styles/map.css`, plus focused tests); user approved: "Add minimal selectedAssetId support". [DS-040](../design-system/README.md#ds-040) page-layout rules and legend overlay positioning were colocated in `styles/map.css` rather than creating another stylesheet.
- On narrow viewports the read-only details panel stacks full-width below the map as in the approved prototype (≤980px) rather than opening a separate Sheet overlay; close clears selection and all content remains reachable.

### Follow-ups
- Browser-based visual parity evidence across desktop and mobile widths is deferred to the planned global visual check ([TASK-035](TASK-035-global-visual-check.md)) and map foundation parity task ([TASK-034](TASK-034-map-foundation-visual-parity.md)), both still Blocked.
- [TASK-023](TASK-023-test-harness-and-measurement.md) dependency on TASK-019 is now satisfied; [TASK-023](TASK-023-test-harness-and-measurement.md) remains Blocked on its other listed dependencies.
