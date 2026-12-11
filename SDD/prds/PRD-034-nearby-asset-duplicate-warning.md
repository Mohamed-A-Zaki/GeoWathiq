# PRD-034: Nearby-asset duplicate warning

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-021](PRD-021-asset-location-requirement.md), [PRD-033](PRD-033-map-location-capture.md), [PRD-028](PRD-028-nearby-asset-duplicate-warning.md) (superseded)

## Context
[PRD-028](PRD-028-nearby-asset-duplicate-warning.md) chose a 50-metre warning that does not block saving. During task planning the user confirmed that this warning belongs to the asset-registration flow in [FEAT-002](../features/FEAT-002-asset-registry.md), not to the read-only map feature. This PRD supersedes [PRD-028](PRD-028-nearby-asset-duplicate-warning.md) without changing the threshold or the warn-only behaviour.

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
- [PRD-028](PRD-028-nearby-asset-duplicate-warning.md) is superseded by this PRD; the 50 m warn-only rule carries forward unchanged.
- The asset form in [FEAT-002](../features/FEAT-002-asset-registry.md) owns the warning; the map feature still renders assets, details, and filters.
- The threshold is 50 metres (inclusive) measured from the new pin position to each existing asset's location.
- Existing assets outside 50 metres do not trigger a warning.
- The check informs the admin but respects their decision to register the asset.

## Acceptance criteria
- **Given** an existing asset within 50 metres of a new asset's chosen location, **When** the admin sets that location, **Then** the system shows a nearby-asset warning naming the existing asset(s).
- **Given** the nearest existing asset is more than 50 metres from the chosen location, **When** the admin sets it, **Then** no warning is shown.
- **Given** a nearby-asset warning is shown, **When** the admin confirms and saves, **Then** the new asset is created successfully.
