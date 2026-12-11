# PRD-020: Asset photo

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-025](PRD-025-map-asset-details.md)

## Context
The business lists a photo of the asset among its required data. Whether the photo is mandatory and whether an asset can hold more than one must be defined so registration and display behave predictably.

## Options offered and your choice
**Question:** Is the asset photo required, and how many photos per asset?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Optional, single photo | Yes |  |
| B | Required, single photo |  | Yes |
| C | Optional, multiple photos |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option B chosen.

## Decision
Every asset has exactly one photo, and the photo is required: an asset cannot be saved without a photo. Replacing the photo replaces the single stored image; the asset never holds more than one photo.

Accepted file types, size limits, and storage are technical decisions recorded later (TDR/design system).

## Consequences
- An asset cannot be created or saved while it has no photo.
- The photo is shown with the asset details, including when an asset is selected on the map (see [PRD-025](PRD-025-map-asset-details.md)).

## Acceptance criteria
- **Given** a System Admin registering an asset, **When** they have not attached a photo, **Then** the system rejects the save and identifies the photo as required.
- **Given** an asset with a photo, **When** the System Admin replaces it, **Then** the asset still holds exactly one photo, the new one.
- **Given** a saved asset, **When** its details are viewed, **Then** its single photo is displayed.
