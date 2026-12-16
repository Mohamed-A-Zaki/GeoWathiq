# TASK-004: Connect the backend to local PostgreSQL with PostGIS through TypeORM and migration tooling

- **Status:** Blocked
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-backend-app-foundation-and-security.md)
- **Blocked by:** Dependencies not Done: [TASK-001](TASK-001-backend-app-foundation-and-security.md); clear when each listed dependency is `Done` (see [tasks/README.md ?6](README.md#6-execution-gate)).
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

- Dependencies not Done: [TASK-001](TASK-001-backend-app-foundation-and-security.md); each must become `Done` before this task can start (see [tasks/README.md ?6](README.md#6-execution-gate)).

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
