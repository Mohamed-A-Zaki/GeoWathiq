# TASK-032: Selecting a map marker shows the read-only asset details

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-025](TASK-025-assets-api-hooks.md), [TASK-031](TASK-031-map-markers-status-and-clustering.md)
- **Blocked by:** None
- **Sources:** [PRD-025](../prds/PRD-025-map-asset-details.md), [DS-016](../design-system/README.md#ds-016), [ARCH-023](../ARCHITECTURE.md#arch-023)
- **Touches:** `frontend/src/features/map/components/AssetDetailsPanel.tsx`, `frontend/src/features/map/pages/MapPage.tsx`, `frontend/src/shared/i18n/locales/`
- **Thread:** map-details
- **Issue:** [#36](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/36)

## What
Selecting a marker opens a read-only panel with the asset's number, name, category, status, photo, and registration date.

**Out of scope:** editing from the map (assets are edited in the assets feature), and changing the marker layer ([TASK-031](TASK-031-map-markers-status-and-clustering.md)).

## Why
[PRD-025](../prds/PRD-025-map-asset-details.md) requires the selected asset's details for both roles, and the design system fixes the read-only detail content and the Sheet pattern. [ARCH-023](../ARCHITECTURE.md#arch-023) keeps the panel inside the map feature.

## How
1. Build `features/map/components/AssetDetailsPanel.tsx` with the shadcn Sheet (desktop side panel, mobile bottom sheet) showing the asset number in mono, name, category, status badge, photo, and registration date.
2. Fetch the selected asset with `useAsset(id)` so the panel always shows current data; show loading and not-found states and a close action.
3. Mark the selected marker in [TASK-031](TASK-031-map-markers-status-and-clustering.md)'s map state and keep the panel open across re-renders; close it clears the selection.
4. Keep the content read-only for both roles (no edit action on the map), use logical positions in RTL, and provide an accessible title and description.
5. Add the `map.details` translation keys.

## Acceptance criteria
- **Given** a map marker, **When** the user selects it, **Then** the panel opens with the asset number, name, category, status, photo, and registration date.
- **Given** an asset with a photo, **When** the panel renders, **Then** the photo is shown with alt text and the panel does not offer editing.
- **Given** a Viewer or System Admin, **When** they select a marker, **Then** both see the same read-only details.
- **Given** the panel is open, **When** it is closed, **Then** the selection clears and the map remains interactive.
- **Given** a deleted or missing asset id, **When** the panel loads, **Then** it shows a not-found message and can be closed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
