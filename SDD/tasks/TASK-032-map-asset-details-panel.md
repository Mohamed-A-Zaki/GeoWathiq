# TASK-032: Selecting a map marker shows the read-only asset details

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-025](TASK-025-assets-api-hooks.md), [TASK-031](TASK-031-map-markers-status-and-clustering.md)
- **Blocked by:** None
- **Sources:** [PRD-025](../prds/PRD-025-map-asset-details.md), [DS-016](../design-system/README.md#ds-016), [ARCH-023](../ARCHITECTURE.md#arch-023)
- **Touches:** `frontend/src/features/map/components/AssetDetailsPanel.tsx`, `frontend/src/features/map/pages/MapPage.tsx`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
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

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/features/map/components/AssetDetailsPanel.tsx` | Created | Read-only details Sheet: current asset via `useAsset`, category name, status badge, photo, registration date, optional notes, loading/not-found/generic error states, localized close (How steps 1, 2, 4) |
| `frontend/src/features/map/components/AssetDetailsPanel.test.tsx` | Created | Unit tests for fields, photo alt, omitted notes, no edit/delete, loading, not-found, category fallback, Arabic (How steps 1-4) |
| `frontend/src/features/map/pages/MapPage.tsx` | Modified | Opens the panel from the selected marker, keeps the selection across re-renders, and clears it when the panel closes (How step 3) |
| `frontend/src/features/map/pages/MapPage.test.tsx` | Modified | Integration tests for opening, re-render persistence, close/selection clearing, not-found, and both roles (How steps 2-3) |
| `frontend/src/shared/i18n/locales/en/map.json` | Modified | `map.details` keys (How step 5) |
| `frontend/src/shared/i18n/locales/ar/map.json` | Modified | Arabic `map.details` keys (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a map marker, When the user selects it, Then the panel opens with the asset number, name, category, status, photo, and registration date | `MapPage.test.tsx > opens the read-only details panel when a marker is selected` asserts every field, the status badge, and the photo; `AssetDetailsPanel.test.tsx > shows the read-only asset fields, photo, status, date, and notes` | Pass |
| 2 | Given an asset with a photo, When the panel renders, Then the photo is shown with alt text and the panel does not offer editing | `AssetDetailsPanel.test.tsx > shows the read-only asset fields...` asserts the image alt text and `src`; `AssetDetailsPanel.test.tsx > offers no edit or delete controls for either role` | Pass |
| 3 | Given a Viewer or System Admin, When they select a marker, Then both see the same read-only details | `MapPage.test.tsx > shows the same read-only details to a signed-in viewer/system_admin` (both cases) | Pass |
| 4 | Given the panel is open, When it is closed, Then the selection clears and the map remains interactive | `MapPage.test.tsx > clears the selection when the details panel closes and keeps the map interactive` (marker loses selected state, map stays, a marker can be selected again); `keeps the details panel open across re-renders` | Pass |
| 5 | Given a deleted or missing asset id, When the panel loads, Then it shows a not-found message and can be closed | `MapPage.test.tsx > shows a not-found message for a deleted asset and closes`; `AssetDetailsPanel.test.tsx > shows a not-found message for a deleted or missing asset and closes` | Pass |

Commands run:
- `frontend`: `yarn prettier --write` on the changed files -> wrote/left formatted.
- `frontend`: `yarn typecheck` -> pass.
- `frontend`: `yarn lint` -> pass.
- `frontend`: `yarn format:check` -> pass.
- `frontend`: `yarn test` -> 14 files, 81 tests passed (27 in the map feature).
- `frontend`: `$env:VITE_API_URL='http://localhost:3000/api/v1'; yarn build` -> pass (existing >500 kB main-chunk warning remains).

### Deviations
- **Notes included:** [PRD-025](../prds/PRD-025-map-asset-details.md) requires notes (omitted when empty) while the task's field list omitted them; the user chose "Include optional notes". The panel renders a notes row only when `notes` is non-empty, and a test covers the empty case.
- **Category name resolution:** `/assets/:id` returns `categoryId` only (`AssetResponse` has no `categoryName`), so the panel resolves the name from the existing `useCategories()` query (allowed for both roles) and shows a localized fallback when unavailable. No backend change was made.
- **Read-only enforcement:** the panel has no edit/delete actions for any role; the existing marker selection state from [TASK-031](TASK-031-map-markers-status-and-clustering.md) is owned by `MapPage` and cleared on close.

### Follow-ups
- The asset details endpoint could include `categoryName` (as the list feed does) to remove the extra categories query from the panel; this is not needed for behavior and is outside this task's scope.
