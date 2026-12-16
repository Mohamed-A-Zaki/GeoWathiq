# TASK-026: Implement the authenticated dashboard summary endpoint returning one consistent total, zero-filled category counts, and fixed-order status counts

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-041](../ARCHITECTURE.md#arch-041), [ARCH-044](../ARCHITECTURE.md#arch-044), [DB-007](../DATABASE.md#db-007), [DB-010](../DATABASE.md#db-010), [DB-011](../DATABASE.md#db-011), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018)
- **Touches:** backend/src/modules/dashboard, backend/src/app.module.ts, backend/test/dashboard
- **Thread:** None

## What

Create `GET /api/v1/dashboard/summary` that computes in one consistent read the non-deleted asset total, counts for every category including zero, and counts for all three fixed statuses in a fixed order for both authenticated roles.

**Out of scope:** Dashboard frontend ([TASK-027](TASK-027-dashboard-home-frontend.md)), schema and indexes ([TASK-005](TASK-005-initial-schema-entities-and-constraints.md)), new denormalized or cached totals tables (out of scope), and business audit logging (not in scope).

## Why

[PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), and [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md) require live totals and breakdowns that include every category and status with zero counts while excluding soft-deleted assets; [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md) makes the endpoint available to both roles; [ARCH-044](../ARCHITECTURE.md#arch-044) requires one aggregate endpoint per dashboard load.

## How

1. Create `DashboardModule`, `DashboardController`, `DashboardService`, and DTO/response types under `backend/src/modules/dashboard/`, register `DashboardModule` in `AppModule`, and expose `GET /api/v1/dashboard/summary` behind the authentication guard with no role restriction so both System Admin and Viewer receive the same response.
2. Compute all aggregates in one read-only `REPEATABLE READ` transaction: obtain every category ordered deterministically by `created_at ASC, id ASC` from the categories service, and obtain non-deleted total, per-category counts, and per-status counts from the assets aggregate method exposed by [TASK-013](TASK-013-assets-core-backend.md) or parameterized TypeORM query builders in `dashboard/data-access/`.
3. Filter every count with `deleted_at IS NULL`; ensure total includes all statuses including `out_of_service`; build `byCategory` by left-joining every category row so categories with zero matching assets, including those whose only assets are soft-deleted, appear with numeric count 0.
4. Build `byStatus` from the fixed status list `['good', 'needs_maintenance', 'out_of_service']` in that order, filling missing counts with numeric 0; cast database counts to integers so JSON values are numbers, not strings; return exact shape `{ total, byCategory: [{ categoryId, nameAr, nameEn, count }], byStatus: [{ status, count }] }`.
5. Avoid raw SQL unless a query genuinely needs it, keep parameterization, and rely on existing partial indexes on `category_id` and `status`; add no summary table or cache; ensure errors use the shared envelope without leaking SQL or stack traces.
6. Add Jest/Supertest integration tests against local PostgreSQL/PostGIS for both roles receiving 200, unauthenticated 401, total excluding soft-deleted rows and including out_of_service, a category with zero assets and a category with only soft-deleted assets both returning 0, all three statuses including zeros in fixed order, empty database returning total 0 with every category and status zero, internal consistency of total = sum of byStatus = sum of byCategory within one request, deterministic category order, and numeric count types.

## Acceptance criteria

- **Given** non-deleted assets in all three statuses and categories with assets plus an empty category and a category whose only asset is soft-deleted, **When** an authenticated user calls `GET /api/v1/dashboard/summary`, **Then** `total` counts all non-deleted assets including out_of_service, every category appears with an integer `count` (0 where none), and soft-deleted assets affect no count.
- **Given** response `byStatus`, **When** inspected, **Then** it always contains exactly `good`, `needs_maintenance`, and `out_of_service` in that order with numeric counts including zeros.
- **Given** a fresh database with categories and no assets, **When** the summary is requested, **Then** `total` is 0, every category has `count: 0`, all three status entries have `count: 0`, and HTTP status is 200.
- **Given** any single summary response, **When** totals are compared, **Then** `total` equals the sum of `byCategory[].count` and equals the sum of `byStatus[].count` because the snapshot uses one repeatable-read transaction.
- **Given** a System Admin or a Viewer session, **When** requesting the summary, **Then** both receive 200 with the same contract; **Given** no session, **Then** the response is 401 with the shared error envelope.
- **Given** existing seeded data, **When** categories and assets are returned, **Then** `byCategory` is deterministically ordered by category creation time then id and contains `nameAr` and `nameEn`.
- **Given** the dashboard backend code, **When** type-check, lint, and Jest/Supertest integration tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-026 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-026 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
