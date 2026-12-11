# PRD-024: Assets displayed on the map by status

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-021](PRD-021-asset-location-requirement.md)

## Context
The business requires an interactive map that shows all assets and distinguishes them by status, so users can see the geographic distribution and condition of assets at a glance.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
The interactive map displays every asset at its stored geographic location. Each asset is represented by a marker that is visually distinguished by the asset's status (Good, Needs maintenance, Out of service), so the three statuses can be told apart. Both roles can view the map; a Viewer cannot modify assets from it.

The exact colors/icons used for each status are defined in the design system.

## Consequences
- Every asset appears on the map because every asset has a required location (see [PRD-021](PRD-021-asset-location-requirement.md)).
- Status distinction on the map uses the fixed statuses in [PRD-014](PRD-014-asset-statuses.md).
- Deleted assets disappear from the map (see [PRD-018](PRD-018-asset-deletion.md)).

## Acceptance criteria
- **Given** assets in each of the three statuses, **When** the map is opened, **Then** each asset appears as a marker and the three statuses are visually distinguishable.
- **Given** an asset with a stored location, **When** the map loads, **Then** the asset's marker is placed at that location.
- **Given** a Viewer, **When** they use the map, **Then** they can view assets but have no controls to modify them.
