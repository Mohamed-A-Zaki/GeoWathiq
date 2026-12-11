# PRD-021: Asset location requirement

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-033](PRD-033-map-location-capture.md), [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)

## Context
Every asset is a physical object at a specific place. Whether a location is mandatory at registration affects whether an asset can exist without appearing on the map or being checked for duplicates.

## Options offered and your choice
**Question:** Must an asset have a geographic location when it is registered?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Required at creation | Yes | Yes |
| B | Optional at creation, can be added later on the map |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
Every asset must have a geographic location when it is registered; an asset cannot be saved without one. The location is captured on the map by placing a pin (see [PRD-033](PRD-033-map-location-capture.md)). The location can later be corrected by editing the asset.

## Consequences
- Every asset always appears on the map because none can exist without a location.
- Duplicate proximity checks always apply at registration (see [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)).
- An asset with no location is never a valid state.

## Acceptance criteria
- **Given** a System Admin registering an asset, **When** no location has been set, **Then** the system rejects the save and identifies the location as required.
- **Given** a System Admin editing an asset, **When** they move the pin to a new position and save, **Then** the asset's stored location is updated.
- **Given** a saved asset, **When** the map is opened, **Then** the asset appears at its stored location.
