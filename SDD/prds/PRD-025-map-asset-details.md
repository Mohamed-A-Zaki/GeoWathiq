# PRD-025: Asset details on map selection

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Related:** [PRD-020](PRD-020-asset-photo.md), [PRD-024](PRD-024-map-assets-by-status.md)

## Context
Selecting an asset on the map must give the user enough information to identify it without leaving the map. The business requires the asset details to be visible on selection.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
When a user selects an asset's marker on the map, the system shows that asset's details: asset number, name, category, status, photo (if present), notes (if any), and registration date. The details view is read-only for both roles. Modification happens only through the asset management screens available to the System Admin.

The details view must handle an asset without a photo (see [PRD-020](PRD-020-asset-photo.md)) and an asset without notes.

## Consequences
- A selected marker reveals the asset's identity and condition without navigation.
- The Viewer sees the same read-only details as the System Admin.
- The details view does not expose edit or delete actions to the Viewer.
- The photo is optional, so the view must have a clear no-photo state.

## Acceptance criteria
- **Given** a marker for an asset with a photo and notes, **When** the user selects it, **Then** the details show the number, name, category, status, photo, notes, and registration date.
- **Given** a marker for an asset without a photo, **When** the user selects it, **Then** the details show the other fields and a clear no-photo state.
- **Given** a marker for an asset without notes, **When** the user selects it, **Then** the details show the other fields without an empty notes error.
- **Given** a Viewer, **When** they view the details, **Then** no edit or delete action is available.
- **Given** a System Admin, **When** they want to modify the asset, **Then** they use the asset management screen, not the map details.
