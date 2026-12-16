# TASK-025: Build the shared asset filter controls and Assets list page with server-driven search, filters, sorting, pagination, and soft-delete confirmation

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md)
- **Blocked by:** Q1 task-planning approval not recorded; Product Design / linked DS visual approval not recorded; dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-010](../ARCHITECTURE.md#arch-010), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-021](../ARCHITECTURE.md#arch-021), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-038](../ARCHITECTURE.md#arch-038), [ARCH-039](../ARCHITECTURE.md#arch-039), [ARCH-040](../ARCHITECTURE.md#arch-040), [ARCH-042](../ARCHITECTURE.md#arch-042), [ARCH-043](../ARCHITECTURE.md#arch-043), [DB-007](../DATABASE.md#db-007), [DB-011](../DATABASE.md#db-011), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018), [DS-001](../design-system/README.md#ds-001), [DS-007](../design-system/README.md#ds-007), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-022](../design-system/README.md#ds-022), [DS-023](../design-system/README.md#ds-023), [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [DS-028](../design-system/README.md#ds-028), [DS-030](../design-system/README.md#ds-030), [DS-032](../design-system/README.md#ds-032), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039)
- **Touches:** frontend/src/features/assets/pages/assets-page.tsx, frontend/src/features/assets/components/list, frontend/src/features/assets/api/asset-queries.ts, frontend/src/features/assets/routes-list.ts, frontend/src/features/assets/index.ts, frontend/src/shared/components/filters, frontend/src/shared/lib/asset-filter-params.ts, frontend/src/shared/i18n/locales/ar/assets.json, frontend/src/shared/i18n/locales/en/assets.json
- **Thread:** None

## What

Create reusable shared asset filter controls and URL-serializable parameters plus the authenticated Assets list page with server-side search, category/status/date filters, sortable columns, fixed 10-row pagination, clamped pages, System Admin edit/delete actions, and Viewer read-only rows.

**Out of scope:** Asset create/edit form and mutations ([TASK-016](TASK-016-asset-form-frontend.md)), map page ([TASK-019](TASK-019-map-page-filters-details.md)), backend list and map feed queries ([TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md)), and any restore or purge of soft-deleted assets (not in scope).

## Why

[PRD-022](../prds/PRD-022-asset-search-and-filtering.md) defines search and filters, [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) fixes 10-row pagination and sorting behavior, [PRD-018](../prds/PRD-018-asset-soft-deletion.md) and [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md) define soft deletion with retained records and no restore, and [PRD-026](../prds/PRD-026-map-search-and-filtering.md) requires the map to reuse identical filter semantics. [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) limits and [PRD-042](../prds/PRD-042-date-display-and-timezone.md) date rules require shared validation and Riyadh date handling without rewriting stored values.

## How

1. Create shared filter controls under `frontend/src/shared/components/filters/` and `frontend/src/shared/lib/asset-filter-params.ts` for reuse by both list and map: debounced search input, category select fed by `GET /api/v1/asset-categories/options` (complete list, both roles), status select (`good`, `needs_maintenance`, `out_of_service`), optional `from`/`to` `YYYY-MM-DD` inputs validated as a valid range, and clear-all action; serialize normalized query parameters identically for list and map.
2. Keep filters, sort, order, and page in URL query parameters so reload/share reproduces state; any search, filter, or sort change resets page to 1, while date strings are sent unchanged as Riyadh business dates and search text is never displayed rewritten or modified by normalization.
3. Export the `/assets` route manifest from `frontend/src/features/assets/routes-list.ts` for both authenticated roles, and create `index.ts` as the feature public surface; add TanStack Query hooks in `api/asset-queries.ts` keyed `['assets','list',params]` calling `GET /api/v1/assets`, exposing `items` and `meta` and rendering the server-clamped page from `meta.page`.
4. Build `AssetsPage` with a responsive table showing asset number, name, category localized in the active UI language, status badge with color+glyph+text, Riyadh `DD/MM/YYYY` registration date, photo indicator, and actions; provide sortable headers for asset number, name, and registration date (default registration date descending) and shared `PaginationControls`/`SortableHeader`/`StatusBadge` from [TASK-003](TASK-003-frontend-platform-foundation.md) with fixed page size 10, range line, numbered pages with ellipses, previous/next in reading direction, and no pagination when the list is empty.
5. Grant row actions only to System Admin: an edit link to `/assets/:id/edit`, an Add asset page-header action linking to `/assets/new`, and a delete action opening the shared confirmation dialog; for Viewers render no add, edit, or delete controls while keeping list, search, and details read-only.
6. Implement the delete confirmation dialog text stating that the asset will disappear from list, search, map, and dashboard, that the record and photo are retained, and that no restore exists in current scope; on cancel do nothing, on confirm call `DELETE /api/v1/assets/:id`, show a busy state, invalidate asset list/map/detail and dashboard query keys on 204, refresh the server-clamped page when the current page becomes out of range, and show localized errors on failure.
7. Provide loading skeleton rows, localized empty state with a clear-filters action when filters are active, error alert with retry preserving filters, and bilingual/RTL labels; add Vitest/RTL tests for filter parameter serialization shared with map, debounced search and page reset, combined filters, sort/page reset, page-beyond-last clamping, zero results, loading/error/retry, Viewer read-only rows, admin actions, delete cancel and confirm invalidation, soft-delete wording, and RTL pagination/order.

## Acceptance criteria

- **Given** an authenticated Viewer or System Admin visits `/assets`, **When** the list loads, **Then** rows show asset number, name, localized category, status badge with glyph, Riyadh-formatted registration date, and photo indicator with 10 rows per page and default newest registration date first; **Given** a Viewer, **Then** no Add, Edit, or Delete controls are rendered.
- **Given** search text matching part of an asset name (including Arabic normalization variants) or asset number, **When** the debounce settles, **Then** `GET /api/v1/assets` is called with `search` and other active filters combined, page resets to 1, and stored/displayed names remain unchanged.
- **Given** a category, status, `from`-only, `to`-only, or bounded date-range filter, **When** applied, **Then** the same query parameter names and values are produced as the shared map serializer, invalid date ranges are blocked client-side, and clearing filters restores all non-deleted assets.
- **Given** sorted headers for asset number, name, or registration date, **When** toggled, **Then** sort order changes, page resets to 1, and the table reflects returned order; **When** requesting a page beyond the last page, **Then** the last page is displayed using `meta.page`.
- **Given** zero matching assets, **When** the response arrives, **Then** a localized empty state appears with a clear-filters action when filters are active and no pagination controls are shown; **Given** loading or error, **Then** skeleton rows or a localized retryable error alert appear.
- **Given** a System Admin clicks Delete on an asset, **When** the dialog opens, **Then** it states the asset disappears from list/search/map/dashboard, is retained with its photo, and cannot be restored; **When** Cancel is chosen, **Then** no request is sent; **When** confirmed, **Then** `DELETE` runs, related query keys refresh, and a page that becomes out of range clamps to the server-returned page.
- **Given** Arabic RTL mode or a 375 px viewport, **When** the list renders, **Then** filters, table, and pagination follow RTL/reading direction and remain usable without clipped controls at 200% zoom.
- **Given** the assets list code, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Product Design visual approval not recorded: the linked design-system decisions remain `Not approved` until the client records written visual approval ([product-design/README.md](../product-design/README.md)).
- Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-025 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-025 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
