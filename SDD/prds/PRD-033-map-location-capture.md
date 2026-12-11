# PRD-033: Map location capture via pin

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-021](PRD-021-asset-location-requirement.md), [PRD-034](PRD-034-nearby-asset-duplicate-warning.md), [PRD-027](PRD-027-map-location-capture.md) (superseded)

## Context
[PRD-021](PRD-021-asset-location-requirement.md) makes a location mandatory at registration, and [PRD-027](PRD-027-map-location-capture.md) chose a map pin as the capture method. During task planning the user confirmed that location capture and the nearby warning belong to the asset-registration flow in [FEAT-002](../features/FEAT-002-asset-registry.md), not to the read-only map feature. This PRD supersedes [PRD-027](PRD-027-map-location-capture.md) without changing the capture rule.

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
- [PRD-027](PRD-027-map-location-capture.md) is superseded by this PRD; the pin-capture rule carries forward unchanged.
- The asset form in [FEAT-002](../features/FEAT-002-asset-registry.md) owns the pin-capture interaction; the map feature still renders assets and details.
- The captured pin position is what the duplicate-proximity check uses (see [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)).
- Location editing reuses the same pin-on-map interaction.

## Acceptance criteria
- **Given** a System Admin registering an asset, **When** they place a pin on the map, **Then** that position is set as the asset's location.
- **Given** a pin already placed, **When** the admin drags it to a new position before saving, **Then** the saved location is the final pin position.
- **Given** a System Admin registering an asset, **When** no pin has been placed, **Then** the location is treated as missing and the save is rejected.
