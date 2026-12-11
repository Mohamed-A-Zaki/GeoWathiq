# PRD-028: Nearby-asset duplicate warning

- **Status:** Superseded by [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)
- **Date:** 2026-12-11
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Related:** [PRD-021](PRD-021-asset-location-requirement.md), [PRD-027](PRD-027-map-location-capture.md), [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)

## Context
The business requires detecting nearby assets to avoid registering the same asset more than once. The distance that counts as "nearby" and whether the system blocks or only warns must be defined so registration behaves predictably.

## Options offered and your choice
**Q1. At what distance should the map warn that a new asset may duplicate an existing one?**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Within 10 metres | Yes |  |
| B | Within 25 metres |  |  |
| C | Within 50 metres |  | Yes |
| D | Not decided yet |  |  |

**Q2. When a nearby asset is detected, should the system block registration or only warn?**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Warn but allow saving | Yes | Yes |
| B | Block saving |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: Q1 option C (50 metres); Q2 option A (warn but allow saving).

## Decision
When a System Admin sets a new asset's location, the system checks for existing assets whose stored location is 50 metres or less from the chosen pin position. If any are found, the system shows them as a warning (for example their asset numbers and names) that the new asset may be a duplicate.

The warning does not block registration: the System Admin may confirm and save the new asset anyway.

## Consequences
- The threshold is 50 metres (inclusive) measured from the new pin position to each existing asset's location.
- Existing assets outside 50 metres do not trigger a warning.
- The check informs the admin but respects their decision to register the asset.

## Acceptance criteria
- **Given** an existing asset within 50 metres of a new asset's chosen location, **When** the admin sets that location, **Then** the system shows a nearby-asset warning naming the existing asset(s).
- **Given** the nearest existing asset is more than 50 metres from the chosen location, **When** the admin sets it, **Then** no warning is shown.
- **Given** a nearby-asset warning is shown, **When** the admin confirms and saves, **Then** the new asset is created successfully.
