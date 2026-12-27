# TDR-048: Extend the existing dashboard summary endpoint for filters

- **Status:** Approved
- **Date:** 2026-12-27
- **Related:** [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md), [PRD-067](../prds/PRD-067-dashboard-charts-and-exact-tables.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [TDR-008](TDR-008-postgres-postgis.md), [TDR-012](TDR-012-rest-api-openapi.md), [TDR-013](TDR-013-typeorm-migrations.md), [TDR-044](TDR-044-management-list-queries.md), [ARCH-044](../ARCHITECTURE.md#arch-044), [DB-008](../DATABASE.md#db-008), [DB-011](../DATABASE.md#db-011)
- **Sources:** Technical owner's written answer TQ-023 on 2026-12-27 in [ANSWERS-2026-12-27-epic-002-engineering-tdrs.md](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)

## Context
[PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md) adds real server-side dashboard filters by category, by status, and by an inclusive registration-date range, with all indicators and charts updating together from one consistent filtered population. Under any filter combination every category and all three statuses stay listed with zero counts where no matching asset exists, soft-deleted assets are excluded, the dashboard starts unfiltered, filter state lives in the shareable URL, and reset restores the unfiltered view. The existing `GET /api/v1/dashboard/summary` takes no parameters and returns `{ total, byCategory, byStatus }` from a single read-only `REPEATABLE READ` transaction ([ARCH-044](../ARCHITECTURE.md#arch-044)); asset list and map endpoints already define shared filter semantics ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [TECH-SPEC-FEAT-002.md](../engineering-plan/TECH-SPEC-FEAT-002.md)). The open question is the API/query contract for filter-aware dashboard aggregation and whether new stored data or indexes are needed.

## Options offered and your choice
**Question (TQ-023, 2026-12-27):** How should dashboard aggregation work after adding category, status, and registration-date filters?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Extend the existing `GET /api/v1/dashboard/summary` with optional `categoryId`, `status`, `from`, and `to` filters | ✅ | ✅ |
| B | Add a separate `/api/v1/dashboard/filtered-summary` endpoint | | |
| C | Aggregate in the client from asset data | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-27 (question panel; see [answers record](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)).

## Decision
Approved: extend the existing `GET /api/v1/dashboard/summary` endpoint with optional filter query parameters and keep the existing response shape.

- **Query contract:** `GET /api/v1/dashboard/summary` accepts optional `categoryId` (UUID of a category), `status` (`good` | `needs_maintenance` | `out_of_service`), `from` and `to` (`YYYY-MM-DD`; single `from` or `to` allowed). Dates use the shared Riyadh (`Asia/Riyadh`, UTC+3) day-boundary rules from [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) and [PRD-042](../prds/PRD-042-date-display-and-timezone.md): `from` inclusive from 00:00:00+03:00, `to` inclusive through 23:59:59.999+03:00; `from > to` returns 400. Active filters combine with AND and apply to the asset registration date (`created_at`) only. Unknown or invalid scalar values are rejected by the existing DTO validation/error envelope; an unknown but valid category UUID simply matches no assets, consistent with list filtering.
- **Response unchanged:** HTTP 200 returns the same `{ total, byCategory, byStatus }` shape as today. `byCategory` always includes every category (including zero-count categories, deterministic order unchanged); `byStatus` always includes all three statuses in fixed order including zeros. The total and every category/status count are computed from the same filtered, non-deleted asset population.
- **One consistent snapshot:** all counts continue to be computed in one backend request inside a read-only `REPEATABLE READ` transaction ([ARCH-044](../ARCHITECTURE.md#arch-044)); reuse the existing aggregate/service/data-access boundary and shared filter/date helpers from the assets module where applicable. No client-side aggregation or second request.
- **Backward compatible:** calling the endpoint with no query parameters returns the same unfiltered summary as before; both System Admin and Viewer keep identical read-only access, and unauthenticated requests remain 401.
- **No schema change initially:** no new table, column, migration, seed change, or index is added. Existing `assets` indexes ([DB-011](../DATABASE.md#db-011): category, partial status, partial created_at, soft-delete-partial indexes) cover these predicates; if manual timing on the seeded 50-account/10,000-asset dataset exceeds the approved search/filter (≤2 s) or page-load (≤3 s) targets ([PRD-072](../prds/PRD-072-performance-and-capacity-targets.md)), any index addition is proposed as a separate database/TDR decision rather than added silently.
- **Frontend URL contract:** the dashboard keeps filter values in the URL using `categoryId`, `status`, `from`, and `to` (matching existing asset list/map parameters), starts unfiltered, restores shared/reloaded URLs, and clears all filters on reset per [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md). Invalid input shows the localized error without replacing the last valid results. TanStack Query keys include the normalized filters ([TDR-006](TDR-006-tanstack-query.md)); asset mutations still invalidate dashboard queries.

## Options considered
### Option A: Extend the existing `GET /api/v1/dashboard/summary` with optional `categoryId`, `status`, `from`, and `to` filters (chosen)
- Pros: one endpoint and one response shape for filtered and unfiltered dashboard views; backward compatible with current callers; reuses existing validation/date/filter semantics; single snapshot preserves total/category/status consistency; no new stored data or endpoint duplication.
- Cons: the summary query returns zero-filled rows for all categories and statuses under filters, so the aggregation cost can grow with the number of categories; filtered queries can use existing indexes but may need measurement/index tuning; clients and docs must include the new optional parameters and error responses.

### Option B: Add a separate `/api/v1/dashboard/filtered-summary` endpoint
- Pros: leaves the current endpoint untouched literally; isolates filtered contract.
- Cons: duplicates DTO, OpenAPI, authorization, transaction, and aggregation logic; two endpoints can diverge; the dashboard frontend has to switch endpoints based on filter presence.
- Why not: extension is backward compatible and simpler; [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md) requires the same indicators under filters, not a separate contract.

### Option C: Aggregate in the client from asset data
- Pros: no backend change for aggregation.
- Cons: would require fetching all matching assets (or pages) and reimplementing zero-filled totals in the browser; breaks the single-consistent-view guarantee, adds load and inconsistency at 10,000 assets, and violates [PRD-029](../prds/PRD-029-dashboard-indicators.md)/[PRD-031](../prds/PRD-031-dashboard-total-scope.md) backend aggregation expectations.
- Why not: incorrect, slower, and contradicts the existing dashboard architecture.

### Option D: Not decided yet
- Not chosen: leaving the aggregation contract open would block the dashboard filter backend and frontend tasks.

## Consequences
- Positive: backwards-compatible single endpoint with one transaction for all filtered indicators; no schema migration; one response shape feeds existing KPI tiles, new charts, and exact tables; URL sharing and reset work with existing query patterns.
- Negative / trade-offs we accept: filtered aggregation has to evaluate all active predicates plus zero-fill every category/status; performance on skewed/large category counts must be checked manually; query keys and OpenAPI/frontend docs must be updated for the new optional parameters; invalid `from > to` needs explicit backend/UI error handling.
- Follow-ups: update dashboard DTO/OpenAPI, service/data-access aggregation with shared filters, frontend query hook/URL state, [PROJECT-TECHNICAL-SPEC.md](../engineering-plan/PROJECT-TECHNICAL-SPEC.md), and [TECH-SPEC-FEAT-004.md](../engineering-plan/TECH-SPEC-FEAT-004.md) in the relevant architecture/task step; keep [DB-011](../DATABASE.md#db-011) indexes unless measurement requires a new decision.

## Verification
Per [TDR-045](TDR-045-no-automated-testing-policy.md), no automated tests, test files, or test tooling are created; verification uses builds, type checks, lint, format, and concise manual/runtime checks recorded in the task Implementation records:
- Backend build, type check, lint, and format checks pass; OpenAPI shows the optional query parameters and 400 responses; no migration is added.
- Manual API checks: unfiltered call returns the same shape/values as before; category, status, single-ended date, and full date-range filters return correct total and zero-filled breakdowns; `from > to` returns 400; invalid enum/UUID/date values return 400; soft-deleted assets are excluded; AND combinations work; both roles get identical results; unauthenticated call returns 401; Riyadh day boundaries include/exclude the correct UTC instants.
- Manual UI checks: dashboard starts unfiltered; shared/reloaded URL restores filters and results; reset restores the unfiltered URL and data; charts/tables/KPIs all reflect the same filtered response; invalid range shows the localized error and keeps the previous valid results.
- Performance: filtered and unfiltered dashboard response and page load are observed manually on the seeded 10,000-asset demo dataset and recorded against the ≤2-second filter/≤3-second page-load targets ([PRD-072](../prds/PRD-072-performance-and-capacity-targets.md)); check whether existing indexes suffice before proposing any index decision.

## Revisit when
Filtered dashboard latency exceeds the approved targets at the 10,000-asset seed or representative larger data, a new dashboard filter/analytics dimension or history/trend requirement is approved, or other API consumers need a different dashboard response contract.

## v1 traceability
New v2 TDR ([FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md); [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md)).
