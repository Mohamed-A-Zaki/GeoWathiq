# TASK-005: The initial migration creates the complete GeoWathiq schema and entities

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/database/migrations/1797004346426-InitialSchema.ts` | Created | Enables `postgis`/`pg_trgm`; creates `user_role`, `asset_status`, `asset_number_seq`, the three tables, FKs, defaults, and all unique/btree/GiST/trigram indexes; reverts them (How steps 1–3, 5) |
| `backend/src/modules/users/entities/user.entity.ts` | Created | `users` entity, `UserRole` enum, UUID v7 `@BeforeInsert`, TypeORM timestamps (How step 4) |
| `backend/src/modules/categories/entities/asset-category.entity.ts` | Created | `asset_categories` entity, UUID v7 `@BeforeInsert`, TypeORM timestamps (How step 4) |
| `backend/src/modules/assets/entities/asset.entity.ts` | Created | `assets` entity, `AssetStatus` enum, GeoJSON point transformer, insert/update-false `asset_number`, UUID v7 `@BeforeInsert`, TypeORM timestamps (How step 4) |
| `backend/package.json` | Modified | Added the `uuidv7` dependency (How step 4) |
| `backend/yarn.lock` | Modified | Lockfile for `uuidv7` |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given an empty database, when the initial migration runs, then the three tables, two enums, sequence, FKs, and all listed indexes exist | `yarn migration:run` executed `InitialSchema1797004346426`; `\d+ users`, `\d+ asset_categories`, `\d+ assets` show both enums, `asset_number_seq` default, both `ON DELETE RESTRICT` FKs, and all eight indexes (`uix_users_email`, `uix_asset_categories_name`, `uix_assets_asset_number`, `ix_assets_category_id`, `ix_assets_status`, `ix_assets_created_by`, `gix_assets_location` GiST, `gin_assets_name_trgm` GIN) | Pass |
| 2 | Given an inserted asset without an asset number, when it is saved, then the database assigns `AST-000001` (then increments) and the API cannot overwrite it | Temporary TypeORM script against the built data source: two saves produced `AST-000001` then `AST-000002`; setting `assetNumber` and saving again left the stored value `AST-000001` | Pass |
| 3 | Given duplicate emails, category names, or asset numbers, when inserted, then the unique constraint rejects the second row | Temporary script created a duplicate email, a duplicate category name, and an explicit duplicate `asset_number`; each raised PostgreSQL `23505` | Pass |
| 4 | Given two geography points 30 metres apart, when `ST_DWithin(location, :point, 50)` is evaluated, then the row is selected; a point 60 metres away is not | `psql`: `ST_DWithin(location, ST_Project(location, 30, radians(90)), 50)` = `true`, `ST_DWithin(location, ST_Project(location, 60, radians(90)), 50)` = `false`; measured distances 30.00 m / 60.00 m | Pass |
| 5 | Given the initial migration is reverted, when the revert completes, then the tables, enums, sequence, and indexes are removed | `yarn migration:revert` succeeded; `to_regclass`/`to_regtype` returned null for all three tables, both enums, and the sequence, and `pg_indexes` returned no matching index; `yarn migration:run` then recreated the schema | Pass |

Extra check: deleting the in-use category or the asset creator was blocked by both FKs (`restrict_violation`), confirming `ON DELETE RESTRICT` ([DB-003](../DATABASE.md#db-003), [DB-010](../DATABASE.md#db-010)).

Commands run:
- `yarn typecheck` → exit 0
- `yarn lint` → exit 0, no findings
- `yarn build` → `Done`
- `yarn migration:run` → `Migration InitialSchema1797004346426 has been executed successfully.`
- `yarn migration:revert` → `Migration InitialSchema1797004346426 has been reverted successfully.`
- `yarn test --runInBand` → 1 suite, 6 tests passed
- `yarn test:e2e --runInBand` → 1 suite, 5 tests passed

### Deviations
- **Foreign keys are plain columns in the asset entity:** `category_id` and `created_by_user_id` are mapped as `uuid` columns rather than `@ManyToOne` relations, so the assets entity does not import another module's entity ([ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-012](../ARCHITECTURE.md#arch-012)). The migration still creates both FKs with `ON DELETE RESTRICT`.
- **Trigram index metadata:** TypeORM's `@Index` cannot express the `gin_trgm_ops` operator class, so `gin_assets_name_trgm` is declared with `{ synchronize: false }` and created explicitly in the migration. `gix_assets_location` is declared with `type: 'gist'`.
- **Verification cleanup:** the temporary verification rows were truncated and `asset_number_seq` restarted at 1, leaving the local database migrated and empty for the seed task.

### Follow-ups
- Because `asset_number` is `insert: false`, a plain `repository.save()` leaves the in-memory `assetNumber` unset; [TASK-021](TASK-021-assets-backend-core.md) should reload the row (or use `RETURNING *`) when it needs to return the generated number.
