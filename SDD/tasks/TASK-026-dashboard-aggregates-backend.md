# TASK-026: Implement the authenticated dashboard summary endpoint returning one consistent total, zero-filled category counts, and fixed-order status counts

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-011](../ARCHITECTURE.md#arch-011), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-041](../ARCHITECTURE.md#arch-041), [ARCH-044](../ARCHITECTURE.md#arch-044), [DB-007](../DATABASE.md#db-007), [DB-010](../DATABASE.md#db-010), [DB-011](../DATABASE.md#db-011), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018)
- **Touches:** backend/src/modules/dashboard, backend/src/app.module.ts, backend/test/dashboard
- **Thread:** None
- **Issue:** [#132](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/132)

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

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-026 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/dashboard/dashboard.module.ts | Created | Imports `AssetsModule` and registers `DashboardController` and `DashboardService` for the dashboard summary route (How 1; [ARCH-011](../ARCHITECTURE.md#arch-011)). |
| backend/src/modules/dashboard/dashboard.controller.ts | Created | Exposes authenticated `GET /api/v1/dashboard/summary` with no role restriction, documents the endpoint, response DTO, and 401 response in OpenAPI, and returns the `AssetAggregates` summary shape (How 1, 4; [PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md)). |
| backend/src/modules/dashboard/dashboard.service.ts | Created | Runs `AssetsService.getAssetAggregates(manager)` inside one `REPEATABLE READ` transaction marked `SET TRANSACTION READ ONLY` so total, category, and status counts share a single consistent snapshot (How 2; [ARCH-044](../ARCHITECTURE.md#arch-044)). |
| backend/src/modules/dashboard/dto/dashboard-summary-response.dto.ts | Created | Defines `DASHBOARD_STATUS_ORDER` (`good`, `needs_maintenance`, `out_of_service`), `DashboardCategoryCountDto`, `DashboardStatusCountDto`, and `DashboardSummaryResponseDto` with Swagger metadata for the exact response contract: `total`, `byCategory` (`categoryId`, `nameAr`, `nameEn`, `count`), and `byStatus` (`status`, `count`) (How 4; [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md)). |
| backend/src/modules/categories/categories.service.ts | Modified | `listAllCategories(manager?: EntityManager)` accepts an optional transaction-bound manager so category ordering (`created_at ASC, id ASC`) reads from the dashboard snapshot (How 2; out-of-Touches deviation, user-approved Q1). |
| backend/src/modules/assets/assets.service.ts | Modified | `getAssetAggregates(manager?: EntityManager)` passes the optional manager to categories and executes the non-deleted total, per-category, and per-status `count(*)::int` queries sequentially on that manager so all aggregates share one transaction client while preserving existing behavior when no manager is given (How 2, 3, 5; out-of-Touches deviation, user-approved Q1). |
| backend/src/app.module.ts | Modified | Registers `DashboardModule` so the new route is served by the application while preserving existing modules (How 1; out-of-Touches deviation). |
| backend/package.json | Modified | Adds the `test:dashboard` script (`yarn build` then Jest with `test/dashboard/jest-e2e.json`) mirroring `test:assets` (How 6; out-of-Touches deviation, user-approved Q2). |
| backend/test/dashboard/jest-e2e.json | Created | Jest e2e configuration for the dashboard suite using `ts-jest` and the dashboard environment setup (How 6). |
| backend/test/dashboard/env.setup.ts | Created | Test environment defaults using `TEST_DATABASE_URL` (or a local test fallback), temporary per-run `UPLOADS_DIR` and `LOG_DIR`, fixed JWT/session/CSRF settings, and `NODE_ENV=test` (How 6). |
| backend/test/dashboard/helpers/dashboard-test-database.ts | Created | `prepareFreshMigratedDatabase` resets the disposable `TEST_DATABASE_URL` database schema and runs `InitialSchema1797498845268` so tests exercise real PostgreSQL/PostGIS constraints (How 6; [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md)). |
| backend/test/dashboard/dashboard.e2e-spec.ts | Created | 10 Supertest integration tests against real PostgreSQL/PostGIS covering 401 envelope, both roles 200 with identical summaries, OpenAPI documentation, generic 500 envelope without SQL/stack leaks, soft-delete exclusion, all three statuses and zero-filled categories, empty DB, deterministic category order with bilingual names, integer count types, and read-only `REPEATABLE READ` transaction snapshot evidence (How 1-6; AC1-7). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given non-deleted assets in all three statuses and categories with assets plus an empty category and a category whose only asset is soft-deleted, When an authenticated user calls `GET /api/v1/dashboard/summary`, Then `total` counts all non-deleted assets including out_of_service, every category appears with an integer `count` (0 where none), and soft-deleted assets affect no count. | `backend/test/dashboard/dashboard.e2e-spec.ts > aggregate scope, zero filling, and ordering > counts only non-deleted assets across all statuses and includes empty and soft-deleted-only categories with zero`; `... > returns 200 with the same summary contract for System Admin and Viewer` | Pass |
| 2 | Given response `byStatus`, When inspected, Then it always contains exactly `good`, `needs_maintenance`, and `out_of_service` in that order with numeric counts including zeros. | `... > aggregate scope, zero filling, and ordering > returns all three statuses in fixed order with numeric zeros for missing statuses` | Pass |
| 3 | Given a fresh database with categories and no assets, When the summary is requested, Then `total` is 0, every category has `count: 0`, all three status entries have `count: 0`, and HTTP status is 200. | `... > returns zeros for every category and status when categories exist but there are no assets`; `... > returns total 0, no categories, and zero statuses for an empty database` | Pass |
| 4 | Given any single summary response, When totals are compared, Then `total` equals the sum of `byCategory[].count` and equals the sum of `byStatus[].count` because the snapshot uses one repeatable-read transaction. | `... > aggregate scope, zero filling, and ordering > counts only non-deleted assets across all statuses and includes empty and soft-deleted-only categories with zero`; `... > consistent snapshot transaction > computes every aggregate inside one active read-only REPEATABLE READ transaction with internally consistent totals` | Pass |
| 5 | Given a System Admin or a Viewer session, When requesting the summary, Then both receive 200 with the same contract; Given no session, Then the response is 401 with the shared error envelope. | `... > authentication, roles, and OpenAPI > returns 401 UNAUTHORIZED with the shared error envelope for unauthenticated requests`; `... > returns 200 with the same summary contract for System Admin and Viewer` | Pass |
| 6 | Given existing seeded data, When categories and assets are returned, Then `byCategory` is deterministically ordered by category creation time then id and contains `nameAr` and `nameEn`. | `... > aggregate scope, zero filling, and ordering > orders categories by created_at ascending then id ascending with bilingual names` | Pass |
| 7 | Given the dashboard backend code, When type-check, lint, and Jest/Supertest integration tests run, Then all pass. | `yarn test:dashboard`: 1 suite / 10 tests passed; `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn build` passed; `yarn test --runInBand`: 8 suites / 128 tests passed; `yarn test:assets` and `yarn test:categories` passed. | Pass |

Commands run: backend `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed; `TEST_DATABASE_URL=postgres://geowathiq:***@localhost:5432/geowathiq_test yarn test:dashboard` -> `yarn build` plus 1 suite / 10 tests passed; `yarn test --runInBand` -> 8 suites / 128 tests passed; `yarn test:assets` -> passed; `yarn test:categories` -> passed. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is the dashboard module, DTOs, module wiring, optional transaction-manager parameters in categories/assets services, package test script, and dashboard e2e tests; ran typecheck, lint, format check, build, dashboard PostgreSQL/PostGIS integration suite (10 tests), backend unit suites (128 tests), and assets/categories integration suites; cross-browser E2E, accessibility, and performance suites remain for checkpoints.

Additional coverage: OpenAPI path and DTO schemas in `... > authentication, roles, and OpenAPI > documents GET /api/dashboard/summary in the OpenAPI document`; shared 500 envelope without SQL/stack leak in `... > returns the shared 500 envelope without SQL or stack traces when aggregation fails` (Pass).

### Deviations
- **Out-of-Touches transaction-manager parameters.** `backend/src/modules/categories/categories.service.ts` and `backend/src/modules/assets/assets.service.ts` (outside the listed Touches) were modified to accept an optional `EntityManager`, and `AssetsService.getAssetAggregates()` now runs its queries sequentially on the chosen manager, so the `REPEATABLE READ READ ONLY` transaction is owned by `DashboardService` while existing no-manager behavior is preserved. Before implementation the user chose **Extend existing services** among: (A) Extend existing services (recommended, chosen), (B) duplicate aggregate queries inside the dashboard module, (C) Not decided yet.
- **Out-of-Touches test script.** `backend/package.json` (outside the listed Touches) was modified to add the `test:dashboard` script mirroring `test:assets`, used to build and run the dashboard integration suite. Before implementation the user chose **Add test:dashboard script (Recommended)** among: (A) Add `test:dashboard` script (recommended, chosen), (B) run dashboard tests through the existing default Jest command, (C) Not decided yet.

### Follow-ups
- [TASK-027](TASK-027-dashboard-home-frontend.md) had TASK-026 as its last not-Done dependency; its execution gate was re-checked and it moved to `Ready`. [TASK-023](TASK-023-test-harness-and-measurement.md) remains `Blocked` by its other not-Done dependencies (`TASK-014`, `TASK-015`, `TASK-016`, `TASK-018`, `TASK-019`, `TASK-022`, `TASK-025`, `TASK-027`).
- No denormalized or cached totals were introduced; existing `deleted_at IS NULL` aggregate queries and partial indexes on `category_id` and `status` remain the source of truth.
