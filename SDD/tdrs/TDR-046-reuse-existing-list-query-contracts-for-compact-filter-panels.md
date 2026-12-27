# TDR-046: Reuse existing list endpoints and state for compact filter access

- **Status:** Approved
- **Date:** 2026-12-27
- **Related:** [PRD-066](../prds/PRD-066-compact-list-filter-access.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-061](../prds/PRD-061-category-count-description-filters.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [TDR-012](TDR-012-rest-api-openapi.md), [TDR-019](TDR-019-i18n-react-i18next.md), [TDR-024](TDR-024-search-relevance-sort-contract.md), [TDR-044](TDR-044-management-list-queries.md), [DS-059](../design-system/README.md#ds-059)
- **Sources:** Technical owner's written answer TQ-021 on 2026-12-27 in [ANSWERS-2026-12-27-epic-002-engineering-tdrs.md](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)

## Context
[PRD-066](../prds/PRD-066-compact-list-filter-access.md) replaces the full filter forms above the asset, account, and category tables with one compact toolbar: an always-visible search box, a Filters button with an active count, removable non-search chips, and a Popover or Bottom Sheet containing the existing filters. The three list endpoints already implement the matching, validation, permission, pagination, sorting, and query parameters required by the approved PRDs: `GET /api/v1/assets` (search, category, status, registration-date range, relevance sort) and `GET /api/v1/users` / `GET /api/v1/asset-categories` with the [FEAT-006](../features/FEAT-006-account-category-search.md) filters ([TDR-044](TDR-044-management-list-queries.md)). The asset list keeps all filters and search in the URL, while management-list search stays in page memory and validated non-text filters stay in the URL to limit username exposure in browser history ([TDR-044](TDR-044-management-list-queries.md), TQ-019). The open question is whether the compact presentation needs a new API/query contract or can reuse the existing contracts and state locations.

## Options offered and your choice
**Question (TQ-021, 2026-12-27):** How should the list API contracts and filters for assets, accounts, and categories work after adding the compact toolbar?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Reuse the existing list endpoints, query contracts, and URL/page-memory state; no backend or schema change | ✅ | ✅ |
| B | Add unified new filter/search endpoints and move all state to the URL | | |
| C | Filter the currently loaded page on the client | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-27 (question panel; see [answers record](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)).

## Decision
Approved: the compact filter access is a frontend presentation change over the existing list endpoints and contracts; no new backend route, DTO, query parameter, database field, migration, or index is added.

- **Endpoints unchanged:** asset, account, and category lists continue to call `GET /api/v1/assets`, `GET /api/v1/users`, and `GET /api/v1/asset-categories` with the same parameters, validation, error envelope, authorization, paging, and sorting ([TDR-012](TDR-012-rest-api-openapi.md), [TDR-024](TDR-024-search-relevance-sort-contract.md), [TDR-044](TDR-044-management-list-queries.md)). OpenAPI needs no new endpoint or field.
- **State locations unchanged:** the asset list keeps search and all filters in URL state; the management lists keep validated non-text filters in URL state and search text in page memory per the approved [TDR-044](TDR-044-management-list-queries.md) TQ-019 answer. The filter panel's open/closed state is temporary UI state and is not put in the URL or persisted.
- **One presentation pattern:** the shared toolbar, active chips, clear-all, and filter panel reuse the existing filter controls and query hooks per list. The panel uses the existing Radix/shadcn primitives: a Popover above 640px and a Bottom Sheet at 640px and below ([TDR-004](TDR-004-shadcn-ui.md), [DS-059](../design-system/README.md#ds-059)), returning focus to the Filters button on close per [PRD-066](../prds/PRD-066-compact-list-filter-access.md).
- **Count and chips:** the Filters button count includes active search text plus active non-search filters; search stays in the search box and has no chip; non-search filters have removable chips and clear-all follows [PRD-066](../prds/PRD-066-compact-list-filter-access.md).
- **Query keys:** each list query key continues to include its normalized criteria, page, sort, and applicable language so cache invalidation and refetching behave as today ([TDR-006](TDR-006-tanstack-query.md)). Existing debounce and last-valid-results behavior from [TECH-SPEC-FEAT-006.md](../engineering-plan/TECH-SPEC-FEAT-006.md) remain in force.

## Options considered
### Option A: Reuse the existing list endpoints, query contracts, and URL/page-memory state; no backend or schema change (chosen)
- Pros: no backend or schema work; preserves the delivered and approved [TDR-044](TDR-044-management-list-queries.md) behavior, paging totals, permissions, and tests-free runtime checks; lower regression risk; one shared presentation layer across the three lists.
- Cons: the UI must adapt per-list state rules (assets URL search vs management page-memory search); management-list search still resets on reload or navigation and is not shareable, because that is the existing approved behavior; if the product later wants shareable management search, a separate decision is needed.

### Option B: Add unified new filter/search endpoints and move all state to the URL
- Pros: one endpoint shape for all lists; all criteria would be shareable in URLs.
- Cons: duplicates existing list endpoints and validation, expands backend/OpenAPI surface, and would reverse the approved [TDR-044](TDR-044-management-list-queries.md) TQ-019 choice that keeps management search out of the URL for username-exposure reasons.
- Why not: neither [PRD-066](../prds/PRD-066-compact-list-filter-access.md) nor the existing list requirements need a new API contract, and the change adds risk without product value.

### Option C: Filter the currently loaded page on the client
- Pros: no network requests while filtering.
- Cons: only the ten rows on the current page are filtered, so the result set, total, and pagination are wrong; contradicts the existing list filter PRDs and [TDR-044](TDR-044-management-list-queries.md).
- Why not: breaks approved matching and pagination behavior and cannot be correct across pages.

### Option D: Not decided yet
- Not chosen: leaving the contract open would block the shared list toolbar and filter panel tasks.

## Consequences
- Positive: all three lists gain the compact toolbar without backend, database, or OpenAPI changes; filters, paging totals, and permissions stay consistent with existing behavior; one shared toolbar/panel implementation avoids per-page forks.
- Negative / trade-offs we accept: the frontend keeps list-specific state rules; management search remains page-memory-only and is still lost on reload; the compact panel adds client UI code and accessibility work (focus return, Escape, mobile sheet) but no server work.
- Follow-ups: shared list toolbar/filter panel components and per-list integration tasks in the task plan; [TDR-044](TDR-044-management-list-queries.md) remains the authority for management list query semantics.

## Verification
Per [TDR-045](TDR-045-no-automated-testing-policy.md), no automated tests, test files, or test tooling are created; verification uses builds, type checks, lint, format, and concise manual/runtime checks recorded in the task Implementation records:
- Frontend and backend builds, type checks, lint, and format checks pass; no new backend route, DTO, migration, or index appears in the change.
- Manual list checks on the running app: the three lists send the same existing endpoint parameters; filtering a dataset with more than ten matches returns correct totals and pages; active chips/count/clear-all/open/close/focus-return behavior matches [PRD-066](../prds/PRD-066-compact-list-filter-access.md); shared/reloaded asset URLs restore state; management filters restore from URL and search stays in the field; 640px sheet and desktop Popover work in Arabic RTL and English LTR.
- No automated test evidence is added.

## Revisit when
A list needs a filter or search capability the existing endpoints cannot express, the product requires shareable or persisted management-list search text (revisiting [TDR-044](TDR-044-management-list-queries.md) TQ-019), or the list query contracts change for another feature.

## v1 traceability
New v2 TDR ([FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md); [PRD-066](../prds/PRD-066-compact-list-filter-access.md)).
