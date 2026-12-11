# TASK-005: The initial migration creates the complete GeoWathiq schema and entities

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-004](TASK-004-local-postgres-postgis-and-typeorm.md)
- **Blocked by:** None
- **Sources:** [DB-001](../DATABASE.md#db-001), [DB-002](../DATABASE.md#db-002), [DB-003](../DATABASE.md#db-003), [DB-004](../DATABASE.md#db-004), [DB-005](../DATABASE.md#db-005), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-008](../DATABASE.md#db-008), [DB-009](../DATABASE.md#db-009), [DB-010](../DATABASE.md#db-010), [DB-011](../DATABASE.md#db-011), [DB-012](../DATABASE.md#db-012), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [ARCH-012](../ARCHITECTURE.md#arch-012), [ARCH-014](../ARCHITECTURE.md#arch-014), [ARCH-018](../ARCHITECTURE.md#arch-018)
- **Touches:** `backend/src/database/migrations/`, `backend/src/modules/users/entities/`, `backend/src/modules/categories/entities/`, `backend/src/modules/assets/entities/`
- **Thread:** None
- **Issue:** [#9](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/9)

## What
One migration creates the three tables, two enums, sequence, foreign keys, defaults, and indexes defined in [SDD/DATABASE.md](../DATABASE.md), with matching TypeORM entities.

**Out of scope:** seed rows ([TASK-006](TASK-006-seed-admin-and-categories.md)), API modules (later tasks), and any schema change not in [SDD/DATABASE.md](../DATABASE.md).

## Why
[TDR-013](../tdrs/TDR-013-typeorm-migrations.md) requires the schema to be reproducible from migrations, and [ARCH-012](../ARCHITECTURE.md#arch-012) / [ARCH-014](../ARCHITECTURE.md#arch-014) place entities per module and migrations in the database folder. Every data task depends on these tables and constraints being exact.

## How
1. Create the migration `backend/src/database/migrations/<timestamp>-InitialSchema.ts` with `CREATE EXTENSION IF NOT EXISTS postgis;` and `CREATE EXTENSION IF NOT EXISTS pg_trgm;`.
2. Create native enum types `user_role` (`system_admin`, `viewer`) and `asset_status` (`good`, `needs_maintenance`, `out_of_service`), the `asset_number_seq` sequence, and the `users`, `asset_categories`, `assets` tables exactly as specified ([DB-001](../DATABASE.md#db-001)–[DB-012](../DATABASE.md#db-012)).
3. Add the asset number default `'AST-' || lpad(nextval('asset_number_seq')::text, 6, '0')`, the location `geography(Point,4326)` column, timestamps with `now()` defaults, FKs with the specified `ON DELETE` actions, and all unique, btree, GiST, and trigram indexes.
4. Add entities: `backend/src/modules/users/entities/user.entity.ts`, `backend/src/modules/categories/entities/asset-category.entity.ts`, and `backend/src/modules/assets/entities/asset.entity.ts`; generate UUID v7 IDs in `@BeforeInsert` with the `uuidv7` package; mark `asset_number` as insert/update false; map `location` with a transformer to a GeoJSON point; mark `created_at`/`updated_at` with TypeORM column decorators.
5. Run `migration:run` from an empty database, inspect `\d+ assets`, `\d+ users`, and `\d+ asset_categories`, and confirm `migration:revert` removes the schema.

## Acceptance criteria
- **Given** an empty database, **When** the initial migration runs, **Then** the three tables, two enums, sequence, FKs, and all listed indexes exist.
- **Given** an inserted asset without an asset number, **When** it is saved, **Then** the database assigns `AST-000001` (then increments) and the API cannot overwrite it.
- **Given** duplicate emails, category names, or asset numbers, **When** inserted, **Then** the unique constraint rejects the second row.
- **Given** two geography points 30 metres apart, **When** `ST_DWithin(location, :point, 50)` is evaluated, **Then** the row is selected; a point 60 metres away is not.
- **Given** the initial migration is reverted, **When** the revert completes, **Then** the tables, enums, sequence, and indexes are removed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
