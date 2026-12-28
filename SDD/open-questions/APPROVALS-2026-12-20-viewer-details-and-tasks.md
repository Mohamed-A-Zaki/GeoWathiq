# Owner approval - Engineering planning update and execution order for the viewer details, photo, and map locate tasks - 2026-12-20

- **Status:** Approved
- **Date:** 2026-12-20
- **Approved by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written structured choice answer in the OpenCode session after the planning summary was presented in Egyptian Arabic
- **Stage:** Engineering Planning & Technical Specifications (update for the 2026-12-20 additions)
- **Related:** [Owner answers](ANSWERS-2026-12-20-viewer-details-and-photos.md), [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-045](../design-system/README.md#ds-045), [TASK-054](../tasks/TASK-054-demo-photo-storage-flat-keys.md), [TASK-055](../tasks/TASK-055-asset-details-view-page.md), [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md), [Engineering plan](../engineering-plan/README.md), [Tasks](../tasks/README.md)
- **Baseline:** v2

> A recommendation is not a decision. The approval below is the technical owner's written answer.

## Question asked

> الخطة الهندسية للمهام الجديدة ([TASK-054](../tasks/TASK-054-demo-photo-storage-flat-keys.md) ثم [TASK-055](../tasks/TASK-055-asset-details-view-page.md) ثم [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md)) جاهزة والـ tracker متزامن. موافق كتابةً على بدء التنفيذ؟

## Options offered and your choice

| # | Option | Your choice |
|---|---|---|
| A | موافق — ابدأ التنفيذ: written approval of the updated engineering plan for [TASK-054](../tasks/TASK-054-demo-photo-storage-flat-keys.md) then [TASK-055](../tasks/TASK-055-asset-details-view-page.md) then [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md), executed in that order one task at a time, with the review at the end of the round and no commit or push (Recommended) | x |
| B | موافق على الخطة، استنى التنفيذ: record the engineering approval now and defer task execution | |
| C | راجع الخطة الأول: send comments on the plan or task split before approval | |
| D | لسه مش محدد: record no approval and do not start execution | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20.

## What was approved

- The engineering-plan updates for the 2026-12-20 additions: [TECH-SPEC-FEAT-002.md](../engineering-plan/TECH-SPEC-FEAT-002.md) (standalone read-only `/assets/:id` details page in the assets feature), [TECH-SPEC-FEAT-003.md](../engineering-plan/TECH-SPEC-FEAT-003.md) (selected-asset locate/reveal/highlight on `/map?asset=<id>` and the flat photo-key contract for demo seeds), and `TEST-CONDITIONS.md` (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)) (asset details page, demo photo keys, and map locate test conditions).
- The three `Ready` tasks and their coupled specs: [TASK-054](../tasks/TASK-054-demo-photo-storage-flat-keys.md) (Fix, project-wide: demo seed writes flat `<64-hex>.<png|jpg>` photo keys at the uploads root under [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md)), [TASK-055](../tasks/TASK-055-asset-details-view-page.md) (Build under [FEAT-002](../features/FEAT-002-asset-registry.md): standalone read-only `/assets/:id` page for both roles per [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) and [DS-045](../design-system/README.md#ds-045), Viewer Eye action navigates there), and [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md) (Fix under [FEAT-003](../features/FEAT-003-geo-map.md): `/map?asset=<id>` selects the asset, expands its cluster, zooms to and highlights its marker once).
- The execution order: `TASK-054` then `TASK-055` then `TASK-056`, each claimed, implemented, verified, recorded, and checked before the next, with the review at the end of the round and no commit, push, or deploy unless asked.
