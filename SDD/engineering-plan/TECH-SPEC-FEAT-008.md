# FEAT-008 - Lists and map

[Engineering review](EPIC-002.md) - 2026-12-27 - Blocked pending stage approval.

## Baseline impact and boundaries

Reuse list queries and Leaflet markers. Adjust feature-owned fields and URL state. Remove the permanent map header, filter bar and details column. New overlays stay inside the isolated map layer. Keep panel drafts local.

## Proposed sequence

[TASK-120](../tasks/TASK-120-asset-filter-panel.md) -> [TASK-121](../tasks/TASK-121-account-filter-panel.md) -> [TASK-122](../tasks/TASK-122-category-filter-panel.md) -> [TASK-123](../tasks/TASK-123-map-filter-overlay.md) -> [TASK-124](../tasks/TASK-124-map-selection-details.md)

### [TASK-120](../tasks/TASK-120-asset-filter-panel.md) - Expose compact filter controls on the asset list

New shared toolbar, chips and panel keep asset criteria in the URL.

[PRD-066](../prds/PRD-066-compact-list-filter-access.md), [TDR-046](../tdrs/TDR-046-reuse-existing-list-query-contracts-for-compact-filter-panels.md), [DS-058](../design-system/README.md#ds-058), [DS-059](../design-system/README.md#ds-059), [ARCH-085](../ARCHITECTURE.md#arch-085). Scope: frontend/src/shared/components/filters, frontend/src/features/assets, frontend/src/styles/theme.css.

- **Given** search and one filter, **When** applying, **Then** count is two with one removable chip and reload restores both.
- **Given** 640px or less, **When** opening Filters, **Then** a sheet replaces the desktop 360px popover with reachable Apply and Reset.
- **Given** a changed draft, **When** dismissing, **Then** results and URL stay intact and focus returns.
- **Given** active criteria, **When** clearing all, **Then** no count or chips remain.

### [TASK-121](../tasks/TASK-121-account-filter-panel.md) - Use compact filters on the account list

Reuse the shared controls while keeping management search in page memory.

[PRD-066](../prds/PRD-066-compact-list-filter-access.md), [TDR-046](../tdrs/TDR-046-reuse-existing-list-query-contracts-for-compact-filter-panels.md), [DS-058](../design-system/README.md#ds-058), [DS-059](../design-system/README.md#ds-059), [ARCH-085](../ARCHITECTURE.md#arch-085). Scope: frontend/src/features/users.

- **Given** search and a non-text criterion, **When** applying, **Then** both count but only the non-text criterion enters the URL.
- **Given** a reload, **When** restoring criteria, **Then** text is absent and the URL filter remains.
- **Given** unapplied edits, **When** pressing Escape, **Then** applied values survive and focus returns to Filters.

### [TASK-122](../tasks/TASK-122-category-filter-panel.md) - Use compact filters on the category list

Reuse the shared controls while keeping management search in page memory.

[PRD-066](../prds/PRD-066-compact-list-filter-access.md), [TDR-046](../tdrs/TDR-046-reuse-existing-list-query-contracts-for-compact-filter-panels.md), [DS-058](../design-system/README.md#ds-058), [DS-059](../design-system/README.md#ds-059), [ARCH-085](../ARCHITECTURE.md#arch-085). Scope: frontend/src/features/categories.

- **Given** search and a non-text criterion, **When** applying, **Then** both count but only the non-text criterion enters the URL.
- **Given** a reload, **When** restoring criteria, **Then** text is absent and the URL filter remains.
- **Given** unapplied edits, **When** pressing Escape, **Then** applied values survive and focus returns to Filters.

### [TASK-123](../tasks/TASK-123-map-filter-overlay.md) - Give the map the full content area with temporary filters

Adjust MapFilterPanel to preserve map space and existing URL filters.

[PRD-065](../prds/PRD-065-full-area-map-with-filter-panel-and-detail-drawers.md), [TDR-046](../tdrs/TDR-046-reuse-existing-list-query-contracts-for-compact-filter-panels.md), [DS-060](../design-system/README.md#ds-060), [ARCH-086](../ARCHITECTURE.md#arch-086). Scope: frontend/src/features/map, frontend/src/styles/theme.css.

- **Given** a desktop map, **When** opening filters, **Then** an inline-start overlay exposes search, category, status and dates without resizing the map.
- **Given** 980px width, **When** closing the filter sheet, **Then** active count and removable non-search chips remain and pan and zoom work.
- **Given** no matches, **When** applying, **Then** empty state replaces all markers without page scrolling.

### [TASK-124](../tasks/TASK-124-map-selection-details.md) - Present selected map assets in responsive overlays

Reuse read-only details in MapDetailsDrawer and MapDetailsSheet.

[PRD-065](../prds/PRD-065-full-area-map-with-filter-panel-and-detail-drawers.md), [DS-061](../design-system/README.md#ds-061), [ARCH-086](../ARCHITECTURE.md#arch-086). Scope: frontend/src/features/map/components, frontend/src/features/map/pages, frontend/src/styles/theme.css.

- **Given** a desktop marker, **When** selecting, **Then** a 360px inline-end drawer leaves the map visible.
- **Given** 980px width, **When** opening a valid ?asset=<id> link, **Then** the sheet shows that asset.
- **Given** active filters, **When** closing details, **Then** only asset selection clears and focus returns to the marker or control.
