# Owner answer - Map selected asset not located after SPA navigation with cached feed - 2026-12-20

- **Status:** Recorded
- **Date:** 2026-12-20
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report with `/map?asset=<id>` screenshots (before and after refresh as Viewer), followed by a written choice answer in a structured choice prompt in the OpenCode session
- **Related:** [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md), [TASK-059](../tasks/TASK-059-map-locate-cached-assets.md), [Tasks](../tasks/README.md)
- **Baseline:** v2

> A recommendation is not a decision. The answers below are the technical owner's written choices for the reported map-locate problem. Application code changes happen one task at a time after the task is `Ready` and claimed.

## Reported problem

On 2026-12-20 the technical owner reported that, as a Viewer on `/assets/:id`, pressing the "View on map" button navigates to `/map?asset=<id>` and opens the selected asset's read-only details panel, but the map stays on the overview cluster (cluster `6`) and does not highlight or expand the selected asset's marker. Refreshing the same URL makes the map zoom to zoom 18, expand the cluster, and highlight the selected asset. The owner asked for the click to behave like the refresh.

## Reproduction and verification

Reproduced on the local stack (`http://localhost:5173` + backend `:3000`) as `viewer.01`:

| Flow | Tile zoom | Markers rendered | Selected markers | Cluster expanded |
|---|---:|---:|---:|---|
| Visit `/map` first (warm map feed), then SPA-navigate to `/assets`, open details, click "View on map" | 18 | 0 | 0 | no |
| Reload the same `/map?asset=<id>` URL | 18 | 6 | 1 | yes |

Cause: `frontend/src/features/map/lib/cluster.ts` tracks the one-shot reveal with `focusedAssetIdRef`. When the map feed is already cached, the marker group and the reveal effect run on the first StrictMode development mount and set the ref. StrictMode then tears the effect down and re-runs it: the cluster group is rebuilt, but the reveal effect sees the id already focused and returns early, so the rebuilt group is never spiderfied or marked selected. When the feed loads asynchronously (cold load or refresh), the reveal runs after the data arrives and works. Production builds without StrictMode double effects still hit the same stale-ref risk after unmount/remount; the unit test with StrictMode reproduces the dev report deterministically.

## Triage

| # | Finding | Route |
|---|---|---|
| 1 | Clicking "View on map" from asset details while the map feed is cached moves to zoom 18 but does not highlight/spiderfy the selected marker until a page refresh | Defect against [PRD-025](../prds/PRD-025-map-asset-details.md) and the already-approved [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md) behavior (no spec change). Planned as Fix task [TASK-059](../tasks/TASK-059-map-locate-cached-assets.md): reset the one-shot focus guard only when the marker layer actually unmounts, not when the cluster group rebuilds for a data refresh, and keep the no-jump-back behavior on refetch. |

## Questions

1. **Routing of the reported "View on map" selected-asset gap:** how should it be handled?

## Options offered and your choice

### Q1 - Route the map-locate gap

| # | Option | Recommended | Your choice |
|---|---|---|:---:|
| A | Route a Fix task under [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md): keep the [PRD-025](../prds/PRD-025-map-asset-details.md) behavior unchanged and fix the one-shot reveal state so a cached-feed SPA navigation highlights and expands the selected asset like a refresh, with a StrictMode regression test and live verification | yes | x |
| B | Leave the current behavior and track it without fixing now | | |
| C | Change map/locate requirements in a new product or design decision | | |
| D | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20. No PRD, TDR, database, or design-system decision changes.
