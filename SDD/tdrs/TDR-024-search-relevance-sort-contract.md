# TDR-024: Search relevance sort contract for the asset list API

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [TDR-012](TDR-012-rest-api-openapi.md)

## Context
[PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) requires asset list search results to be ordered by match quality while a search term is active and the user has not chosen a column sort, with column sorting overriding relevance and clearing the search returning to newest-first. [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) keeps `created_at desc` as the default order and `asset_number`/`name`/`created_at` as sortable columns. The API therefore needs a machine-readable way to distinguish "no column sort chosen by the user" from an explicit column sort, and clear behavior for `order` and for empty or whitespace-only search text. The technical owner answered the API contract questions TQ-016 and TQ-017 on 2026-12-16 (see [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)).

## Options offered and your choice

**Question (TQ-016, 2026-12-16):** How should `GET /api/v1/assets` distinguish "no column sort chosen" from an explicit column sort?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Optional `sort`: omit it when no column is chosen; the API applies relevance automatically while a search term is active and newest-first otherwise | ✅ | |
| B | Add a `relevance` value to the `sort` enum while keeping `created_at desc` as the default; the UI sends `sort=relevance` automatically while searching when no column sort is chosen | | ✅ |
| C | Add a separate boolean `relevance=true` parameter alongside the existing `sort`/`order` | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen by the technical owner on 2026-12-16 (see [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)).

**Question (TQ-017, 2026-12-16):** With `sort=relevance`, how should `order` be treated and what happens when there is no effective search text?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Ignore `order` when `sort=relevance`; if there is no effective search text (missing, empty, or whitespace-only), fall back to `created_at desc` without an error | ✅ | ✅ |
| B | Ignore `order` when `sort=relevance`, but return 400 when there is no effective search text | | |
| C | Reject `order` with `sort=relevance` as 400, and return 400 when there is no effective search text | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (see [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)).

## Decision
Approved: extend the `GET /api/v1/assets` list query with a `relevance` sort value and keep the default sort unchanged.

