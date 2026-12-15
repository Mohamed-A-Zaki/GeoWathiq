# PRD-022: Asset search and filtering

- **Status:** Not approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision is pending; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-024](PRD-024-map-assets-by-status.md), [PRD-026](PRD-026-map-search-and-filtering.md)

## Context
The business requires users to find assets quickly. The brief requires search and filtering but does not define which fields are searchable. The v1 system searched the asset number, name, and category and filtered by category and status; that is the recommended default, not a current approval.

## Options offered and your choice
**Question (BQ-025):** Which asset fields should search cover?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Asset number, name, category, and status (v1) | ✅ | |
| B | Add registration date range and notes | | |
| C | Full-text search across all fields | | |
| D | Not decided yet | ✅ | |

**Outcome:** Not approved: option D (not decided yet). Recommended: option A.

## Decision
Not decided yet. Recommended: option A — search matches the asset number, name, category, and status; filters narrow by category and status. To be approved later.

The search and filter behavior is shared by the asset list and the map (see [PRD-026](PRD-026-map-search-and-filtering.md)). The final field list must be approved before the search index and interface are designed.

## Consequences
- The search fields and filter controls cannot be finalized until this decision is approved.
- The map search/filter behavior references this decision, so both surfaces stay consistent.
- The choice affects the search index and the query behavior.

## Acceptance criteria
To be defined once the decision is approved. The following holds regardless:
- **Given** an asset list or map, **When** a search or filter is applied, **Then** only matching non-deleted assets are shown.
- **Given** a search or filter, **When** it is cleared, **Then** the full non-deleted asset set is shown again.
