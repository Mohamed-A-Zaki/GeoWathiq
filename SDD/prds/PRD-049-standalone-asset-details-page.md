# PRD-049: Standalone asset details page

- **Status:** Approved
- **Date:** 2026-12-20
- **Baseline:** v2 (new addition; complements [PRD-025](PRD-025-map-asset-details.md) and [PRD-001](PRD-001-user-roles-and-permissions.md))
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-020](PRD-020-asset-photo.md), [PRD-021](PRD-021-asset-location-requirement.md), [PRD-023](PRD-023-asset-registration-date.md), [PRD-024](PRD-024-map-assets-by-status.md), [PRD-025](PRD-025-map-asset-details.md), [PRD-026](PRD-026-map-search-and-filtering.md), [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-037](PRD-037-role-based-landing-and-dashboard-home.md)
- **Sources:** Owner report and written choice answers recorded in [ANSWERS-2026-12-20-viewer-details-and-photos.md](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md) (Q1 option A, Q2 option A, Q3 option A)

## Context
The asset list in [PRD-036](PRD-036-registry-list-pagination-and-sorting.md) gives the Viewer a "View details" (Eye) action, but no approved decision defined its destination. The current implementation navigates the Viewer to the shared Map page at `/map?asset=<id>`, so the user sees the Map page with its search and filters instead of a standalone asset details page, and the selected asset is not located on the clustered map. The business owner asked for the viewer's asset details to be a standalone read-only page like the System Admin edit page (`/assets/:id/edit`) without any edit ability, filters, or search; the Map page stays available from the sidebar "الخريطة" link ([PRD-024](PRD-024-map-assets-by-status.md), [PRD-025](PRD-025-map-asset-details.md), [PRD-026](PRD-026-map-search-and-filtering.md)).

The 2026-12-20 written answer chose route `/assets/:id` read-only for both roles, with all fields, a read-only location map, the photo (or a clear no-photo state), and a "view on map" link.

## Options offered and your choice

**Question (2026-12-20, Q2):** Which path and role access should the standalone read-only asset details page use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `/assets/:id` read-only for both roles; the System Admin still edits from the Edit action at `/assets/:id/edit` | ✅ | ✅ |
| B | `/assets/:id/view` for the Viewer only; the System Admin keeps using the edit page | | |
| C | `/assets/:id` for the Viewer only; the System Admin is redirected to the edit page | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-20 (see [ANSWERS-2026-12-20-viewer-details-and-photos.md](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md)).

**Question (2026-12-20, Q3):** What does the standalone asset details page contain?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | All asset fields, a read-only location map with the asset pin, the photo (or a clear no-photo state), and a "view on map" link to `/map?asset=<id>` | ✅ | ✅ |
| B | All asset fields and the photo without a map; the location as coordinates text only | | |
| C | All fields and the read-only map without a "view on map" link | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-20 (see [ANSWERS-2026-12-20-viewer-details-and-photos.md](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md)).

## Decision

**Standalone read-only page at `/assets/:id`.** Both roles (System Admin and Viewer) can open a standalone read-only asset details page at `/assets/:id` for any non-deleted asset. The page is not the Map page: it has no asset search, no category/status/date filters, no pagination, and no map clusters or marker list. The Map page remains available to both roles at `/map` from the sidebar "الخريطة" link with its existing behavior ([PRD-024](PRD-024-map-assets-by-status.md), [PRD-025](PRD-025-map-asset-details.md), [PRD-026](PRD-026-map-search-and-filtering.md)).

**Viewer list action.** The Viewer's "View details" (Eye) action in the `/assets` list navigates to `/assets/<id>` instead of `/map?asset=<id>`. The System Admin's Edit action continues to navigate to the admin-only `/assets/:id/edit` page; `/assets/:id/edit` stays unavailable to the Viewer as in [PRD-001](PRD-001-user-roles-and-permissions.md) and [PRD-007](PRD-007-unauthorized-access-handling.md).

