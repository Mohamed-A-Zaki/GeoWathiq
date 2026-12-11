# PRD-026: Map search and filtering

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Related:** [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-024](PRD-024-map-assets-by-status.md)

## Context
The business requires search and filtering on the map so users can narrow the markers to the assets they care about. The list already defines the searchable and filterable fields; the map should behave consistently.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
On the map, users can search assets and filter the displayed markers by category and status, using the same fields defined for the asset list in [PRD-022](PRD-022-asset-search-and-filtering.md). After a search or filter, the map shows only the matching assets.

## Consequences
- Map search and filtering stay consistent with list search and filtering (single definition in [PRD-022](PRD-022-asset-search-and-filtering.md)).
- Clearing the search/filter restores all assets to the map.
- Filtering does not modify any asset data.

## Acceptance criteria
- **Given** assets on the map, **When** a user filters by a category or status, **Then** only markers matching the filter remain visible.
- **Given** assets on the map, **When** a user searches for an asset number, name, or category, **Then** only matching markers remain visible.
- **Given** an applied search or filter, **When** the user clears it, **Then** all assets are shown again.
- **Given** a search or filter that matches no asset, **When** it is applied, **Then** the map shows no markers with an empty-state indication rather than an error.
