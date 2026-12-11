# TASK-023: Asset search, filters, pagination, sorting, and the map feed are served

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-021](TASK-021-assets-backend-core.md)
- **Blocked by:** None
- **Sources:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [DB-011](../DATABASE.md#db-011), [ARCH-018](../ARCHITECTURE.md#arch-018)
- **Touches:** `backend/src/modules/assets/assets.controller.ts`, `backend/src/modules/assets/assets.service.ts`, `backend/src/modules/assets/data-access/`, `backend/test/`
- **Thread:** None
- **Issue:** [#27](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/27)

## What
The asset API supports the shared search, category/status filters, page/pageSize, sorting, and a lightweight map feed over the same filters.

**Out of scope:** the filter bar and list UI ([TASK-026](TASK-026-shared-asset-filter-bar.md), [TASK-027](TASK-027-assets-list-page.md)), map markers ([TASK-031](TASK-031-map-markers-status-and-clustering.md)), and the dashboard aggregates ([TASK-034](TASK-034-dashboard-counts-backend.md)).

## Why
[PRD-022](../prds/PRD-022-asset-search-and-filtering.md) requires search by number/name/category and filter by category/status; [PRD-026](../prds/PRD-026-map-search-and-filtering.md) applies the same filters to map markers. [TDR-012](../tdrs/TDR-012-rest-api-openapi.md) requires pagination on list endpoints, and [DB-011](../DATABASE.md#db-011) supplies the trigram and btree indexes.

## How
1. Extend `GET /api/v1/assets` with `search`, `categoryId`, `status`, `page`, `pageSize`, `sort`, and `order`; default `page=1`, `pageSize=20`, `sort=createdAt`, `order=desc`, and cap `pageSize` at 100.
2. Search with a case-insensitive partial match on `asset_number`, `name`, and the joined category name; combine filters with AND; validate the status enum and UUID; return `{ items, total, page, pageSize }` with category name and `photoUrl`.
3. Allow only `assetNumber`, `name`, and `createdAt` for sorting, mapping them to safe column names; return 400 for any other value.
4. Add `GET /api/v1/assets/map` with the same `search`, `categoryId`, and `status` filters but no pagination; return `{ id, assetNumber, name, status, lat, lng }` for all matching assets. Declare this route before `/:id`.
5. Add tests for the first/last/over-range page, each filter, combined filters, search by number/name/category, allowed and rejected sort values, and the map feed counts.

## Acceptance criteria
- **Given** 45 matching assets, **When** page 1 with the default page size is requested, **Then** 20 items and `total=45` are returned; page 3 returns 5 items.
- **Given** a search term matching an asset number, name, or category, **When** it is applied, **Then** only matching assets are returned.
- **Given** category and status filters, **When** both are set, **Then** only assets matching both are returned.
- **Given** `sort=name&order=asc`, **When** the list is requested, **Then** items are ordered by name ascending; an unsupported sort field returns 400.
- **Given** map filters, **When** `/assets/map` is requested, **Then** all matching assets are returned with only id, number, name, status, and coordinates.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
