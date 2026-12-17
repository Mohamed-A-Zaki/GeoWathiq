# TASK-004: Connect the backend to local PostgreSQL with PostGIS through TypeORM and migration tooling

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-backend-app-foundation-and-security.md)
- **Blocked by:** None
- **Sources:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-014](../ARCHITECTURE.md#arch-014), [ARCH-027](../ARCHITECTURE.md#arch-027)
- **Touches:** backend/package.json, backend/src/config/database.config.ts, backend/src/database/typeorm.config.ts, backend/src/database/data-source.ts, backend/src/database/database.module.ts, backend/src/health, backend/test/database
- **Thread:** None
- **Issue:** [#110](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/110)

## What

Add the typed TypeORM data source and migration commands for local PostgreSQL/PostGIS and report database connectivity from the health endpoint.

**Out of scope:** Schema migrations, entities, and seeds ([TASK-005](TASK-005-initial-schema-entities-and-constraints.md), [TASK-010](TASK-010-bootstrap-and-demo-seeds.md)).

## Why

[PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md) scopes a runnable local trial and [PRD-046](../prds/PRD-046-security-requirements-baseline.md) requires a secure baseline; [TDR-008](../tdrs/TDR-008-postgres-postgis.md) and [TDR-013](../tdrs/TDR-013-typeorm-migrations.md) select PostgreSQL with PostGIS accessed through TypeORM repositories with versioned migrations. [ARCH-014](../ARCHITECTURE.md#arch-014) requires migrations in `backend/src/database/migrations/`, and [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md) requires environment-based local configuration.

## How

1. Add TypeORM and `pg` dependencies plus scripts (`migration:run`, `migration:revert`, `migration:generate`, `migration:show`) that use `backend/src/database/data-source.ts` reading `DATABASE_URL` through the validated config.
2. Create `DatabaseModule` with an async TypeORM connection for the app, registering the data source without opening connections during CLI migration runs; keep all database settings derived from configuration ([ARCH-027](../ARCHITECTURE.md#arch-027)).
3. Extend `/api/v1/health` with a bounded `SELECT 1` connectivity check returning 200 `{ status: 'ok', database: 'up' }` when reachable and 503 `{ status: 'degraded', database: 'down' }` without credentials or internal error text.
4. Add test database helper support for `TEST_DATABASE_URL`, failing clearly when PostgreSQL or PostGIS is unavailable, and provide Jest test scaffolding for database integration tests.
5. Add tests that start with and without a reachable local database to verify health database status, configuration fail-fast, and migration command discovery.

## Acceptance criteria

- **Given** a reachable local PostgreSQL database and valid `DATABASE_URL`, **When** the app starts, **Then** TypeORM connects and `GET /api/v1/health` returns 200 with `database: 'up'` and no credentials.
- **Given** the database becomes unreachable, **When** the health endpoint is called, **Then** it returns 503 with `database: 'down'` within the configured timeout and without leaking connection details.
- **Given** `DATABASE_URL` is missing or malformed, **When** the app or a migration command starts, **Then** it exits non-zero with a clear non-secret configuration error.
- **Given** the migration scripts, **When** `migration:show` runs against the local database, **Then** the data source loads and reports migration state.
- **Given** the backend codebase, **When** type-check, lint/format check, and tests run, **Then** all pass against the local PostgreSQL test database.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-004 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-17
- **Finished:** 2026-12-17
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/package.json | Modified | Added the `migration:show` CLI script and the `test:database` Jest script (How 1, 5). |
| backend/src/config/database.config.ts | Created | Fixed typed `connectTimeoutMs` and `healthCheckTimeoutMs` defaults (2,000 ms each) per Q2 (How 2, 3). |
| backend/src/config/env.validation.ts | Modified | Exported shared `parseDatabaseUrl` and `validateDatabaseUrl` helpers so the CLI data source and test-database helper use the same validation without echoing secrets (How 1, 4; approved adjacent edit Q1). |
| backend/src/database/typeorm.config.ts | Created | Shared Postgres TypeORM options (entity/migration globs, `synchronize: false`, `migrationsRun: false`, bounded connect timeout) and runtime options with `manualInitialization: true` (How 1, 2; Q4). |
| backend/src/database/data-source.ts | Modified | Builds the CLI/seed `AppDataSource` from the validated `DATABASE_URL` and defers configuration errors to `setOptions()`/`initialize()` (How 1). |
| backend/src/database/database.module.ts | Created | Async TypeORM module for the runtime plus `DatabaseStartupService` that logs a sanitized startup warning when PostgreSQL is unreachable (How 2; Q4). |
| backend/src/health/health.service.ts | Created | Bounded `SELECT 1` connectivity check with lazy reconnection/recovery and no secret leakage (How 3; Q2, Q4). |
| backend/src/health/health.controller.ts | Modified | Health contract returning 200 `{ status: 'ok', database: 'up' }` or 503 `{ status: 'degraded', database: 'down' }` with OpenAPI metadata (How 3). |
| backend/src/health/health.module.ts | Modified | Registered `HealthService` (How 3). |
| backend/src/app.module.ts | Modified | Wired `DatabaseModule` and `HealthModule` alongside `AppConfigModule` (How 2, 3; approved adjacent edit Q1). |
| backend/test/common/foundation-api.e2e-spec.ts | Modified | Updated the foundation health assertion to the database-aware response using a DataSource stub (How 5; approved adjacent edit Q1). |
| backend/test/database/jest-e2e.json | Created | Jest configuration for the database integration suite (How 4). |
| backend/test/database/env.setup.ts | Created | Deterministic test environment and temporary directories for the database suite (How 4). |
| backend/test/database/helpers/test-database.ts | Created | Requires explicit `TEST_DATABASE_URL` and verifies reachability, `SELECT 1`, and PostGIS with clear secret-free errors (How 4). |
| backend/test/database/database-config.e2e-spec.ts | Created | Covers timeout defaults, TypeORM option builders, shared URL validation, and helper failures (How 1, 4, 5; AC3, AC5). |
| backend/test/database/test-database-helper.e2e-spec.ts | Created | Covers helper errors for a missing PostGIS extension and an unreachable database without credentials (How 4; AC3). |
| backend/test/database/health.e2e-spec.ts | Created | Covers real-database startup health 200, unreachable startup 503, query-failure 503, hanging-check timeout 503, recovery after failure, and secret-leak checks (How 3, 5; AC1, AC2). |
| backend/test/database/migration-cli.e2e-spec.ts | Created | Covers `migration:show` discovery against the local database and non-zero configuration failures without secret echo (How 5; AC3, AC4). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a reachable local PostgreSQL database and valid `DATABASE_URL`, When the app starts, Then TypeORM connects and `GET /api/v1/health` returns 200 with `database: 'up'` and no credentials. | `health.e2e-spec.ts > Health endpoint with local PostgreSQL/PostGIS > connects TypeORM at startup and returns 200 with database up and no credentials`; `foundation-api.e2e-spec.ts > health and baseline security headers > GET /api/v1/health returns 200 { status: "ok", database: "up" } without secrets` | Pass |
| 2 | Given the database becomes unreachable, When the health endpoint is called, Then it returns 503 with `database: 'down'` within the configured timeout and without leaking connection details. | `health.e2e-spec.ts > Health endpoint without a reachable database` (unreachable startup within timeout, query failure after startup, recovery on a later check, hanging query bounded by timeout, secret and detail leak checks) | Pass |
| 3 | Given `DATABASE_URL` is missing or malformed, When the app or a migration command starts, Then it exits non-zero with a clear non-secret configuration error. | `config-fail-fast.e2e-spec.ts` (in `yarn test:common`); `migration-cli.e2e-spec.ts > exits non-zero naming a missing DATABASE_URL without echoing secrets` and `... exits non-zero for a malformed DATABASE_URL without echoing credentials`; manual `ts-node src/main.ts` from a temp cwd with missing and malformed `DATABASE_URL` exited 1 with the clear error and no secret echo | Pass |
| 4 | Given the migration scripts, When `migration:show` runs against the local database, Then the data source loads and reports migration state. | `migration-cli.e2e-spec.ts > migration:show loads the validated data source and reports migration state`; manual `yarn migration:show` against local `geowathiq` exited 0 and printed `[X] 1 InitialSchema1797004346426` | Pass |
| 5 | Given the backend codebase, When type-check, lint/format check, and tests run, Then all pass against the local PostgreSQL test database. | `yarn typecheck`, `yarn build`, `yarn lint`, `yarn format:check`, `yarn test --runInBand` (10 suites / 133 tests), `yarn test:common` (3 suites / 31 tests), `yarn test:database` with `TEST_DATABASE_URL` (4 suites / 15 tests) | Pass |

Commands run: `yarn typecheck` -> exit 0; `yarn build` -> exit 0; `yarn lint` -> exit 0; `yarn format:check` -> all matched files use Prettier code style (exit 0); `yarn test --runInBand` -> 10 suites / 133 tests passed; `yarn test:common` -> build plus 3 suites / 31 tests passed; `TEST_DATABASE_URL=<local geowathiq URL> yarn test:database` -> 4 suites / 15 tests passed; `TEST_DATABASE_URL=<local geowathiq URL> yarn migration:show` -> exit 0, `[X] 1 InitialSchema1797004346426`; manual `ts-node src/main.ts` from a temp cwd with missing or malformed `DATABASE_URL` -> exit 1 with clear non-secret configuration error.

[TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) quality matrix: changed scope **Schema, migration, or data-access change**. During editing: affected Jest database integration tests against local PostgreSQL/PostGIS, type-check, and lint -> Pass. Before `Done`: affected backend unit/API tests, PostgreSQL/PostGIS database integration tests, strict type-check, and lint/format -> Pass (results above). Checkpoint suites (cross-browser E2E and performance measurement) are reserved for feature/wave/pre-delivery checkpoints and are not run at task level.

### Deviations
- **Q1 — Minimal adjacent edits outside `Touches`.** How steps 1, 2, 3, and 5 require wiring `backend/src/app.module.ts`, sharing `DATABASE_URL` validation from `backend/src/config/env.validation.ts`, and updating `backend/test/common/foundation-api.e2e-spec.ts` for the changed health contract. Options offered: A) allow minimal adjacent edits to those files (Recommended); B) keep edits strictly inside `Touches`; C) Not decided yet. **Choice:** A (written answer in this session, 2026-12-17).
- **Q2 — Database timeout settings.** Options offered: A) fixed typed timeout defaults in `database.config.ts` (2,000 ms connect, 2,000 ms health check) without new environment variables (Recommended); B) expose timeouts through new environment variables and validation; C) Not decided yet. **Choice:** A (written answer in this session, 2026-12-17).
- **Q3 — Verification database.** Options offered: A) verify against the existing local `geowathiq` database via `TEST_DATABASE_URL` without schema or data changes (Recommended; local PostGIS 3.7.0 is installed and the `geowathiq` role has no `CREATEDB`, with no superuser password available); B) create a separate test database, which requires superuser credentials not available here; C) Not decided yet. **Choice:** A (written answer in this session, 2026-12-17). The suite and manual `migration:show` run only `SELECT 1`, read `pg_extension` for PostGIS, and read migration state; no schema or data was changed. `migration:show` reports the existing v1 migration `[X] 1 InitialSchema1797004346426` as expected since schema migrations are out of scope.
- **Q4 — Startup behavior when PostgreSQL is unreachable.** Options offered: A) resilient startup with `manualInitialization: true`; the app starts, logs a sanitized warning, `/api/v1/health` returns 503 `{ status: 'degraded', database: 'down' }`, and later checks recover once the database returns (Recommended); B) fail fast at startup when the database is unreachable; C) Not decided yet. **Choice:** A (written answer in this session, 2026-12-17).
- `backend/src/database/data-source.ts` builds a placeholder `DataSource` when `DATABASE_URL` is missing or invalid and defers the validated configuration error to `setOptions()`/`initialize()`. This keeps the existing `seed.spec.ts` unit test (which imports `seed.ts` and therefore `AppDataSource`) runnable without a `DATABASE_URL`, while migration CLI commands and the seed runtime still exit non-zero with the clear configuration error before any connection attempt.

### Follow-ups
- The existing v1 migration `backend/src/database/migrations/1797004346426-InitialSchema.ts`, v1 entities, and seeds remain untouched as out of scope; [TASK-005](TASK-005-initial-schema-entities-and-constraints.md) owns the v2 schema migration and entities and must reconcile or replace the v1 migration before `migration:run` is used against the v2 schema.
- `GET /api/v1/health` 503 responses are logged at `level: "error"` by the existing HTTP logging interceptor; consider logging expected health outages at `warn` level if desired (not required by TASK-004).
- The old v1 `yarn test:e2e` suite remains untouched outside this task's suite; owning feature tasks should update or replace the affected v1 tests, and [TASK-023](TASK-023-test-harness-and-measurement.md) owns the checkpoint E2E harness.
