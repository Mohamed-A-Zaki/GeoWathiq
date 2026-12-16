# PRD-026: Map search and filtering

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (search and filter fields confirmed in [PRD-022](PRD-022-asset-search-and-filtering.md))
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Related:** [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-024](PRD-024-map-assets-by-status.md), [PRD-042](PRD-042-date-display-and-timezone.md)

## Context
The map can show many assets. Users need the same search and filter capability on the map that they have in the asset list, so they can narrow the markers to the assets they need. The owner confirmed the search and filter fields and rules on 2026-12-16 (BQ-025).

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
On the map, users use the same search and filter rules as the asset list in [PRD-022](PRD-022-asset-search-and-filtering.md):

- **Text search** matches the asset name or the asset number, partially and case-insensitively, with the Arabic and English matching normalization defined in [PRD-022](PRD-022-asset-search-and-filtering.md).
- **Filters** cover category, status, and registration-date range. The date range includes both boundary dates and accepts a start date only, an end date only, or both, interpreted in the Riyadh timezone (see [PRD-042](PRD-042-date-display-and-timezone.md)).
- Search text and filters may be combined; an asset must match all active criteria.

After a search or filter, the map shows only the matching non-deleted assets. Each remaining marker keeps the status-based presentation in [PRD-024](PRD-024-map-assets-by-status.md). Clearing the search and filters restores the full non-deleted set. Soft-deleted assets are never shown, even when they match.

## Consequences
- The map and the asset list use one search/filter definition, so they cannot drift.
- The map does not define a separate field set or separate date rules.
- The map does not show soft-deleted assets, even if they match a search.
- The map's empty state appears when no asset matches the current search or filter.
- Match normalization affects search only and never changes stored asset names.

## Acceptance criteria
- **Given** the map with multiple assets, **When** the user searches for part of an asset name, **Then** only matching non-deleted assets remain on the map.
- **Given** the map with multiple assets, **When** the user searches for part of an asset number, **Then** only matching non-deleted assets remain on the map.
- **Given** the map with multiple categories, **When** the user applies a category filter, **Then** only markers for that category remain.
- **Given** the map with multiple statuses, **When** the user applies a status filter, **Then** only markers for that status remain.
- **Given** the map and assets registered on 1, 5, and 10 March, **When** the user filters from 1 March to 5 March, **Then** only assets registered on 1 and 5 March remain.
- **Given** the same assets, **When** the user sets only a start date or only an end date, **Then** the one-sided date filter applies as in [PRD-022](PRD-022-asset-search-and-filtering.md).
- **Given** an Arabic name with a spelling variant, **When** the user searches with another variant, **Then** the matching asset remains on the map.
- **Given** a soft-deleted asset matching the search, **When** the search runs on the map, **Then** the asset's marker does not appear.
- **Given** a search or filter with no matches, **When** it is applied, **Then** the map shows its empty state and no asset markers.
- **Given** an active search or filter, **When** the user clears it, **Then** all non-deleted assets are shown again.