- **Query contract:** `GET /api/v1/assets` accepts `sort` as `asset_number | name | created_at | relevance`; `order` remains `asc | desc` and the defaults stay `sort=created_at`, `order=desc`, `page=1`, fixed `pageSize=10` ([PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [TDR-012](TDR-012-rest-api-openapi.md)). Invalid `sort` or `order` values are still rejected with 400 by DTO validation.
- **`sort=relevance` ordering:** matching non-deleted assets are ordered by match-quality tier using the normalized search term and [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) matching: exact full match of the asset name or complete asset number first, then values starting with the search term (prefix), then values containing the term anywhere (partial). An asset is ranked by its best tier across name and asset number. Filters combine with AND and apply before relevance ordering; soft-deleted assets stay excluded ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md)).
- **Tie-break and paging:** assets in the same tier are ordered by registration date descending, then by the same stable id tiebreaker used for list pagination, so page boundaries never repeat or skip a matching asset.
- **`order` with relevance:** a provided `order` value is accepted and validated as `asc | desc` but has no ordering effect when `sort=relevance`.
- **No effective search text:** when `search` is missing, empty, or whitespace-only (empty after the [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) trim/collapse) with `sort=relevance`, the endpoint returns 200 with the filtered list ordered by `created_at desc`, with no validation error. Any active filters still apply.
- **Frontend request rule:** the UI treats the absence of a chosen column sort as "no explicit column sort". With no chosen column and an effective search term, it sends `sort=relevance` without `order`. With no chosen column and no search term, it omits `sort` and `order` so the API newest-first default applies. When the user chooses a sortable column, the UI sends `sort=<column>&order=<asc|desc>` and that explicit column sort overrides relevance, including while a search term is active; clearing the search keeps an explicitly chosen column sort. Clearing the search while no column was chosen drops `sort=relevance` and returns to newest-first ([PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).
- **Map feed unchanged:** `GET /api/v1/assets/map` keeps its existing search/filter parameters with no `sort`/`order`/`relevance` parameter; relevance does not change map matching or marker order ([PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md)).

## Options considered
### Option B for TQ-016: Add `relevance` to the `sort` enum (chosen)
- Pros: Keeps one sort parameter and one documented default (`created_at desc`); the API stays stateless and explicit; the UI can express "relevance while searching" without overloading "no sort"; simple to validate and test with OpenAPI/Supertest.
- Cons: The UI must maintain whether a column sort was explicitly chosen; relevance is list-only, so map clients must not send `sort=relevance`.

### Option A for TQ-016: Optional `sort` with automatic relevance (not chosen)
- Pros: Slightly shorter request while searching; API computes relevance automatically.
- Cons: Hides ordering behavior in the server based on presence of `search`; harder to distinguish deliberate newest-first from no choice; makes API behavior less explicit for clients and tests.

### Option C for TQ-016: Separate `relevance=true` parameter (not chosen)
- Pros: Orthogonal to column sorting.
- Cons: Adds a conflicting parameter combination with `sort`/`order` that must be validated and documented; more surface area than needed.

### Option A for TQ-017: Ignore `order`; fall back to newest-first when no effective search (chosen)
- Pros: Graceful behavior for clients that always send `order`; no error for empty search boxes or whitespace; fallback matches [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) default; keeps the endpoint simple to call.
- Cons: `order` is silently ineffective with `sort=relevance`, which must be documented for API consumers.

### Option B/C for TQ-017: Return 400 for no effective search or for `order` with relevance (not chosen)
- Pros: Strict contract that surfaces misuse early.
- Cons: Turning an empty or whitespace-only search box into an error complicates the UI and violates the approved expectation that no active search behaves as the default order; rejecting `order` adds friction for clients with shared query builders.

### Option D: Not decided yet
- Not chosen: leaving the API sort contract open would block [TASK-015](../tasks/TASK-015-asset-search-filter-sort-pagination-backend.md) and [TASK-025](../tasks/TASK-025-asset-list-search-ui.md) acceptance criteria and leave relevance ordering unimplementable.

## Consequences
- Positive: [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) has a concrete, testable list API contract; the default newest-first behavior of [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) is unchanged when `sort` is omitted; the map feed and its matching rules stay untouched.
- Negative / trade-offs we accept: the asset list DTO, OpenAPI description, backend query tests, and frontend URL/query state need an extra sort value and "explicit column chosen" state; `order` has no effect with `sort=relevance`.
- Follow-ups: update the project and [FEAT-002](../features/FEAT-002-asset-registry.md) technical specifications, test conditions, and the impacted tasks ([TASK-015](../tasks/TASK-015-asset-search-filter-sort-pagination-backend.md), [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md), [TASK-025](../tasks/TASK-025-asset-list-search-ui.md)) and their coverage entries; no schema change is needed ([DB-011](../DATABASE.md#db-011) indexes remain applicable where they help matching).

## Verification
- API tests show `sort=created_at`/omitted defaults return newest-first; `sort=relevance` ranks an exact full name or asset-number match before prefix matches, which rank before partial matches, using Arabic-normalized and case-insensitive matching.
- Same-tier assets return in registration-date descending order, and paging across more than one page repeats or skips no result.
- `sort=relevance` with `order=asc` or `order=desc` produces the same relevance order; explicit `sort=name` or `sort=asset_number` overrides relevance even with an active search; clearing search with no chosen column returns to newest-first.
- `sort=relevance` with missing, empty, or whitespace-only `search` returns 200 newest-first (filters still applied) without error; invalid `sort`/`order` values still return 400.
- `GET /api/v1/assets/map` rejects or ignores no relevance parameter beyond validation rules and its response order/matching stays unchanged; the frontend sends `sort=relevance` only while searching with no chosen column and omits it when search clears.

## Revisit when
Revisit if search matching rules change ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md)), if the map must share list relevance ordering (a new business decision), if weighted field priorities or fuzzy ranking are requested, or if API clients need an explicit error instead of the empty-search fallback.

## v1 traceability
New v2 TDR ([PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) addition); v1 had no search relevance ordering or relevance sort contract.
