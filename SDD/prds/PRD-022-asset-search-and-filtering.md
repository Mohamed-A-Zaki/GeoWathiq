# PRD-022: Asset search and filtering

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-015](PRD-015-asset-category-management.md), [PRD-026](PRD-026-map-search-and-filtering.md)

## Context
Users must be able to find a specific asset among up to about 10,000 assets. The business requires viewing, searching, and filtering assets, and defines search/filter as a shared capability across the list and the map.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
Both roles can search the asset list and filter results:
- **Search** matches the asset number, the asset name, or the category name.
- **Filter** narrows results by category and by status.

Search and filter can be combined. Results are read-only for a Viewer; only the System Admin can modify assets. The same search and filter fields are available on the map (see [PRD-026](PRD-026-map-search-and-filtering.md)).

## Consequences
- Search covers the identifier, the name, and the category.
- Filtering by status uses the fixed statuses in [PRD-014](PRD-014-asset-statuses.md); filtering by category uses the categories in [PRD-015](PRD-015-asset-category-management.md).
- The exact matching rules (for example partial-text behavior) are refining details; the product rule is that these fields are searchable and filterable.

## Acceptance criteria
- **Given** assets exist, **When** a user searches by a full asset number, name, or category name, **Then** the matching assets are listed.
- **Given** assets exist, **When** a user filters by a category, by a status, or by both together, **Then** only assets matching every selected filter are listed.
- **Given** a search or filter that matches no asset, **When** it is applied, **Then** the system shows an empty result state rather than an error.
- **Given** a Viewer, **When** they view search/filter results, **Then** results are shown read-only without modify controls.
