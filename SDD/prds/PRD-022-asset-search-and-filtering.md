# PRD-022: Asset search and filtering

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-025 answer recorded)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-024](PRD-024-map-assets-by-status.md), [PRD-026](PRD-026-map-search-and-filtering.md), [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](PRD-042-date-display-and-timezone.md)

## Context
The business requires users to find assets quickly. The brief requires search and filtering but does not name the fields. On 2026-12-16 the owner gave a custom answer: text search matches the asset name or asset number, and filters cover category, status, and registration-date range. The same rules apply to the asset list and the map.

## Options offered and your choice
**Question (BQ-025):** Which asset fields should search cover?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Asset number, name, category, and status (v1) | ✅ | |
| B | Add registration date range and notes | | |
| C | Full-text search across all fields | | |
| D | Not decided yet | | |
| E | Other: text search by asset name or asset number; filters by category, status, and registration-date range | | ✅ |

**Outcome:** Approved: option E (custom answer) chosen on 2026-12-16 (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

## Decision
**Text search.** The search box matches the asset name or the asset number. Matching is partial (the search term may appear anywhere in the value) and case-insensitive. The search does not cover notes, category names, or other fields as text; categories and statuses are selected through filters.

**Filters.** The user can filter by:

- category;
- status;
- registration-date range.

The registration-date range includes both the start date and the end date. Either boundary may be set alone: a start date only, an end date only, or both. The dates are interpreted in the Riyadh timezone and shown in the Gregorian format defined in [PRD-042](PRD-042-date-display-and-timezone.md).

**Arabic and English.** Search works on Arabic and English asset names and numbers. For matching, the search handles Arabic spelling variants (alef and hamza forms, taa marbuta), diacritics (tashkeel), and tatweel. Matching normalization never changes the asset name stored or displayed in the record.

**Combination.** Search text and filters may be combined; an asset must match the search text and every active filter. Soft-deleted assets are excluded (see [PRD-018](PRD-018-asset-soft-deletion.md)). Clearing the search and filters restores the full non-deleted set. The same search and filter rules apply on the asset list and the map (see [PRD-026](PRD-026-map-search-and-filtering.md)).

## Consequences
- The search index must support matching the normalized Arabic and English forms without altering stored values.
- Category and status filtering use the stored category and status, not text matching.
- The list and the map return the same matching set for the same search and filters.
- The registration-date filter is inclusive at both ends and accepts one open boundary.
- A search or filter with no matches shows the empty state (see [PRD-026](PRD-026-map-search-and-filtering.md) for the map).

## Acceptance criteria
- **Given** an asset named "Light pole 14", **When** the user searches for part of its name, **Then** the asset is in the result.
- **Given** an asset number, **When** the user enters part of the number, **Then** the asset is in the result.
- **Given** an asset named "Light Pole", **When** the user searches for "light pole" in different letter case, **Then** the asset is in the result.
- **Given** an asset whose name contains an Arabic alef variant, **When** the user searches with another alef form, **Then** the asset is in the result and its stored name is unchanged.
- **Given** an asset name containing a diacritic or tatweel, **When** the user searches the name without it, **Then** the asset is in the result and its stored name is unchanged.
- **Given** an asset whose category is Trees, **When** the user selects the Trees category filter, **Then** only assets in that category are shown.
- **Given** an asset whose status is Out of service, **When** the user selects that status filter, **Then** only assets with that status are shown.
- **Given** assets registered on 1, 5, and 10 March, **When** the user filters from 1 March to 5 March, **Then** the assets registered on 1 and 5 March are included.
- **Given** the same assets, **When** the user sets only the start date 5 March, **Then** assets registered on or after 5 March are included.
- **Given** the same assets, **When** the user sets only the end date 5 March, **Then** assets registered on or before 5 March are included.
- **Given** a search and filter in the asset list, **When** the same search and filter are applied on the map, **Then** the matching non-deleted assets are the same.
- **Given** a soft-deleted asset matching the search, **When** the search runs, **Then** the asset is not returned.
- **Given** an active search or filter, **When** the user clears it, **Then** all non-deleted assets are shown again.
