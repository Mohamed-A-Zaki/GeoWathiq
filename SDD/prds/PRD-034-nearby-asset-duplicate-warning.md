# PRD-034: Nearby-asset duplicate warning

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it replaces the archived v1 50-metre all-category warning)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-021](PRD-021-asset-location-requirement.md), [PRD-028](PRD-028-nearby-asset-duplicate-warning.md) (superseded), [PRD-033](PRD-033-map-location-capture.md)

## Context
The business wants to avoid registering the same asset twice. The owner narrowed the check to a short distance and the same category, so legitimate nearby assets of different categories are not flagged.

## Options offered and your choice
**Q1 (BQ-015):** At what distance should the system warn about a nearby existing asset?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | 10 metres | | ✅ |
| B | 25 metres | | |
| C | 50 metres (v1) | ✅ | |
| D | Other | | |
| E | Not decided yet | | |

**Q2 (BQ-016):** When a nearby asset is found, should the system warn or block?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Warn but allow saving | ✅ | ✅ |
| B | Block saving until the admin confirms | | |
| C | Warn only when the category is the same | | |
| D | Not decided yet | | |

**Outcome:** Approved: Q1 option A (10 metres or less); Q2 option A (warn but allow saving), with the same-category and edit rules below (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
When the System Admin sets or changes an asset's location, the system checks for nearby existing assets that meet all of these conditions:

- the distance is **10 metres or less** from the chosen pin position;
- the existing asset has the **same category** as the asset being saved;
- the existing asset is not soft-deleted;
- the existing asset is not the asset currently being edited.

The check runs when a new asset is registered and when an existing asset's location or category is edited. If matching assets are found, the system shows a warning naming them (for example their asset numbers and names). The warning does not block saving; the System Admin may confirm and save.

## Consequences
- Legitimate nearby assets of different categories do not trigger the warning.
- A row of same-category assets within 10 metres will trigger warnings, but the administrator can still save.
- Soft-deleted assets are ignored, so they cannot create false warnings.
- The asset being edited cannot warn about itself.
- A location edit or category edit can produce a warning even if the asset was valid before.
- The distance is measured from the chosen pin to each existing asset's stored location, inclusive of 10 metres.

## Acceptance criteria
- **Given** an existing same-category asset exactly 10 metres from the chosen location, **When** the admin sets the location, **Then** the warning appears.
- **Given** the nearest same-category asset is more than 10 metres away, **When** the admin sets the location, **Then** no warning appears.
- **Given** an existing asset of a different category within 10 metres, **When** the admin sets the location, **Then** no warning appears.
- **Given** a soft-deleted asset within 10 metres of the same category, **When** the admin sets the location, **Then** no warning appears.
- **Given** an asset being edited whose own location is within 10 metres, **When** the admin saves, **Then** the asset does not warn about itself.
- **Given** a warning is shown, **When** the admin confirms and saves, **Then** the asset is saved successfully.
- **Given** an existing asset, **When** the admin changes its location or category and a same-category asset is within 10 metres, **Then** the warning appears before saving.
