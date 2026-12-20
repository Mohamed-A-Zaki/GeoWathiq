# PRD-021: Asset location requirement

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it adds the Saudi Arabia boundary and optional GPS)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-033](PRD-033-map-location-capture.md), [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)

## Context
The business requires a geographic location for each asset so it can be shown on the map and found in the field. The business owner confirmed that the location is required, must be inside Saudi Arabia, and is set on the map.

## Options offered and your choice
**Question:** Must an asset have a geographic location when it is registered?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Required at creation | ✅ | ✅ |
| B | Optional at creation, can be added later on the map | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-15, with the location inside Saudi Arabia (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
Every asset must have a geographic location when it is registered. An asset cannot be saved without a location. The location must be inside the geographic boundary of the Kingdom of Saudi Arabia.

The location is captured by placing a pin on the map (see [PRD-033](PRD-033-map-location-capture.md)). A device-GPS shortcut is optional. The System Admin does not have to be physically at the asset location when registering it. The location can be corrected later by editing the asset.

## Consequences
- A missing location blocks the save.
- A location outside Saudi Arabia blocks the save.
- A pin inside Saudi Arabia is accepted even if the administrator is elsewhere.
- Editing an asset can change its location; the nearby-asset check runs again when the location changes (see [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)).
- The exact coordinate system and map provider are Engineering Planning decisions.

## Acceptance criteria
- **Given** a System Admin registering an asset, **When** no location is set, **Then** the system rejects the save and identifies the location as required.
- **Given** a location outside the Saudi Arabia boundary, **When** the System Admin tries to save, **Then** the system rejects it with a clear message.
- **Given** a location inside Saudi Arabia, **When** the System Admin saves, **Then** the asset is created with that location.
- **Given** a saved asset, **When** the System Admin edits its location to another point inside Saudi Arabia, **Then** the new location is saved.
- **Given** a System Admin working away from the asset site, **When** they place a pin at the asset's location, **Then** the save is allowed.
