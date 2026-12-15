# PRD-026: Map search and filtering

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Related:** [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-024](PRD-024-map-assets-by-status.md)

## Context
The map can show many assets. Users need the same search and filter capability on the map that they have in the asset list, so they can narrow the markers to the assets they need.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
On the map, users can search assets and filter the displayed markers by category and status, using the same fields as the asset list in [PRD-022](PRD-022-asset-search-and-filtering.md). The field list is pending in [PRD-022](PRD-022-asset-search-and-filtering.md); the map does not define a separate search field set. After a search or filter, the map shows only the matching non-deleted assets. Clearing the search or filter restores the full non-deleted set.

## Consequences
- The map and the asset list use one search/filter definition, so they cannot drift.
- The exact searchable fields depend on the pending decision in [PRD-022](PRD-022-asset-search-and-filtering.md).
- The map does not show soft-deleted assets, even if they match a search.
- The map's empty state appears when no asset matches the current search or filter.

## Acceptance criteria
- **Given** the map with multiple assets, **When** the user applies a category filter, **Then** only markers for that category remain.
- **Given** the map with multiple assets, **When** the user applies a status filter, **Then** only markers for that status remain.
- **Given** a search term, **When** the user applies it, **Then** only matching non-deleted assets remain on the map.
- **Given** a search or filter with no matches, **When** it is applied, **Then** the map shows its empty state and no asset markers.
- **Given** an active search or filter, **When** the user clears it, **Then** all non-deleted assets are shown again.
