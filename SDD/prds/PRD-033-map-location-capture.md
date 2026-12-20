# PRD-033: Map location capture

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-028 confirmed coordinates only, with no written address or geocoding)
- **Baseline:** v2 (current decision; it replaces the archived v1 pin-only record)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-021](PRD-021-asset-location-requirement.md), [PRD-027](PRD-027-map-location-capture.md) (superseded), [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)

## Context
The location is required and must be inside Saudi Arabia. The administrator sets it during registration. The owner confirmed the map pin as the method and allowed a device-GPS shortcut as an optional enhancement.

## Options offered and your choice
**Question (BQ-014):** How does the admin set an asset's location?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Pin on the map (v1) | | |
| B | Device GPS, when available | | |
| C | Both pin and GPS | ✅ | |
| D | Address search | | |
| E | Not decided yet | | |
| F | Other: pin is the primary method; device GPS is an optional enhancement | | ✅ |

**Outcome:** Approved: option F (custom answer: pin primary, GPS optional) chosen on 2026-12-15 (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
The System Admin sets an asset's location by placing and adjusting a pin on the interactive map during registration or editing. The coordinates of the pin become the asset's stored geographic location.

A device-GPS shortcut may be provided as an optional enhancement. It is not required, and the user does not have to be physically at the asset location when registering. Address search is not part of the current scope.

The location must be inside Saudi Arabia (see [PRD-021](PRD-021-asset-location-requirement.md)). When the location is set or changed, the nearby-asset check runs (see [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)).

## Consequences
- The map pin is the primary and required capture method.
- A GPS shortcut, if implemented, only helps position the pin; it does not change the stored-location rule.
- The user can register an asset from the office using a map pin.
- A written address and geocoding are out of scope (BQ-028); coordinates are sufficient, and adding address search later would need a new decision.
- The exact map provider and coordinate system are Engineering Planning decisions.

## Acceptance criteria
- **Given** an asset form, **When** the System Admin places a pin inside Saudi Arabia, **Then** the coordinates are captured and can be saved with the asset.
- **Given** an asset form, **When** the System Admin moves the pin, **Then** the captured coordinates update to the new position.
- **Given** a device that supports GPS, **When** the optional shortcut is used, **Then** the pin moves to the device location and remains adjustable.
- **Given** a device that does not support GPS, **When** the form is used, **Then** the pin method still works.
- **Given** a pin outside Saudi Arabia, **When** the System Admin tries to save, **Then** the save is rejected under [PRD-021](PRD-021-asset-location-requirement.md).
- **Given** a System Admin who is not at the asset site, **When** they place the pin at the asset's location, **Then** the save is allowed.
