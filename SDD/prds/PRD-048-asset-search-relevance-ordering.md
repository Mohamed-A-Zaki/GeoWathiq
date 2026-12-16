# PRD-048: Asset search relevance ordering

- **Status:** Approved
- **Date:** 2026-12-16
- **Baseline:** v2 (new addition; complements [PRD-022](PRD-022-asset-search-and-filtering.md) and [PRD-036](PRD-036-registry-list-pagination-and-sorting.md))
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-026](PRD-026-map-search-and-filtering.md)
- **Sources:** Owner answers BQ-039 and BQ-040 recorded in [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)

## Context
The approved search rules in [PRD-022](PRD-022-asset-search-and-filtering.md) define which assets match a search term, and [PRD-036](PRD-036-registry-list-pagination-and-sorting.md) defines the newest-first default order and column sorting. They do not say how matching assets should be ranked by how well they match the term. The owner asked to add search relevance so closer matches appear before weaker matches while searching. The answers were recorded on 2026-12-16 (BQ-039, BQ-040).

## Options offered and your choice

**Question (BQ-039, 2026-12-16):** How should search results be ordered by relevance?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Match-quality tiers: exact full match of the asset name or asset number first, then values starting with the search term (prefix), then values containing the term anywhere (partial); ties use the newest-registration-first order | ✅ | ✅ |
| B | Field priority only: name matches before asset-number matches, then newest first; no exact/prefix/contains distinction | | |
| C | Keep the newest-first default and offer relevance as an explicit sort option | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16 (see [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)).

**Question (BQ-040, 2026-12-16):** When does relevance ordering apply?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Default while a search term is present and the user has not chosen a column sort; choosing a column sort overrides relevance; clearing the search returns to newest first | ✅ | ✅ |
| B | Only as an explicit "Best match" sort option; the default remains newest first | | |
| C | Always when a search term is present, overriding a chosen column sort | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16 (see [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)).

## Decision

**Match quality tiers.** When the asset list has a search term and the user has not chosen a column sort, matching assets are ordered by match quality, using the case-insensitive and Arabic-normalized matching of [PRD-022](PRD-022-asset-search-and-filtering.md):

1. **Exact match:** the search term matches the asset's complete name or complete asset number.
2. **Prefix match:** the asset name or asset number starts with the search term.
3. **Partial match:** the asset name or asset number contains the search term anywhere else.

An asset is ranked by its best matching tier across the name and the asset number; a name match and an asset-number match in the same tier are equal.

**Tie-breaking.** Assets in the same tier are ordered by registration date descending (newest first), matching the default order in [PRD-036](PRD-036-registry-list-pagination-and-sorting.md). Assets with the same tier and registration date keep a consistent order across pages so paging never repeats or skips a matching asset.

**Column sorting overrides relevance.** When the user chooses a sortable column (asset number, name, or registration date, ascending or descending per [PRD-036](PRD-036-registry-list-pagination-and-sorting.md)), results are ordered by that column regardless of any search term. Clearing the search returns the list to the newest-first default order.

**Matching and filters unchanged.** [PRD-022](PRD-022-asset-search-and-filtering.md) still defines which assets match and which filters apply; relevance only orders the matching set. Filters and search combine as in [PRD-022](PRD-022-asset-search-and-filtering.md), and relevance applies within the filtered result set. Soft-deleted assets remain excluded.

**Out of scope:** map marker order or any visual order on the map (the map keeps the same matching set and status-based presentation in [PRD-026](PRD-026-map-search-and-filtering.md)); filter-only lists with no search term; account and category lists; changing the searched fields, matching normalization, page size, or sortable columns.

## Consequences
- Search results prioritize closer matches instead of always showing the newest asset first.
- Choosing a column sort remains available and overrides relevance; clearing the search restores the newest-first order.
- Pagination follows the relevance order and is stable across pages.
- The asset list and the map keep the same matching set for the same search and filters; only the list order changes.
- The API and UI need to distinguish "no column sort chosen by the user" from an explicit column sort so relevance can be the default only while searching. The technical shape and task changes are planned downstream.

## Acceptance criteria
- **Given** matching assets named "Light pole 14", "Light pole 140", and "Old light pole", **When** the user searches "Light pole 14" without choosing a column sort, **Then** "Light pole 14" appears before "Light pole 140", which appears before any partial-only match.
- **Given** an asset whose full asset number equals the search term and another asset whose number only contains it, **When** the user searches that term, **Then** the exact asset-number match appears before the partial match.
- **Given** an asset whose full name matches the search term after case folding or Arabic normalization, **When** the user searches that term, **Then** the asset is ranked in the exact tier and its stored and displayed name is unchanged.
- **Given** two matching assets in the same tier registered on 5 March and 1 March, **When** relevance ordering applies, **Then** the 5 March asset appears before the 1 March asset.
- **Given** a search term and matching assets spanning more than one page, **When** the user moves between pages, **Then** no matching asset is repeated or skipped and the relevance order is preserved.
- **Given** a search term and a chosen column sort, **When** the user selects the name column sort, **Then** results are ordered by name regardless of the search term.
- **Given** an active search and the newest-first default, **When** the user clears the search, **Then** the full non-deleted asset list returns to the newest-first order of [PRD-036](PRD-036-registry-list-pagination-and-sorting.md).
- **Given** no search term, **When** the asset list opens, **Then** the default newest-first order of [PRD-036](PRD-036-registry-list-pagination-and-sorting.md) applies.
- **Given** search text combined with a category, status, or registration-date filter, **When** the user applies them, **Then** only assets satisfying all active criteria are shown and those results are ordered by relevance.
- **Given** the same search and filters on the asset list and the map, **When** both are applied, **Then** the matching non-deleted assets are the same set, and the map's marker order is not affected by relevance.
