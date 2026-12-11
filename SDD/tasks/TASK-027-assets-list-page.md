# TASK-027: Users can browse, search, filter, sort, and delete assets from the list

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-025](TASK-025-assets-api-hooks.md), [TASK-026](TASK-026-shared-asset-filter-bar.md)
- **Blocked by:** None
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-018](../prds/PRD-018-asset-deletion.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [DS-016](../design-system/README.md#ds-016), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-030](../ARCHITECTURE.md#arch-030)
- **Touches:** `frontend/src/features/assets/pages/`, `frontend/src/features/assets/components/`, `frontend/src/app/router.tsx`, `frontend/src/shared/i18n/locales/`
- **Thread:** None
- **Issue:** [#31](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/31)

## What
The assets list shows a paginated, sortable, searchable table with admin-only edit and delete actions and a confirmation before deletion.

**Out of scope:** the create/edit form ([TASK-029](TASK-029-asset-form.md)), the map ([TASK-030](TASK-030-map-page-foundation.md)–[TASK-033](TASK-033-map-search-and-filter.md)), and the dashboard ([TASK-035](TASK-035-dashboard-frontend.md)).

## Why
[PRD-022](../prds/PRD-022-asset-search-and-filtering.md) requires search and filtering, [PRD-018](../prds/PRD-018-asset-deletion.md) requires a confirmation before the permanent delete, and [PRD-023](../prds/PRD-023-asset-registration-date.md) makes the registration date visible. The design system's table guidance (sort indicators, empty/loading states, trailing actions) and [ARCH-023](../ARCHITECTURE.md#arch-023) place the components in the feature.

## How
1. Build `features/assets/pages/AssetListPage.tsx` with a TanStack Table of asset number (mono), name, category, status badge, registration date, and a trailing actions menu; use the compact table tokens.
2. Read `page`, `search`, `categoryId`, `status`, `sort`, and `order` from the URL search params, pass them to `useAssets`, and write changes back to the URL; request 20 rows per page by default.
3. Render the shared asset filter bar above the table; show the total count and shadcn pagination; keep sortable headers with `aria-sort` and the sorted/filtered indicator.
4. Show loading skeletons, an empty state with a create action for admins, and an error state with retry.
5. For System Admins, show Create, Edit (route to the form), and Delete; the delete uses an AlertDialog naming the asset and refreshes the list on success. For Viewers, hide all mutating actions.
6. Add the `/assets` route and the `assets` translation namespace.

## Acceptance criteria
- **Given** 45 matching assets, **When** the list opens, **Then** 20 rows are visible and pagination reaches page 3 with the remaining 5.
- **Given** a search term, category, or status, **When** a filter changes, **Then** the URL and the request update and the total reflects the filtered set.
- **Given** a sortable header, **When** it is activated, **Then** the list is ordered by that field and `aria-sort` reflects the direction.
- **Given** an admin, **When** Delete is confirmed, **Then** the asset is removed and the list refreshes; cancelling keeps it.
- **Given** a Viewer, **When** the list renders, **Then** no create, edit, or delete actions are shown.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
