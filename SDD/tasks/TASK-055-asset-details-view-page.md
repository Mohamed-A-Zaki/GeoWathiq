# TASK-055: Build the standalone read-only asset details page at `/assets/:id`

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-016](TASK-016-asset-form-frontend.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-054](TASK-054-demo-photo-storage-flat-keys.md)
- **Blocked by:** None
- **Sources:** [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-031](../design-system/README.md#ds-031), [DS-032](../design-system/README.md#ds-032), [DS-036](../design-system/README.md#ds-036), [DS-038](../design-system/README.md#ds-038), [DS-040](../design-system/README.md#ds-040), [DS-045](../design-system/README.md#ds-045), [components.md](../design-system/components.md), [answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md)
- **Touches:** frontend/src/features/assets/routes-view.ts, frontend/src/features/assets/routes-view.test.ts, frontend/src/features/assets/pages/asset-details-page.tsx, frontend/src/features/assets/pages/asset-details-page.test.tsx, frontend/src/features/assets/components/details/, frontend/src/features/assets/pages/assets-page.tsx, frontend/src/features/assets/components/list/assets-page.test.tsx, frontend/src/features/assets/lib/photo-url.ts, frontend/src/features/assets/lib/photo-url.test.ts, frontend/src/shared/i18n/locales/en/asset-details.json, frontend/src/shared/i18n/locales/ar/asset-details.json, frontend/src/shared/i18n/config.ts, frontend/src/app/guards/route-manifests.test.tsx
- **Thread:** None
- **Issue:** [#161](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/161)

## What

Add the standalone read-only asset details page at `/assets/:id`, available to both System Admin and Viewer, and point the Viewer's "View details" (Eye) action in `/assets` to it instead of `/map?asset=<id>`. The page shows all asset fields (asset number, name, category, status badge, registration date, optional photo with a clear no-photo state, optional notes with a clear no-notes state, and the location as a read-only map with the asset pin), a "View on map" link to `/map?asset=<id>`, a back link to `/assets`, and loading/not-found/error states, with no search, filters, pagination, clusters, or any editing controls.

**Out of scope:** Changing `/map` or its details panel behavior (planned as [TASK-056](TASK-056-map-locate-selected-asset.md)); changing the admin edit form or `/assets/:id/edit`; backend API changes (the existing `GET /api/v1/assets/:id` already serves both roles); adding asset history, delete, or any mutation action to the details page.

## Why

On 2026-12-20 the technical owner reported that the viewer's asset details view currently opens the Map page (`/map?asset=<id>`) with the map filters and search, instead of a standalone view-only asset details page like the admin edit page without editing. The owner chose in writing route `/assets/:id` read-only for both roles and content with all fields, a read-only location map, the photo or no-photo state, and a "View on map" link ([PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-045](../design-system/README.md#ds-045), [answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md)). The current [TASK-025](TASK-025-asset-list-search-ui.md) implementation wired the Eye action to the map without an approved destination; [PRD-025](../prds/PRD-025-map-asset-details.md) remains for marker selection on the map.

## How

1. Create `frontend/src/features/assets/routes-view.ts` exporting a feature route manifest entry for `/assets/:id` rendered by the new `AssetDetailsPage` with `allowedRoles: [SYSTEM_ADMIN_ROLE, VIEWER_ROLE]` (same pattern as `routes-list.ts`); keep `routes-form.ts` admin-only for `/assets/new` and `/assets/:id/edit`. Add `routes-view.test.ts` asserting the path and both roles, and confirm the feature-manifest router (eager glob over `routes-*.ts`, `BUILTIN_ADMIN_ROUTES` in `route-manifests.ts`) matches `/assets/:id` to the new page and `/assets/:id/edit` to the admin form for both roles; update `route-manifests.test.tsx` if its fixtures need the new manifest.
2. Add the `asset-details` i18n namespace: create `frontend/src/shared/i18n/locales/en/asset-details.json` and `.../ar/asset-details.json` with localized copy for the page title/back link, field labels, no-photo and no-notes states, "View on map", loading, not-found (missing or soft-deleted asset, with back-to-list action), and generic load error with retry; register the namespace in `frontend/src/shared/i18n/config.ts`.
3. Create `frontend/src/features/assets/pages/asset-details-page.tsx` using `useAsset(id)` from `api/useAsset.ts` (query key `assetsKeys.detail(id)`), following the state handling of `asset-form-page.tsx`: loading skeleton matching the page layout; 401 redirect to `/login`; 403 renders `AssetNotAuthorizedView`; 404 (`isAssetNotFoundError`) renders a localized not-found state with a button linking back to `/assets`; other errors render an error alert with a retry button (`refetch`). On success render the details view below.
4. Create `frontend/src/features/assets/components/details/AssetDetailsView.tsx` (plus supporting components such as the read-only location map and photo view in the same folder) per [DS-045](../design-system/README.md#ds-045) and the `Asset details view page` section of [components.md](../design-system/components.md): a `.page-head` with the shared back link to `/assets` and title `<assetNumber> — <name>`, reusing the asset-form layout classes (`.asset-form`, `.form-layout`, `.card`, `.section-title`, `.coord-box` read-only values) from `asset-form.css`. Show basic information (asset number, name via `BidiText`/page direction, category name from `useCategories()` with the existing unavailable fallback, registration date with `formatDate(asset.createdAt, undefined, i18n.language)` and `tabular-nums`), status via `StatusBadge` (status glyph + label), optional notes with a clear no-notes state, the optional photo through `resolveAssetPhotoUrl(asset.photoUrl, asset.updatedAt)` with alt text and an `onError` fallback to the no-photo state, and the location as a read-only Leaflet map (reuse the Leaflet setup from the map/location picker modules, e.g. `MapContainer`/`TileLayer` with the configured tile URL, a fixed non-draggable marker at the asset coordinates, no crosshair, no GPS button, no coordinate inputs, no nearby warning) plus the coordinate readout boxes.
5. Render no asset search input, no category/status/date filters, no pagination, no clusters, no `form`, no enabled inputs, and no edit, save, cancel, delete, photo upload/remove, or status/category change controls. Render one secondary "View on map" link/button (map icon) navigating to `/map?asset=${encodeURIComponent(asset.id)}`; keep the admin edit path only from the `/assets` list Edit action.
6. In `frontend/src/features/assets/pages/assets-page.tsx`, change `handleViewDetails` to navigate to `/assets/${asset.id}` (URL-encoded) instead of `/map?asset=...`, leaving the admin `handleEdit`/`handleDelete` flows unchanged. Update `assets-page.test.tsx` and any related list tests to assert the Eye action target.
7. Add tests in `asset-details-page.test.tsx` covering: loading; successful render of all fields, photo, and no-photo/no-notes states; presence of the "View on map" link with the encoded `/map?asset=` target and the back link; absence of filters, search, pagination, clusters, and any edit/save/cancel/delete/upload controls for both roles; 404 not-found state with back link; generic error with retry; 403 not-authorized; 401 redirect. Run the affected frontend tests, the full frontend unit suite, type check, lint on changed files, format check, and production build. With the running stack, verify in Arabic (RTL) and English (LTR) at desktop and mobile: as Viewer, the Eye action on `/assets` opens `/assets/<id>` (not `/map`), all fields, a seeded asset photo (after [TASK-054](TASK-054-demo-photo-storage-flat-keys.md)), a no-photo asset state, the read-only location map pin with no editing controls, and the "View on map" link target; as System Admin, `/assets/<id>` opens read-only while Edit still opens `/assets/:id/edit`; as Viewer, `/assets/:id/edit` stays not authorized; 0 page errors. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** a Viewer on `/assets`, **When** they activate the View details (Eye) action on an asset, **Then** the app opens `/assets/<id>` showing the standalone read-only details page, not the Map page.
- **Given** a System Admin or Viewer opening `/assets/<id>` for an existing non-deleted asset, **When** the page loads, **Then** it shows the asset number, name, category, status badge, registration date (DD/MM/YYYY), the read-only location map with the asset pin, and the photo or a clear "No photo" state, and notes or a clear no-notes state.
- **Given** the standalone details page for either role, **When** it is rendered, **Then** there is no asset search field, no category/status/registration-date filter, no pagination, no map clusters, and no editing, save, cancel, delete, photo upload/remove, or status/category change control.
- **Given** the standalone details page, **When** the user activates "View on map", **Then** the app navigates to `/map?asset=<id>`.
- **Given** the System Admin's Edit action on `/assets`, **When** activated, **Then** it still opens `/assets/:id/edit`; **Given** a Viewer requesting `/assets/:id/edit`, **Then** the admin-only route remains not authorized.
- **Given** an asset without a photo, **When** its details page opens, **Then** the clear no-photo state appears without an error; **Given** an asset with a photo, **Then** the photo loads from the authenticated photo endpoint.
- **Given** a missing or soft-deleted asset id, **When** `/assets/<id>` is opened, **Then** a localized not-found state with a link back to `/assets` is shown without deleted asset data.
- **Given** the Arabic (RTL) and English (LTR) locales and desktop/mobile viewports, **When** the page is opened, **Then** the layout follows the page direction, the details are readable, and the page has no page errors.
- **Given** the affected tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the standalone asset details page change be routed and built?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Route a new [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) and [DS-045](../design-system/README.md#ds-045), then build the read-only `/assets/:id` page for both roles with all fields, read-only location map, photo/no-photo state, "View on map" link, and no filters/search/edit controls, pointing the Viewer Eye action there (Recommended) | yes | yes |
| B | Keep the viewer details on the Map page and only fix the photo and map-locate defects | | |
| C | Add the standalone page for the Viewer only and keep the System Admin on the edit page path | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-20 ([answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md), Q1, Q2, and Q3).

## Spec changes

- Added [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) and [DS-045](../design-system/README.md#ds-045) on 2026-12-20 from the owner's written answers ([answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md)); updated [design-system/README.md](../design-system/README.md), [components.md](../design-system/components.md), [product-design/README.md](../product-design/README.md), [prds/README.md](../prds/README.md), and [FEAT-002](../features/FEAT-002-asset-registry.md). No existing decided record was edited in place.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/assets/routes-view.ts | Added | Feature route manifest registering `/assets/:id` (`AssetDetailsPage`) for `[SYSTEM_ADMIN_ROLE, VIEWER_ROLE]`; admin-only `/assets/new` and `/assets/:id/edit` stay in `routes-form.ts` (How 1) |
| frontend/src/features/assets/routes-view.test.ts | Added | Asserts the manifest path, both allowed roles, and element (How 1) |
| frontend/src/shared/i18n/locales/en/asset-details.json | Added | English copy for the details page, labels, no-photo/no-notes states, loading, not-found, load error, and "View on map" (How 2) |
| frontend/src/shared/i18n/locales/ar/asset-details.json | Added | Arabic copy for the same `asset-details` namespace (How 2) |
| frontend/src/shared/i18n/config.ts | Modified | Registers the `asset-details` namespace in both locale resources and the `ns` list (How 2) |
| frontend/src/features/assets/pages/asset-details-page.tsx | Added | `/assets/:id` page using `useAsset(id)` with loading skeleton, 401 redirect to `/login`, 403 `AssetNotAuthorizedView`, 404 localized not-found with back link to `/assets`, and generic error alert with retry (How 3) |
| frontend/src/features/assets/components/details/AssetDetailsView.tsx | Added | Read-only details layout per [DS-045](../design-system/README.md#ds-045): back link, `<assetNumber> - <name>` title, registration-date subtitle, basic-information card, location card, media card with photo/notes or empty states, status card with `StatusBadge`, and the "View on map" link (How 4-5) |
| frontend/src/features/assets/components/details/AssetLocationMap.tsx | Added | Read-only Leaflet map with the configured tiles, fixed non-draggable asset pin, accessible application label, and latitude/longitude readouts; no crosshair, GPS, coordinate inputs, or nearby warning (How 4-5) |
| frontend/src/features/assets/components/details/AssetPhotoView.tsx | Added | Read-only photo with alt text, cache-versioned `resolveAssetPhotoUrl`, and `onError` fallback to the clear no-photo state (How 4-5) |
| frontend/src/features/assets/components/details/asset-details.css | Added | Read-only value, map, photo, notes/empty-state, status, and loading-skeleton styling using existing design tokens, including reduced-motion and narrow-viewport rules (How 4) |
| frontend/src/features/assets/pages/asset-details-page.test.tsx | Added | Covers loading, full render for both roles, no-photo/no-notes states, photo error fallback, links, absence of forms/inputs/filters/search/pagination/clusters/edit controls, 404 with back link, generic error retry, 403 not-authorized, 401 redirect, and Arabic RTL copy/date (How 7) |
| frontend/src/features/assets/pages/assets-page.tsx | Modified | `handleViewDetails` navigates to encoded `/assets/${id}` instead of `/map?asset=...` (How 6) |
| frontend/src/features/assets/components/list/assets-page.test.tsx | Modified | Viewer View-details test now asserts `/assets/<id>` and the details route, not the Map page (How 6) |
| frontend/src/app/guards/route-manifests.test.tsx | Modified | Route-manifest fixture includes `routes-view.ts` and asserts `/assets/:id` resolves for both roles while `/assets/:id/edit` stays admin-only and wins precedence (How 1) |
| frontend/src/features/assets/lib/photo-url.ts | Modified | Fixed `resolveAssetPhotoUrl` so the backend's API-absolute `photoUrl` (`/api/v1/photos/<key>`) is not prefixed with the API base twice; relative photo paths still receive the configured base and full-URL bases contribute only their origin to API paths (live-verification defect fix, see Deviations) |
| frontend/src/features/assets/lib/photo-url.test.ts | Added | Covers same-origin relative base, full base URL with origin, relative photo paths, origin-only base, absolute/data/blob URLs, version query separator, and empty input (live-verification defect fix) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Viewer View details (Eye) opens `/assets/<id>` and not the Map page | `assets-page.test.tsx` Viewer test asserts `/assets/asset-1` and the details route; live Playwright matrix (Viewer, `ar`/`en`, desktop 1366x900 and mobile 390x844) searches `AST-000001`, activates the Eye action, and lands on `/assets/<id>` with no Map page heading | Pass |
| 2 | Both roles see asset number, name, category, status badge, registration date, read-only location map with asset pin, photo/no-photo, and notes/no-notes | `asset-details-page.test.tsx` full-render cases for `viewer` and `system_admin` (fields, badge glyph, 5-decimal coordinate readouts, map center/zoom, fixed marker, photo, notes) plus no-photo/no-notes and photo-error fallback tests; live matrix verifies all fields, loaded seeded photo, no-photo `AST-000028` state, and map pin for both roles in `ar`/`en` desktop/mobile | Pass |
| 3 | No search field, filters, pagination, clusters, or editing/save/cancel/delete/photo upload/remove/status/category change controls | `asset-details-page.test.tsx` asserts no `form`, inputs, searchbox, combobox, navigation/pagination, cluster elements, or edit-like links and checks the main content has no editing buttons; live matrix confirms no form, inputs, search/filter comboboxes, pagination, clusters, or edit-like controls (only read-only Leaflet marker/zoom controls remain) | Pass |
| 4 | "View on map" navigates to `/map?asset=<id>` | Unit test asserts the encoded link `/map?asset=asset%2F1`; live matrix activates "View on map" and lands on `/map?asset=<id>` | Pass |
| 5 | Admin Edit on `/assets` still opens `/assets/:id/edit`; Viewer `/assets/:id/edit` remains not authorized | `route-manifests.test.tsx` and `routes-view.test.ts` route tests; live matrix confirms Admin's Edit link opens `/assets/<id>/edit` with the edit form, Admin `/assets/<id>` renders read-only, and Viewer `/assets/<id>/edit` shows "Not authorized" with no edit form | Pass |
| 6 | Photo loads from the authenticated photo endpoint for an asset with a photo; no-photo asset shows clear state without error | `photo-url.test.ts` regression coverage for `/api/v1/photos/<key>` with relative and full API bases; `asset-details-page.test.tsx` and `AssetDetailsPanel.test.tsx` use the shared resolver; live matrix loads the seeded `AST-000001` photo (request `http://localhost:3000/api/v1/photos/<key>?...`, rendered image with non-zero natural width) and shows the localized no-photo state for `AST-000028` | Pass |
| 7 | Missing or soft-deleted asset id shows a localized not-found state with a link back to `/assets` and no deleted data | `asset-details-page.test.tsx` 404 `ASSET_NOT_FOUND` case asserts title/message, `/assets` back link, and absence of the details map/name | Pass |
| 8 | Arabic RTL and English LTR at desktop and mobile keep layout direction, readable details, and zero page errors | Live Playwright matrix across 8 combinations (`ar`/`en` x desktop/mobile x viewer/system_admin): `html[dir]` matches locale, no horizontal overflow, all fields/photo/map/link checks pass, and 0 `pageerror` events; unit test also covers Arabic copy and Gregorian date formatting | Pass |
| 9 | Affected tests, full frontend unit suite, type check, lint, format check, and production build pass | Affected tests: 6 files / 62 tests passed; full suite: 80 files / 667 tests passed with 3 pre-existing unrelated failures (`src/shared/config/env.test.ts` due to local `frontend/.env`, `ResetPasswordDialog.test.tsx` and `AccountsPage.test.tsx` reset-password cases); `yarn typecheck` passed; `yarn eslint` on all changed files reported 0 problems; `yarn prettier --check` on all changed files passed; `yarn build` passed | Pass (see Deviations for pre-existing suite failures) |

Commands run: `yarn vitest run` scoped to affected files -> 62/62 passed; `yarn test` full suite -> 667 passed, 3 pre-existing unrelated failures (unchanged from before this task); `yarn typecheck` -> passed; `yarn eslint` on all changed TS/TSX files -> passed; `yarn prettier --check` on all changed TS/TSX/CSS/JSON files -> passed; `yarn build` -> passed. Live verification script against the running local stack (`http://localhost:5173` + backend `http://localhost:3000`, accounts `viewer.01`/`admin.02`): 8/8 matrix cases `ok: true` with 0 page errors, verifying Viewer Eye -> `/assets/<id>`, seeded photo load, no-photo asset state, read-only map pin, "View on map" target, Admin read-only `/assets/<id>`, Admin Edit -> `/assets/:id/edit`, and Viewer `/assets/:id/edit` not-authorized in Arabic RTL and English LTR at desktop 1366x900 and mobile 390x844. `sdd_check.py linkify`, `check`, and `index` run after this record update.

### Deviations
- Scope was expanded during live verification to fix a pre-existing frontend defect that blocked the TASK-055 photo acceptance criterion: `resolveAssetPhotoUrl` prepended `env.apiBaseUrl` (`/api/v1` or `http://localhost:3000/api/v1`) to the backend's already API-absolute `photoUrl` (`/api/v1/photos/<key>`), producing `/api/v1/api/v1/photos/...` and a 404 in the browser. The helper in `frontend/src/features/assets/lib/photo-url.ts` now avoids double-prefixing API paths while preserving relative path support and absolute/data/blob handling, with new coverage in `frontend/src/features/assets/lib/photo-url.test.ts`; both files were added to `Touches`. No spec or API contract changed (the backend photo URL contract matches [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md)); the shared fix also corrects the map details panel photo path used by [TASK-056](TASK-056-map-locate-selected-asset.md).

### Follow-ups
- None for TASK-055. The unrelated pre-existing full-suite failures (`env.test.ts` local `.env`, `ResetPasswordDialog.test.tsx`, `AccountsPage.test.tsx` reset-password case) remain outside this task's scope.
