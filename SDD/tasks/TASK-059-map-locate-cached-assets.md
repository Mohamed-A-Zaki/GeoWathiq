# TASK-059: Keep the selected map asset highlighted and expanded when the map feed is already cached

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Fix
- **Depends on:** [TASK-056](TASK-056-map-locate-selected-asset.md)
- **Blocked by:** None
- **Sources:** [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-032](../design-system/README.md#ds-032), [components.md](../design-system/components.md), [answer](../open-questions/ANSWERS-2026-12-20-map-locate-cached-assets.md)
- **Touches:** frontend/src/features/map/lib/cluster.ts, frontend/src/features/map/components/MarkerLayer.test.tsx
- **Thread:** None
- **Issue:** [#165](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/165)

## What

Fix the selected-asset locate behavior on `/map?asset=<id>` so that pressing "View on map" from `/assets/:id` (or any SPA navigation to the map) highlights the selected marker and expands its hiding cluster immediately, exactly like a page refresh, including when the map feed was already cached and under StrictMode's development remount. Keep the existing one-shot behavior: panning, zooming, and later data refetches must not jump the map back, and the map without `?asset=` is unchanged.

**Out of scope:** Changing the map page URL parameters, filters, marker markup/CSS, clustering algorithm, details panel, asset details page link, or any PRD/TDR/DS decision.

## Why

On 2026-12-20 the technical owner reported that as a Viewer clicking "View on map" on `/assets/:id` opens `/map?asset=<id>` with the details panel but leaves the map on the overview cluster without selecting or expanding the asset's marker; refreshing the same URL locates it correctly. Reproduction showed the map moves to zoom 18 but renders 0 markers and 0 selected markers when the map feed was cached before navigating, because the one-shot `focusedAssetIdRef` guard survives the StrictMode effect cleanup/remount while the marker group is rebuilt. The technical owner confirmed routing this as a Fix task under [TASK-056](TASK-056-map-locate-selected-asset.md) ([answer](../open-questions/ANSWERS-2026-12-20-map-locate-cached-assets.md), Q1 option A).

## How

1. In `frontend/src/features/map/lib/cluster.ts`, add an unmount-only effect (`[]` dependencies) that resets `focusedAssetIdRef.current` to `null` so the one-shot reveal guard does not leak across a real unmount or StrictMode's development remount, while leaving it intact across data-driven cluster rebuilds (which keep the no-jump-back behavior on refetch).
2. In `frontend/src/features/map/components/MarkerLayer.test.tsx`, add a regression test rendering the real map harness with assets already present and a selected id inside `<StrictMode>`, asserting the selected marker is rendered, highlighted with `.geo-map-marker--selected` and `aria-current="true"`, the map zooms to at least 18 centered on the asset, and exactly one marker is selected. Keep existing one-shot/no-jump-back tests green.
3. Run the map unit tests, full frontend unit suite, type check, lint on changed files, format check, and production build. With the running local stack and `viewer.01`, reproduce the reported flow: visit `/map` (warm the feed), SPA-navigate to `/assets`, open an asset with details, click "View on map", and confirm the map shows the selected marker highlighted and its cluster expanded without a refresh (same result as reload), no horizontal overflow, 0 page errors. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the map feed is already cached and the user opens `/map?asset=<id>` by pressing "View on map" from `/assets/:id` (SPA navigation) in a StrictMode development build, **When** the map page mounts, **Then** the selected marker is rendered with `.geo-map-marker--selected` and `aria-current="true"`, any hiding cluster is expanded, and the map is at the readable zoom centered on the asset, matching a page refresh.
- **Given** assets are already present on the map when the marker layer mounts under `<StrictMode>` with a selected id, **When** effects run, **Then** the selected marker is highlighted and the map is zoomed to at least 18, with exactly one selected marker.
- **Given** a selected asset was already revealed, **When** the user pans/zooms or the feed refetches with a new array, **Then** the map does not jump back and the existing no-reveal-again behavior stays intact; selecting another asset or clearing `?asset=` still updates normally.
- **Given** the affected map tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** they pass with no new failures beyond the recorded pre-existing unrelated suite failures.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the reported "View on map" selected-asset gap be routed and fixed?

| # | Option | Recommended | Your choice |
|---|---|---|:---:|
| A | Route a Fix task under [TASK-056](TASK-056-map-locate-selected-asset.md): keep the [PRD-025](../prds/PRD-025-map-asset-details.md) behavior unchanged and fix the one-shot reveal state so a cached-feed SPA navigation highlights and expands the selected asset like a refresh, with a StrictMode regression test and live verification | yes | yes |
| B | Leave the current behavior and track it without fixing now | | |
| C | Change map/locate requirements in a new product or design decision | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-20 ([answer](../open-questions/ANSWERS-2026-12-20-map-locate-cached-assets.md), Q1).

## Spec changes

- None. This restores the already-approved [PRD-025](../prds/PRD-025-map-asset-details.md) and [TASK-056](TASK-056-map-locate-selected-asset.md) selected-asset behavior; no PRD, TDR, database, or design-system decision changes.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/map/lib/cluster.ts | Modified | Add an unmount-only effect that resets `focusedAssetIdRef` so the one-shot reveal runs again after a real unmount or StrictMode remount, while data-driven cluster rebuilds keep the no-jump-back guard |
| frontend/src/features/map/components/MarkerLayer.test.tsx | Modified | Add a StrictMode regression test with already-loaded assets asserting the selected marker is rendered, highlighted, `aria-current="true"`, and the map zooms to at least 18 centered on the asset |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Cached-feed SPA navigation from `/assets/:id` "View on map" highlights and expands the selected asset like refresh | Live Playwright matrix (4/4: `ar`/`en` x desktop 1366x900 / mobile 390x844, `viewer.01`, asset AST-002856): warm `/map`, SPA-navigate to `/assets/:id`, click "View on map": tile zoom 18, 1 selected marker with `aria-current="true"`, cluster expanded, 6 markers rendered, details panel shows AST-002856, no overflow, 0 page errors; identical values after reload. Before the fix the same flow produced tile zoom 18 with 0 rendered markers, 0 selected markers, cluster not expanded | Pass |
| 2 | Already-loaded assets under `<StrictMode>` with a selected id are revealed and highlighted | `MarkerLayer.test.tsx > reveals and highlights the selected asset after the StrictMode remount when assets are already loaded` (zoom >= 18, center on asset, 1 selected marker); map test files 4 files / 39 tests passed | Pass |
| 3 | No jump-back on pan/zoom/refetch and normal selection changes preserved | Existing `MarkerLayer.test.tsx` one-shot/data-refresh/clear/re-select tests passed; `map-page.test.tsx` selection/clear tests passed | Pass |
| 4 | Affected tests, full suite, type check, lint, format, build | `vitest run` on MarkerLayer, MapCanvas, map-page, AssetDetailsPanel: 39/39 passed; full `test --run` (alone): 80 files passed / 677 tests passed with the same 3 pre-existing unrelated failures (`env.test.ts`, `ResetPasswordDialog.test.tsx`, `AccountsPage.test.tsx` reset-password case); `typecheck` passed; `eslint` on both changed files passed; Prettier check passed; `build` passed | Pass |

Commands run: `yarn --cwd frontend vitest run src/features/map/components/MarkerLayer.test.tsx src/features/map/components/MapCanvas.test.tsx src/features/map/pages/map-page.test.tsx src/features/map/components/AssetDetailsPanel.test.tsx` : 39 passed; `yarn --cwd frontend test --run` : 677 passed, 3 pre-existing failures; `yarn --cwd frontend typecheck` : passed; `yarn --cwd frontend eslint src/features/map/lib/cluster.ts src/features/map/components/MarkerLayer.test.tsx` : passed; `yarn --cwd frontend prettier --check ...` : passed; `yarn --cwd frontend build` : passed; live verification `node verify-059.cjs` : 4/4 `ok: true` with 0 page errors.

### Deviations
- None.

### Follow-ups
- None.
