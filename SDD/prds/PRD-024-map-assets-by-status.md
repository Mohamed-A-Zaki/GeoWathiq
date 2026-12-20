# PRD-024: Assets displayed on the map by status

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-025](PRD-025-map-asset-details.md)

## Context
The business requires an interactive map that shows the assets and makes their status visible at a glance. The map is a read-only view for both roles.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
The interactive map displays every non-deleted asset at its stored geographic location. Each asset is represented by a marker that is visually distinguished by the asset's status (Good, Needs maintenance, Out of service), so the three statuses can be told apart. Both roles can view the map; a Viewer cannot modify assets from it.

Soft-deleted assets are not displayed. The exact colors and icons used for each status are defined in the design system.

## Consequences
- The map population matches the asset list population: non-deleted assets only.
- The three statuses are distinguishable without opening each asset.
- The map is read-only for both roles.
- A change to an asset's location or status is reflected on the next map load or refresh.

## Acceptance criteria
- **Given** non-deleted assets with locations, **When** the map opens, **Then** each asset appears at its stored location.
- **Given** assets in the three statuses, **When** the map renders, **Then** their markers are visually distinguishable by status.
- **Given** a soft-deleted asset, **When** the map renders, **Then** the asset's marker does not appear.
- **Given** a Viewer, **When** they select a marker, **Then** they can view details but cannot edit or delete the asset.
- **Given** an asset at a location near the edge of the Saudi boundary, **When** the map renders, **Then** the marker appears at the stored location.