**Page content.** The page shows the asset's read-only details, reusing the asset form's fields and visual structure without any editing controls:
- Page header with a back link to the `/assets` list and the asset number and name; the asset number and registration date are read-only as in [PRD-013](PRD-013-asset-core-data-fields.md) and [PRD-023](PRD-023-asset-registration-date.md) (Gregorian DD/MM/YYYY, Riyadh timezone per [PRD-042](PRD-042-date-display-and-timezone.md)).
- Required core fields: name, category, status (with the status badge and glyph of [PRD-014](PRD-014-asset-statuses.md)), registration date, and the location as a read-only embedded map with the asset pin; the map shows the asset location without allowing the pin to be moved or edited.
- Optional fields: the single photo when present, shown from the authenticated photo endpoint ([PRD-020](PRD-020-asset-photo.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md)), with a clear "No photo" state when absent; notes when present, with a clear no-notes state when absent.
- A "View on map" action that navigates to `/map?asset=<id>`; opening that URL selects the asset and locates/highlights its marker on the map ([PRD-025](PRD-025-map-asset-details.md)).
- No editing, save, cancel, delete, photo upload/remove, or status/category change actions on the page for either role. The System Admin modifies the asset only from the admin edit page reached from the list's Edit action.

**Missing or unavailable asset.** A request for a non-existent or soft-deleted asset ([PRD-018](PRD-018-asset-soft-deletion.md)) shows a localized not-found state with a link back to `/assets`, without revealing deleted asset data. An unauthenticated request follows [PRD-006](PRD-006-username-and-authentication.md) and [PRD-007](PRD-007-unauthorized-access-handling.md).

**Out of scope:** Changing [PRD-025](PRD-025-map-asset-details.md)'s marker-selection details panel on the Map page; changing the `/assets/:id/edit` admin edit form or its route; adding asset history, audit trail, or actions not listed above; changing the API endpoint that returns a single asset (viewer read access already exists).

## Consequences
- The Viewer gets a dedicated read-only asset details page with a stable shareable URL (`/assets/:id`) and no map filters or search noise.
- The Map page and its details panel keep the behavior of [PRD-025](PRD-025-map-asset-details.md) and [PRD-026](PRD-026-map-search-and-filtering.md); its details panel is reached by selecting a marker on the map or by the "View on map" link from the details page.
- The `/assets` list Eye action and the route manifests for `/assets/:id` must be added; `/assets/:id` is allowed for both roles while `/assets/:id/edit` remains admin-only.
- The photo, location, category, status, and date presentation reuse the existing asset-form and design-system components; [DS-045](../design-system/README.md#ds-045) records the read-only details-page pattern.

## Acceptance criteria
- **Given** a Viewer on `/assets`, **When** they activate the View details (Eye) action on an asset, **Then** the app opens `/assets/<id>` showing the standalone read-only details page, not the Map page.
- **Given** a System Admin or Viewer opening `/assets/<id>` for an existing non-deleted asset, **When** the page loads, **Then** it shows the asset number, name, category, status badge, registration date (DD/MM/YYYY), the read-only location map with the asset pin, and the photo or a clear "No photo" state, and notes or a clear no-notes state.
- **Given** the standalone details page for either role, **When** it is rendered, **Then** there is no asset search field, no category/status/registration-date filter, no pagination, no map clusters, and no editing, save, cancel, delete, photo upload/remove, or status/category change control.
- **Given** the standalone details page, **When** the user activates "View on map", **Then** the app opens `/map?asset=<id>` and the map locates and highlights the asset's marker while showing its details.
- **Given** the System Admin's Edit action on `/assets`, **When** activated, **Then** it still opens `/assets/:id/edit`; **Given** a Viewer requesting `/assets/:id/edit`, **Then** the admin-only route remains not authorized.
- **Given** an asset without a photo, **When** its details page opens, **Then** the clear no-photo state appears without an error; **Given** an asset with a photo, **Then** the photo loads from the authenticated photo endpoint.
- **Given** a missing or soft-deleted asset id, **When** `/assets/<id>` is opened, **Then** a localized not-found state with a link back to `/assets` is shown without deleted asset data.
- **Given** the Arabic (RTL) and English (LTR) locales and desktop/mobile viewports, **When** the page is opened, **Then** the layout follows the page direction, the details are readable, and the page has no page errors.
