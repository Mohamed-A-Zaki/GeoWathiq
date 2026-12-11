# TASK-004: The backend runs against a local PostgreSQL and PostGIS database through TypeORM

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-backend-platform-foundation.md)
- **Blocked by:** None
- **Sources:** [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [ARCH-014](../ARCHITECTURE.md#arch-014), [ARCH-015](../ARCHITECTURE.md#arch-015), [ARCH-027](../ARCHITECTURE.md#arch-027), [DB-001](../DATABASE.md#db-001)
- **Touches:** `backend/src/database/data-source.ts`, `backend/src/database/migrations/`, `backend/src/app.module.ts`, `backend/.env.example`, `backend/package.json`
- **Thread:** None
- **Issue:** [#8](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/8)

## What
The backend connects to a local PostgreSQL database with PostGIS enabled, and TypeORM migrations can be run and reverted from the command line.

**Out of scope:** creating the schema ([TASK-005](TASK-005-initial-schema-and-entities.md)), seed data ([TASK-006](TASK-006-seed-admin-and-categories.md)), and production hosting (deferred by [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md)).

## Why
[TDR-008](../tdrs/TDR-008-postgres-postgis.md) and [TDR-013](../tdrs/TDR-013-typeorm-migrations.md) require PostgreSQL with PostGIS and versioned TypeORM migrations. The current app has no database connection, so no table, seed, or agency query can run.

## How
1. Install PostgreSQL 19 and PostGIS 3.7 natively on the development machine (EDB installer plus StackBuilder; no Docker), create the `geowathiq` role and database, and verify `SELECT postgis_version();` and `CREATE EXTENSION pg_trgm;`.
2. Add `DATABASE_URL`, `JWT_SECRET`, `APP_ORIGINS`, `UPLOADS_DIR`, and the seed variables to `backend/.env.example`; document local values in the app README without committing a real `.env`.
3. Install `@nestjs/typeorm`, `typeorm`, and `pg`; add `backend/src/database/data-source.ts` for the TypeORM CLI and `TypeOrmModule.forRootAsync` in `app.module.ts` using the validated config; set `synchronize: false` and `migrationsRun: false`.
4. Add `migration:run`, `migration:revert`, and `migration:generate` scripts to `backend/package.json`.
5. Start the backend against the empty database, run the migration command, and verify the TypeORM migrations table is created.

## Acceptance criteria
- **Given** a running local PostgreSQL with PostGIS, **When** the backend starts, **Then** the TypeORM connection succeeds and the app reports healthy.
- **Given** an empty database, **When** `migration:run` is executed, **Then** the command completes and records the run in the migrations table.
- **Given** a wrong or missing `DATABASE_URL`, **When** the backend starts, **Then** it fails with a message naming the connection problem rather than silently starting.
- **Given** the database, **When** `SELECT postgis_version();` runs, **Then** it returns a PostGIS 3.x version.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should PostgreSQL and PostGIS run for local development?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Native local installation of PostgreSQL + PostGIS | Yes | Yes |
| B | Docker container with a PostGIS image |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Spec changes
None.
