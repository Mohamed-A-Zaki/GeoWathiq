# TASK-004: The backend runs against a local PostgreSQL and PostGIS database through TypeORM

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/database/data-source.ts` | Created | Shared TypeORM options and the `AppDataSource` used by the migration CLI (How step 3) |
| `backend/src/database/migrations/` | Created | Migrations folder with `.gitkeep`, ready for [TASK-005](TASK-005-initial-schema-and-entities.md) ([ARCH-014](../ARCHITECTURE.md#arch-014)) |
| `backend/src/app.module.ts` | Modified | `TypeOrmModule.forRootAsync` using the validated `app.databaseUrl`; `synchronize` and `migrationsRun` disabled (How step 3) |
| `backend/package.json` | Modified | Added `@nestjs/typeorm`, `typeorm`, `pg`; `migration:run`, `migration:revert`, `migration:generate`, and `typeorm` scripts; e2e loads `.env` (How steps 3–4) |
| `backend/.env.example` | Created | `DATABASE_URL`, `JWT_SECRET`, `APP_ORIGINS`, `UPLOADS_DIR`, and seed variables, with placeholder values (How step 2) |
| `backend/README.md` | Modified | Local configuration and native PostgreSQL/PostGIS setup plus migration commands (How steps 1–2) |
| `backend/yarn.lock` | Modified | Lockfile for the new dependencies |
| `backend/.env` | Created (ignored) | Local values for this machine; not committed |
| Local PostgreSQL | Environment | Role `geowathiq`, database `geowathiq`, extensions `postgis` 3.7 and `pg_trgm` (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a running local PostgreSQL with PostGIS, when the backend starts, then the TypeORM connection succeeds and the app reports healthy | `node dist/main.js` on port 3457: `TypeOrmCoreModule dependencies initialized` and `Nest application successfully started`; `GET /api/v1/health` → 200 `{"status":"ok"}` | Pass |
| 2 | Given an empty database, when `migration:run` is executed, then the command completes and records the run in the migrations table | `yarn migration:run` created `public.migrations` and reported `No migrations are pending`; `SELECT to_regclass('public.migrations'), count(*) FROM migrations` → `migrations|0` (no migration files exist yet; the first recorded run is [TASK-005](TASK-005-initial-schema-and-entities.md)'s initial migration) | Pass |
| 3 | Given a wrong or missing `DATABASE_URL`, when the backend starts, then it fails with a message naming the connection problem rather than silently starting | Wrong URL (`127.0.0.1:5999`): exit 1, `ERROR [TypeOrmModule] Unable to connect to the database` and `connect ECONNREFUSED 127.0.0.1:5999`. Missing env (run outside the project, so no `.env`): exit 1, `Missing required environment variable(s): DATABASE_URL, JWT_SECRET, APP_ORIGINS, UPLOADS_DIR` | Pass |
| 4 | Given the database, when `SELECT postgis_version();` runs, then it returns a PostGIS 3.x version | `psql -U geowathiq -d geowathiq -c "SELECT postgis_version();"` → `3.7 USE_GEOS=1 USE_PROJ=1 USE_STATS=1` | Pass |

Commands run:
- `yarn typecheck` → exit 0
- `yarn lint` → exit 0, no findings
- `yarn build` → `Done`
- `yarn test --runInBand` → 1 suite, 6 tests passed
- `yarn test:e2e --runInBand` → 1 suite, 5 tests passed (connected to the local `geowathiq` database)
- `yarn migration:run` → migrations table created, `No migrations are pending`
- `yarn migration:revert` → `No migrations were found in the database. Nothing to revert!` (script works)
- `node dist/main.js` on port 3457 with the valid `.env` → health 200
- `node dist/main.js` with a wrong URL / missing env → exit 1 with the connection or missing-variable message

### Deviations
- **Fail-fast connection retries:** `TypeOrmModule.forRootAsync` sets `retryAttempts: 1` so a bad `DATABASE_URL` fails immediately with the driver error instead of retrying ten times. This supports acceptance criterion 3 and matches the fail-fast behavior of [TASK-002](TASK-002-backend-platform-foundation.md).
- **E2E database:** per the user's choice, the e2e suite now runs against the local `geowathiq` database. `test:e2e` loads `backend/.env` before Jest, so `backend/test/env.setup.ts` keeps its existing placeholder as a fallback. `backend/test/` and the fallback URL were left unchanged.
- **Local credentials:** the `geowathiq` role was created with a generated local development password; it lives only in the gitignored `backend/.env`, never in a tracked file.
- **Acceptance criterion 2 wording:** no migration files exist until [TASK-005](TASK-005-initial-schema-and-entities.md), so this run created the migrations table but had no run to record. The first applied migration will be recorded when [TASK-005](TASK-005-initial-schema-and-entities.md)'s initial migration runs.

### Follow-ups
- [TASK-005](TASK-005-initial-schema-and-entities.md) adds the first migration (extensions and schema); re-running `migration:run` then records the first row in `migrations`.
- [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) should give tests a dedicated database/`.env.test` instead of reusing the development `.env`, and remove the placeholder `geowathiq_test` fallback from `backend/test/env.setup.ts`.
- `UPLOADS_DIR=./uploads` is relative to the backend working directory; [TASK-022](TASK-022-asset-photo-storage.md) owns the uploads directory and its `.gitignore` entry.
