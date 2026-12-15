# PRD-013: Asset core data fields

- **Status:** Not approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision is pending; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-014](PRD-014-asset-statuses.md), [PRD-015](PRD-015-asset-category-management.md), [PRD-016](PRD-016-category-fields-and-uniqueness.md), [PRD-017](PRD-017-asset-number-generation.md), [PRD-020](PRD-020-asset-photo.md), [PRD-021](PRD-021-asset-location-requirement.md), [PRD-023](PRD-023-asset-registration-date.md)

## Context
The business requires each field asset to be registered with a defined set of data so its identity, condition, and position can be tracked. The business owner has confirmed that the photo is optional and the location is required. The requiredness of the remaining fields is not yet confirmed.

## Options offered and your choice
**Question (BQ-010):** Which asset fields are required when an asset is registered?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | All eight fields (v1 required the photo; notes optional) | | |
| B | Number, name, category, status, and location required; photo and notes optional | ✅ | |
| C | Only number and name required | | |
| D | Not decided yet | ✅ | |

**Outcome:** Not approved: option D (not decided yet). The photo-optional and location-required parts are already approved separately; the requiredness of name, category, and status is the remaining question. Recommended: option B.

## Decision
Not decided yet. Recommended: option B — the automatic asset number, name, category, status, and location are required; photo and notes are optional. To be approved later.

Every asset record carries the following fields: automatic asset number, name, category, status, location, optional photo, optional notes, and registration date. Which of name, category, and status are required at registration is the pending part. The photo policy is in [PRD-020](PRD-020-asset-photo.md); the location requirement is in [PRD-021](PRD-021-asset-location-requirement.md); the number is in [PRD-017](PRD-017-asset-number-generation.md); the registration date is in [PRD-023](PRD-023-asset-registration-date.md).

## Consequences
- Asset forms and validation cannot be finalized until the requiredness decision is approved.
- The confirmed field list and the photo/location rules are not blocked by this question.
- The pending choice affects validation, data quality, and how quickly a field user can register an asset.

## Acceptance criteria
To be defined once the requiredness decision is approved. The following hold regardless of the choice:
- **Given** a saved asset, **When** its record is inspected, **Then** it has an automatic asset number, a name, a category, a status, a location, an optional photo, optional notes, and a registration date.
- **Given** a saved asset, **When** its photo is absent, **Then** the asset remains valid under the approved photo policy.
- **Given** a saved asset, **When** its location is absent, **Then** the save is rejected under the approved location requirement.
