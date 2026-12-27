# PRD-065: Full-area map with filter panel and detail drawers

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md)
- **Related:** [PRD-005](PRD-005-responsive-web-access.md), [PRD-024](PRD-024-map-assets-by-status.md), [PRD-025](PRD-025-map-asset-details.md), [PRD-026](PRD-026-map-search-and-filtering.md)
- **Sources:** [Business owner answer Q6](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
The map page currently places a page header and a full filter bar above the map and reserves a permanent 320px details column to its side; on narrow screens the details stack below the map. The map is the primary content and needs the available space, with filters and details shown only when needed.

## Options offered and your choice
**Question (Q6):** How should the map page be laid out?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The map takes all available content space; filters open from a button in a slide-in panel, and asset details appear in a side drawer on desktop and a bottom sheet on mobile | ✅ | ✅ |
| B | Same idea but keep the page title above the map | | |
| C | Filters in a collapsible panel inside the map and details in a drawer | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-27.

## Decision
The map page is content-first. At desktop widths, the map fills the available content area beside the sidebar and below the topbar without page scrolling, and no persistent page header, full filter bar, or 320px details column consumes map space. At compact and mobile widths, the map fills the available content area and remains usable for panning, zooming, and selecting markers.

Filters are opened from a map control in a temporary panel. The panel contains the same search, category, status, and registration-date range filters defined in [PRD-022](PRD-022-asset-search-and-filtering.md) and [PRD-026](PRD-026-map-search-and-filtering.md); it does not define new filter rules. Active filter values remain in the URL and are announced with an active-filter count or chips. Closing the panel keeps active filters; clearing filters restores all non-deleted assets.

Selecting a marker opens the read-only asset details from [PRD-025](PRD-025-map-asset-details.md) in a side drawer on desktop and a bottom sheet on compact and mobile widths. The map remains visible beside the desktop drawer. Opening details for a selected asset through the existing `?asset=<id>` URL parameter opens the same drawer or sheet. Closing details removes the selection without clearing filters and returns focus to the triggering marker or control. Soft-deleted assets, role permissions, marker status styling, loading, empty, and error states are unchanged.

## Consequences
- The page-pattern and main-scroll rules in [DS-030](../design-system/README.md#ds-030) and [DS-040](../design-system/README.md#ds-040) need new design-system decisions to support the full-area map exception.
- Filters and details are temporary overlays rather than permanent layout columns, so the map keeps its size when panels are closed.
- The map keeps one filter definition with the asset list through [PRD-022](PRD-022-asset-search-and-filtering.md) and [PRD-026](PRD-026-map-search-and-filtering.md).
- URL sharing and reload reproduce the selected asset and active filters.

## Acceptance criteria
- **Given** a desktop viewport above 980px, **When** the map page opens, **Then** the map fills the available content area without a persistent page header, filter bar, or details column and without page scrolling.
- **Given** the map filters closed, **When** the user opens the filter control, **Then** the search, category, status, and registration-date controls are available in a temporary panel, and closing the panel keeps active filters.
- **Given** active filters, **When** the filter panel is closed, **Then** an active-filter indicator remains visible and the map shows only matching non-deleted assets.
- **Given** a desktop viewport, **When** the user selects a marker, **Then** asset details open in a side drawer while the map remains visible.
- **Given** a compact or mobile viewport, **When** the user selects a marker, **Then** asset details open in a bottom sheet.
- **Given** a map URL containing `?asset=<id>`, **When** the page loads, **Then** the matching asset's drawer or sheet is open.
- **Given** an open details drawer or sheet, **When** the user closes it, **Then** the `asset` selection is removed, filters stay unchanged, and focus returns to the triggering marker or control.
- **Given** filters with no matching assets, **When** they are applied, **Then** the map shows its empty state with no markers.
- **Given** a Viewer, **When** they open filters or asset details, **Then** all controls remain read-only and no edit or delete action is offered.
