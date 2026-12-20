# PRD-023: Asset registration date

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-024 answer recorded)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](PRD-042-date-display-and-timezone.md)

## Context
Every asset record needs a registration date so users can tell when it entered the registry. On 2026-12-16 the owner confirmed that the date is recorded automatically and cannot be edited (BQ-024), and set the display format and timezone (BQ-031, carried by [PRD-042](PRD-042-date-display-and-timezone.md)).

## Options offered and your choice
**Question (BQ-024):** Is the registration date set automatically or entered by the admin?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Automatic, not editable (v1) | ✅ | ✅ |
| B | Automatic but editable by the admin | | |
| C | Entered by the admin | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16 (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

## Decision
When an asset is created, the system records its registration date automatically. The registration date is not editable by any user and does not change when the asset is edited, its status changes, or it is soft-deleted.

The registration date is displayed in the Gregorian calendar as DD/MM/YYYY and is handled in the Riyadh timezone (see [PRD-042](PRD-042-date-display-and-timezone.md)). The asset list opens newest first by registration date (see [PRD-036](PRD-036-registry-list-pagination-and-sorting.md)). The date is used for the inclusive registration-date range filter (see [PRD-022](PRD-022-asset-search-and-filtering.md)).

## Consequences
- The asset form does not offer an editable registration-date field.
- A direct edit attempt on the registration date is rejected or ignored; the stored date remains the creation date.
- The date is available for sorting and filtering in the list and the map without being editable.
- Assets created on the same day share the same displayed date; the exact recording precision is an Engineering Planning decision.

## Acceptance criteria
- **Given** a System Admin creating an asset, **When** the asset is saved, **Then** a registration date is recorded automatically.
- **Given** a saved asset, **When** the System Admin edits its name, category, status, or location, **Then** its registration date does not change.
- **Given** a saved asset, **When** the asset is soft-deleted, **Then** its stored registration date is not changed.
- **Given** an asset form, **When** it is displayed, **Then** the registration date is not an editable field.
- **Given** an asset created on 16 December 2026, **When** its details are viewed, **Then** the date is shown as 16/12/2026.
- **Given** a list of assets, **When** it opens, **Then** assets are ordered by registration date newest first.
- **Given** the registration-date filter, **When** a start date or end date is entered, **Then** the date is interpreted in the Riyadh timezone.
