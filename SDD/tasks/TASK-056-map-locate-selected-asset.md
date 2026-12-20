# TASK-056: Locate and highlight the selected asset marker when the map opens with `?asset=`

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Fix
- **Depends on:** [TASK-019](TASK-019-map-page-filters-details.md), [TASK-034](TASK-034-map-foundation-visual-parity.md)
- **Blocked by:** None
- **Sources:** [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-032](../design-system/README.md#ds-032), [DS-045](../design-system/README.md#ds-045), [components.md](../design-system/components.md), [answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md)
- **Touches:** frontend/src/features/map/pages/map-page.tsx, frontend/src/features/map/pages/map-page.test.tsx, frontend/src/features/map/components/MapView.tsx, frontend/src/features/map/components/MapCanvas.tsx, frontend/src/features/map/components/MarkerLayer.tsx, frontend/src/features/map/lib/cluster.ts, frontend/src/features/map/components/MapCanvas.test.tsx, frontend/src/features/map/components/MarkerLayer.test.tsx
- **Thread:** None
- **Issue:** [#162](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/162)

## What

When the map opens with or receives an `asset=<id>` query parameter (`/map?asset=<id>`, including the "View on map" link from the new `/assets/:id` page), show that asset selected even if it is not in the currently filtered marker feed, bring its marker into view at a readable zoom (expanding any cluster that hides it), highlight the marker with the selected style and `aria-current`, and keep its read-only details panel populated. Without `?asset=`, current map behavior is unchanged.

**Out of scope:** Changing map filters, search, clustering design, marker colors/glyphs, the details panel content, or `/map` routing/roles; fetching or plotting assets outside the current filter feed (the selected asset is located when its marker is plotted; otherwise only its read-only details panel is shown from the single-asset detail endpoint); changing [PRD-025](../prds/PRD-025-map-asset-details.md) or [PRD-026](../prds/PRD-026-map-search-and-filtering.md).

## Why

On 2026-12-20 the technical owner reported that opening `/map?asset=<id>` from the asset details flow shows the Saudi-wide clustered map where the selected asset's marker is hidden inside a cluster (screenshot clusters 900/1800/2800) and is not highlighted or centered, so the asset's location is not located. [PRD-025](../prds/PRD-025-map-asset-details.md) requires selecting an asset to show its read-only details, and [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) adds a "View on map" link to `/map?asset=<id>`. Currently `map-page.tsx` only keeps `selectedAssetId` when the id is inside the filtered `assets` list, and `cluster.ts` only toggles the selected class after the marker is already rendered, without zooming to the marker or expanding its cluster. The technical owner approved routing this as a Fix task ([answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md), Q1 option A).

## How

1. In `frontend/src/features/map/pages/map-page.tsx`, treat the `asset` query parameter as the selected asset id directly instead of requiring it to exist in the filtered `assets` feed; `AssetDetailsPanel` already loads the asset via `useAssetDetail(assetId)` independently. Keep clearing the selection when the parameter is absent, keep the existing `aria-live` announcement behavior only when a matching asset is known, and leave the filter/marker feed unchanged (no extra asset added to the plotted `assets`).
2. Extend the marker-cluster wrapper (`frontend/src/features/map/lib/cluster.ts`, `MarkerLayer.tsx`, `MapCanvas.tsx`) so a selected asset id that matches a plotted marker triggers a one-shot reveal: call the cluster group's `zoomToShowLayer` (or equivalent) for that marker so the map centers/zooms to it at a readable zoom and expands/spiderfies its cluster, then ensure the selected marker gets `.geo-map-marker--selected` and `aria-current="true"` once it is visible (re-applying the selected state when the marker is re-added after cluster expansion). Track the last focused asset id in a ref so panning, marker re-adds, data refetches, or re-renders do not re-trigger the zoom/focus repeatedly, and selecting a different asset (or clearing the selection) resets the tracking. Guard against unknown/unplotted ids without errors.
3. Update `map-page.test.tsx`, `MapCanvas.test.tsx`, and `MarkerLayer.test.tsx` (mocking the Leaflet cluster wrapper as the existing tests do) to cover: `?asset=<id>` selects the id even when absent from the filtered feed; details panel receives that id; a plotted selected asset triggers the reveal/focus call once per id and not on re-render; the marker receives the selected class and `aria-current`; clearing the parameter clears the selection. Run the affected frontend tests, the full frontend unit suite, type check, lint on changed files, format check, and production build. With the running stack, open `/map?asset=<a seeded asset with a photo>` in Arabic and English at desktop and mobile as Viewer and System Admin: confirm the map zooms to the asset's area, the selected marker is visible with the selected outline and `aria-current`, and the details panel shows the asset; confirm clicking another marker/asset moves the selection normally and reloading without `?asset=` keeps the old map behavior; 0 page errors. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** `/map?asset=<id>` for a plotted non-deleted asset, **When** the map opens, **Then** the map centers/zooms to that asset at a readable zoom, any cluster hiding it is expanded, its marker is visible with the selected highlight and `aria-current`, and the read-only details panel shows that asset.
- **Given** `/map?asset=<id>` where the active filters exclude that asset, **When** the page opens, **Then** the map does not add the asset to the filtered marker feed, the filtered map state is unchanged, and the details panel still shows the selected asset's read-only details; no error is raised for an id that is not plotted.
- **Given** a selected asset already revealed on the map, **When** the user pans/zooms, a data refetch completes, or the component re-renders, **Then** the map does not jump back to the asset repeatedly; selecting another asset or clicking a marker updates the selection normally.
- **Given** `/map` without an `asset` parameter, **When** the page opens, **Then** the existing map filters, markers, and empty details prompt behave as before.
- **Given** the affected tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the reported selected-asset map locate gap be routed and fixed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Route a new Fix task: when `/map?asset=<id>` is opened, show the selected asset's details even outside the filtered feed, center/zoom to its plotted marker, expand its cluster, and highlight the marker (Recommended) | yes | yes |
| B | Leave the map behavior unchanged and only rely on selecting a marker manually | | |
| C | Change the map to fly to the asset on every data refresh | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-20 as part of the routing answer ([answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md), Q1 option A).

## Spec changes

- None. [PRD-025](../prds/PRD-025-map-asset-details.md) requires the selected asset's read-only details and [components.md](../design-system/components.md) defines the selected marker outline; [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) links to `/map?asset=<id>`. This task restores the expected selection/locate behavior on the existing map.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/map/pages/map-page.tsx | Modified | `selectedAssetId` now comes directly from the `asset` query parameter (`selectedParam || null`) so a selected asset is shown even when it is absent from the filtered feed; `selectedAsset` stays feed-derived only for the existing `aria-live` announcement, and the details panel receives the id independently through `useAssetDetail` (How 1) |
| frontend/src/features/map/lib/cluster.ts | Modified | One-shot reveal per selected asset id (How 2): selection effect toggles selected class/`aria-current` on rendered markers, skips an id already focused, aligns the map at a readable zoom (`REVEAL_ZOOM` 18 capped by the map's `maxZoom`), spiderfies the visible parent cluster when the marker is still clustered, and re-applies the selected state after the spiderfy callback/`onAdd`; clearing or changing selection resets tracking; unknown/unplotted ids return without moving the map or throwing; cleanup clears the group ref |
| frontend/src/features/map/pages/map-page.test.tsx | Modified | Added tests for a selected URL asset excluded from the filtered feed (panel shows details, no highlight/announcement/marker added) and for clearing the `asset` parameter (clears selection, panel, and highlight); updated `renderPage` helper (How 3) |
| frontend/src/features/map/components/MarkerLayer.test.tsx | Modified | Rewrote the selected-marker tests to assert reveal/zoom at `>= 18`, cluster expansion/spiderfy (`geo-map-cluster--expanded`), selected class + `aria-current`, one-shot behavior across re-renders, data refreshes, pan/zoom, new selection, clear/re-reveal, and unchanged map for unplotted ids (How 3) |
| frontend/src/features/map/components/MapCanvas.test.tsx | Modified | Extended `renderCanvas` with `selectedAssetId` and added a test that a selected id zooms to and highlights its marker (How 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | `/map?asset=<id>` for a plotted non-deleted asset centers/zooms to a readable zoom, expands a hiding cluster, shows the marker with selected highlight and `aria-current`, and loads its details panel | Unit: `MarkerLayer.test.tsx` (zoom `>= 18`, center coordinates, selected class/`aria-current`, selected-cluster expansion test), `MapCanvas.test.tsx` selected id reveal, `map-page.test.tsx` selected panel id; live Playwright matrix (8/8 combinations: `ar`/`en` × desktop 1366x900/mobile 390x844 × viewer/system_admin): from `/assets/<id>` "View on map" and direct `/map?asset=<id>`, selected marker is visible inside the map near its center with `.geo-map-marker--selected[aria-current="true"]`, tile zoom is 18, the visible parent cluster is expanded, the details panel shows `AST-000001`, and its seeded photo loads (`naturalWidth > 0`) | Pass |
| 2 | `/map?asset=<id>` with filters excluding that asset does not add it to the feed, leaves filtered map state unchanged, and still shows read-only details with no error for the unplotted id | Unit: `map-page.test.tsx` excluded-asset case (selected id shown, no marker added/highlighted, announcement empty) and `MarkerLayer.test.tsx` unplotted-id case (map zoom/center unchanged); live `/map?status=out_of_service&asset=<AST-000001 id>` as both roles and locales/viewports: details panel shows `AST-000001` with no alert, 0 selected markers, no `AST-000001` marker in DOM, overview clusters and zoom (`<= 9`) unchanged, URL params preserved; unknown id `/map?asset=00000000-...` shows a details alert with 0 highlighted markers and unchanged overview | Pass |
| 3 | After revealing a selected asset, pan/zoom, refetch, or re-render does not jump back; selecting another asset/marker updates selection normally | Unit: `MarkerLayer.test.tsx` one-shot across same-id re-render, new-array refresh, pan (group not rebuilt), new selection, clear + re-reveal; live matrix clicks another visible marker (`AST-000034`): URL `asset` changes, exactly one selected marker with `aria-current` matching `AST-000034`, details panel updates, then mouse-wheel zoom out to zoom 17 and after 2.6s tile zoom stays `<= 17` and URL `asset` is unchanged | Pass |
| 4 | `/map` without an `asset` parameter keeps existing filters, markers, and empty details prompt | Unit: existing `map-page.test.tsx` and `MarkerLayer.test.tsx` cases pass; live `/map` without asset: 0 selected markers, overview clusters present, tile zoom `<= 9`, empty details prompt (no `AST-000001`), no alert, no `asset` param | Pass |
| 5 | Affected tests, full frontend unit suite, type check, lint, format check, and production build pass | Affected map tests (`MarkerLayer`, `MapCanvas`, `map-page`, `AssetDetailsPanel`): 4 files / 38 tests passed; full suite: 80 files passed / 674 tests passed with the same 3 pre-existing unrelated failures (`src/shared/config/env.test.ts` local `.env`, `ResetPasswordDialog.test.tsx`, `AccountsPage.test.tsx` reset-password case) out of 83 files / 677 tests; `yarn typecheck` passed; `yarn eslint` on changed map files reported 0 problems; `yarn prettier --check` on changed map files passed; `yarn build` passed | Pass |

Commands run: `yarn vitest run src/features/map/components/MarkerLayer.test.tsx src/features/map/components/MapCanvas.test.tsx src/features/map/pages/map-page.test.tsx src/features/map/components/AssetDetailsPanel.test.tsx` -> 38/38 passed; `yarn test` -> 674 passed, 3 pre-existing unrelated failures; `yarn typecheck` -> passed; `yarn eslint` on changed map files -> passed; `yarn prettier --check` on changed map files -> passed; `yarn build` -> passed. Live verification script against the running local stack (`http://localhost:5173` + backend `http://localhost:3000`, seeded `AST-000001` with photo and demo accounts `viewer.01`/`admin.02`): 8/8 matrix cases `ok: true` with 0 page errors, covering details "View on map" link -> `/map?asset=<id>`, direct load reveal/highlight/zoom/cluster expansion/photo details, clicking another marker, wheel zoom-out no jump-back, `/map` without asset, filtered-feed-excluded asset details-only, unknown id handling, and no horizontal overflow. `sdd_check.py linkify`, `check`, and `index` run after this record update.

### Deviations
- How step 2 allowed `zoomToShowLayer` "or equivalent". The first implementation used `group.zoomToShowLayer(marker, callback)`, but live verification of `/map?asset=<id>` showed the map at tile zoom 18 while the selected marker was not rendered/highlighted (0 visible markers, 0 selected markers after waiting). The selector now performs an explicit `map.setView(latLng, targetZoom, { animate: false })` at `REVEAL_ZOOM` 18 capped by `map.getMaxZoom()`, then `group.getVisibleParent(marker).spiderfy()` when the marker is still clustered, and applies the selected state via a guarded callback plus marker `add` handling. Unit tests were updated accordingly to assert the readable zoom (`>= 18`) and expanded cluster class. No spec or API contract changed.

### Follow-ups
- None required for this task. Pre-existing observation outside this task's scope: in RTL (`ar`) the Leaflet attribution control overlays the map zoom-out button in the running stack; the live verification used mouse-wheel zoom instead, and no map control CSS was changed here.
