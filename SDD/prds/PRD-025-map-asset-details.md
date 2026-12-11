# PRD-025: Asset details on map selection

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-020](PRD-020-asset-photo.md)

## Context
Users need to identify an asset and review its condition directly from the map, without leaving it to open the full record elsewhere.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
When a user selects an asset's marker on the map, the system shows that asset's details: asset number, name, category, status, photo, notes (if any), and registration date. The details view is read-only for both roles; modification happens only through the asset management screens available to the System Admin.

## Consequences
- The map is usable for inspection by Viewers without exposing edit controls.
- The displayed data matches the asset record (see [PRD-013](PRD-013-asset-core-data-fields.md)).
- The photo shown is the asset's single required photo (see [PRD-020](PRD-020-asset-photo.md)).

## Acceptance criteria
- **Given** the map is open, **When** a user selects an asset's marker, **Then** the system shows that asset's details including its photo.
- **Given** an asset with no notes, **When** its details are shown on the map, **Then** the notes area is omitted or empty without error.
- **Given** a Viewer, **When** they view asset details on the map, **Then** no edit or delete controls are available.
