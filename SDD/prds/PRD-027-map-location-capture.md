# PRD-027: Map location capture via pin

- **Status:** Superseded by [PRD-033](PRD-033-map-location-capture.md)
- **Date:** 2026-12-11
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Related:** [PRD-021](PRD-021-asset-location-requirement.md), [PRD-028](PRD-028-nearby-asset-duplicate-warning.md), [PRD-033](PRD-033-map-location-capture.md)

## Context
An asset's location is required at registration. The way the System Admin sets that location determines how precise and easy registration is, and it must be consistent with the interactive map.

## Options offered and your choice
**Question:** How does the System Admin set an asset's location on the map?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Pin on the map | Yes | Yes |
| B | Device GPS current location |  |  |
| C | Both GPS and pin |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
The System Admin sets an asset's location by placing (and adjusting) a pin on the interactive map during registration. The coordinates of the pin become the asset's stored geographic location. A device-GPS button is not part of this version.

## Consequences
- Location capture uses the map indirectly required by [PRD-021](PRD-021-asset-location-requirement.md).
- The captured pin position is what the duplicate-proximity check uses (see [PRD-028](PRD-028-nearby-asset-duplicate-warning.md)).
- Location editing reuses the same pin-on-map interaction.

## Acceptance criteria
- **Given** a System Admin registering an asset, **When** they place a pin on the map, **Then** that position is set as the asset's location.
- **Given** a pin already placed, **When** the admin drags it to a new position before saving, **Then** the saved location is the final pin position.
- **Given** a System Admin registering an asset, **When** no pin has been placed, **Then** the location is treated as missing and the save is rejected.
