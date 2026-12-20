# Owner answer - Viewer asset details page, asset photos, and map locate - 2026-12-20

- **Status:** Recorded
- **Date:** 2026-12-20
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report in Egyptian Arabic with a screenshot of the viewer `/map?asset=...` view, followed by written choice answers in structured choice prompts in the OpenCode session
- **Related:** [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-045](../design-system/README.md#ds-045), [components.md](../design-system/components.md), [Tasks](../tasks/README.md), [TASK-054](../tasks/TASK-054-demo-photo-storage-flat-keys.md), [TASK-055](../tasks/TASK-055-asset-details-view-page.md), [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md), [Engineering planning and execution approval](APPROVALS-2026-12-20-viewer-details-and-tasks.md)
- **Baseline:** v2

> A recommendation is not a decision. The answers below are the owner's written choices for the reported problems; they are recorded as [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) and [DS-045](../design-system/README.md#ds-045) and planned as the tasks linked above. Application code changes happen one task at a time after each task is `Ready` and claimed.

## Reported problems

1. **Viewer asset details opens the Map page:** the Eye action in the viewer `/assets` list navigates to `/map?asset=<id>`, so the user sees the shared Map page with its filters and search instead of a standalone view-only asset details page. The owner wants a standalone read-only details page like the admin edit page (`/assets/:id/edit`) without any edit ability, filters, or search; the Map page stays reachable from the sidebar "الخريطة" link.
2. **Selected asset is not located on the map:** opening `/map?asset=<id>` shows the Saudi-wide clustered map where the selected asset is hidden inside a cluster, so its location is not highlighted. (Screenshot: `AST-003858`, clusters showing 900/1800/2800.)
3. **Asset photo does not appear:** the screenshot showed "لا توجد صورة" for `AST-003858`, which genuinely has no photo (`photo_path = null`), but the investigation found that the 500 demo-seeded photos with `photo_path` set return HTTP 404 from `/api/v1/photos/...`. The demo seed writes `uploads/assets/<asset-id>/<uuid>.<ext>` and stores that nested `photo_path`, while `PhotosController` (`GET /photos/:key`) and the local-disk storage adapter accept only a flat `<64-hex>.jpg|jpeg|png` key in the uploads root; `photoUrl` is built as `/api/v1/photos/<photo_path>`, so every seeded photo URL contains slashes and is rejected.

## Triage

| # | Finding | Route |
|---|---|---|
| 1 | Viewer details page is the Map page with filters/search; owner wants a standalone read-only page at `/assets/:id` for both roles, with no edit ability, no filters/search, containing all fields, a read-only location map, the photo, and a "view on map" link | Spec change / new requirement: new [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) and [DS-045](../design-system/README.md#ds-045), then Build task [TASK-055](../tasks/TASK-055-asset-details-view-page.md). [PRD-025](../prds/PRD-025-map-asset-details.md) remains for marker-selection details on the map. |
| 2 | Opening `/map?asset=<id>` does not pan/zoom to the selected asset, reveal its cluster, or highlight its marker | Defect: [PRD-025](../prds/PRD-025-map-asset-details.md) requires the selected asset's details on selection; with [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) the details page links to the map with that asset selected, so the map must locate and highlight it. Planned as Fix task [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md). |
| 3 | Seeded demo photos return 404 because their `photo_path` layout does not match the flat photo-key contract of [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md) | Defect: [PRD-020](../prds/PRD-020-asset-photo.md) and [PRD-025](../prds/PRD-025-map-asset-details.md) require the photo to show with the asset and its details. Planned as Fix task [TASK-054](../tasks/TASK-054-demo-photo-storage-flat-keys.md); no change to the photo endpoint or [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md). |

- `AST-003858` itself has no photo; its "No photo" state is correct and is covered by the no-photo acceptance criterion of [PRD-025](../prds/PRD-025-map-asset-details.md) and [PRD-049](../prds/PRD-049-standalone-asset-details-page.md).

## Questions

1. **Routing of the three reports:** how should the reported problems be routed?
2. **Route of the new read-only details page:** which path and role access should the standalone read-only asset details page use?
3. **Content of the standalone details page:** what should the page contain?
4. **Photo defect fix approach:** how should the 404 seeded demo photos be fixed?

## Options offered and your choice

### Q1 - Routing of the three reports

| # | Option | Your choice |
|---|---|---|
| A | Accept the triage: a Fix task for the asset photos (implementation defect), a spec change for a standalone viewer/reader asset details page (new PRD and design-system decision) followed by its implementation task, and the map locate fix for the selected asset (Recommended) | x |
| B | Fix the photos and make `/map?asset=...` zoom to and highlight the asset, and leave the viewer details on the map as is | |
| C | Fix the photos only for now and defer the viewer details page to a later step | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20.

### Q2 - Route and access of the standalone asset details page

| # | Option | Your choice |
|---|---|---|
| A | `/assets/:id` read-only for both roles; the System Admin still edits from the Edit action at `/assets/:id/edit` (Recommended) | x |
| B | `/assets/:id/view` for the Viewer only; the System Admin keeps using the edit page | |
| C | `/assets/:id` for the Viewer only; the System Admin is redirected to the edit page | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20. Recorded in [PRD-049](../prds/PRD-049-standalone-asset-details-page.md).

### Q3 - Content of the standalone asset details page

| # | Option | Your choice |
|---|---|---|
| A | All asset fields, a read-only location map with the asset pin, the photo (or a clear no-photo state), and a "view on map" link to `/map?asset=<id>` (Recommended) | x |
| B | All asset fields and the photo without a map; the location as coordinates text only | |
| C | All fields and the read-only map without a "view on map" link | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20. Recorded in [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) and [DS-045](../design-system/README.md#ds-045).

### Q4 - Photo defect fix approach

| # | Option | Your choice |
|---|---|---|
| A | Align the demo seed with the existing flat photo-key contract: write each demo photo as `<uuid>.png|jpg` at the uploads root and store that flat `photo_path`, without changing the photo endpoint or [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md) (Recommended) | x |
| B | Extend the photo endpoint and storage adapter to serve nested keys `assets/<asset-id>/<uuid>.<ext>`; requires changing the storage spec | |
| C | Repair only the existing seeded data with a one-off migration script; keep the seed unchanged | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20. Planned as [TASK-054](../tasks/TASK-054-demo-photo-storage-flat-keys.md).

## Engineering planning approval

On 2026-12-20 the technical owner also approved in writing the updated engineering plan and execution order for the three tasks (`TASK-054` then `TASK-055` then `TASK-056`, one at a time, review at the end of the round, no commit/push); recorded in [APPROVALS-2026-12-20-viewer-details-and-tasks.md](APPROVALS-2026-12-20-viewer-details-and-tasks.md).
