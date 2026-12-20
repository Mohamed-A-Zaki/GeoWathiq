# TASK-005: Create the initial PostgreSQL schema, entities, and constraints through versioned migrations

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-004](TASK-004-postgis-typeorm-foundation.md)
- **Blocked by:** None
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-012](../ARCHITECTURE.md#arch-012), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-014](../ARCHITECTURE.md#arch-014), [ARCH-018](../ARCHITECTURE.md#arch-018), [DB-001](../DATABASE.md#db-001), [DB-002](../DATABASE.md#db-002), [DB-003](../DATABASE.md#db-003), [DB-005](../DATABASE.md#db-005), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-008](../DATABASE.md#db-008), [DB-009](../DATABASE.md#db-009), [DB-010](../DATABASE.md#db-010), [DB-011](../DATABASE.md#db-011), [DB-013](../DATABASE.md#db-013), [DB-016](../DATABASE.md#db-016), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018)
- **Touches:** backend/src/database/migrations, backend/src/modules/users/entities, backend/src/modules/categories/entities, backend/src/modules/assets/entities, backend/test/database/migrations
- **Thread:** None
- **Issue:** [#111](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/111)

## What

Create the `users`, `asset_categories`, and `assets` schema with native enums, UUID v7 identifiers, soft-delete retention, constraints, and indexes through a versioned migration.

**Out of scope:** Seed data ([TASK-010](TASK-010-bootstrap-and-demo-seeds.md)), module services and controllers ([TASK-009](TASK-009-accounts-administration-backend.md), [TASK-011](TASK-011-categories-backend.md), [TASK-013](TASK-013-assets-core-backend.md)), and dashboard aggregates ([TASK-026](TASK-026-dashboard-aggregates-backend.md)).

## Why

[PRD-013](../prds/PRD-013-asset-core-data-fields.md) to [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), and [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md) define asset fields, statuses, category rules, numbering, dates, and soft-delete retention that DATABASE.md models. [DB-001](../DATABASE.md#db-001) to [DB-018](../DATABASE.md#db-018) fix primary keys, enums, geography location, indexes, and constraints, and [ARCH-012](../ARCHITECTURE.md#arch-012) requires entities to live inside their owning module.

## How

1. Create TypeORM entities in owning module folders: `users/entities/user.entity.ts` (`id` uuid, `name`, `username`, `password_hash`, role enum `user_role`, status enum `account_status` default `active`, `created_at`, `updated_at`), `categories/entities/asset-category.entity.ts`, and `assets/entities/asset.entity.ts` with no email or `must_change_password` columns ([DB-016](../DATABASE.md#db-016), [DB-017](../DATABASE.md#db-017)).
2. Write the migration enabling `postgis` and `pg_trgm` extensions and creating enums `user_role` (`system_admin`, `viewer`), `account_status` (`active`, `inactive`), and `asset_status` (`good`, `needs_maintenance`, `out_of_service` default `good`), the three tables, `geography(Point,4326)` required location, nullable `photo_path` and `deleted_at`, `created_by_user_id` FK to users with `ON DELETE RESTRICT`, category FK `ON DELETE RESTRICT`, and timestamptz defaults in UTC ([DB-005](../DATABASE.md#db-005) to [DB-008](../DATABASE.md#db-008), [DB-010](../DATABASE.md#db-010), [DB-013](../DATABASE.md#db-013), [DB-018](../DATABASE.md#db-018)).
3. Add the `asset_number_seq` sequence and `asset_number` column default `'AST-' || lpad(nextval('asset_number_seq')::text, 6, '0')` with unique index `uix_assets_asset_number` ([DB-002](../DATABASE.md#db-002)); set `name_search` stored generated/maintained column for normalized name search without altering `name` ([DB-011](../DATABASE.md#db-011)).
4. Create all named indexes from DATABASE.md: `uix_users_username_lower` on `lower(username)`, `uix_asset_categories_name_ar`, `uix_asset_categories_name_en_lower` on `lower(trim(name_en))`, `ix_assets_category_id`, partial `ix_assets_status` and `ix_assets_created_at` where `deleted_at IS NULL`, `ix_assets_created_by`, partial GiST `gix_assets_location` where `deleted_at IS NULL`, and partial GIN trigram indexes on `name_search` and `asset_number` ([DB-009](../DATABASE.md#db-009) to [DB-011](../DATABASE.md#db-011)).
5. Verify migration revert drops only objects created by the migration; test a second `migration:run` is a no-op and entity metadata matches the migrated schema.
6. Add database integration tests for UUID v7 app generation, sequence/asset-number format and uniqueness, enum defaults, case-insensitive/trimmed unique violations, FK RESTRICT, geography point storage, soft-deleted row retention, and presence of GiST, GIN, functional, and partial indexes.

## Acceptance criteria

- **Given** a fresh local database, **When** `migration:run` executes, **Then** PostGIS, `pg_trgm`, tables, enums, sequences, constraints, and all DATABASE.md indexes exist.
- **Given** migrations already applied, **When** `migration:run` executes again, **Then** no schema change occurs and exit code is 0.
- **Given** existing accounts or categories, **When** inserting a duplicate `lower(username)`, a duplicate trimmed Arabic category name, or a duplicate `lower(trim(name_en))`, **Then** the database rejects it with a unique violation.
- **Given** a new asset without an explicit number, **When** inserted, **Then** `asset_number` is generated as `AST-` plus a zero-padded sequence value and is immutable on update.
- **Given** an asset soft-deleted by setting `deleted_at`, **When** inspecting rows, **Then** the row and its `photo_path` remain; deleting its category row is rejected by the foreign key.
- **Given** a location point, **When** stored, **Then** it is a PostGIS `geography(Point,4326)` value and the partial GiST index exists.
- **Given** the migrations after tests, **When** `migration:revert` runs once, **Then** the migration's objects are removed cleanly; all integration tests, type-check, and lint pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-005 be executed as planned in the approved Engineering Planning package?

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
| backend/src/modules/users/entities/user.entity.ts | Modified | v2 `User` entity: `username`, `status` (`account_status`, default `active`), functional case-insensitive username index metadata, no `email` or `must_change_password` (How 1; [DB-009](../DATABASE.md#db-009), [DB-016](../DATABASE.md#db-016), [DB-017](../DATABASE.md#db-017)). |
| backend/src/modules/categories/entities/asset-category.entity.ts | Modified | v2 `AssetCategory` entity: required `name_ar` and `name_en`, optional `description`, Arabic and functional English uniqueness index metadata (How 1; [DB-009](../DATABASE.md#db-009), [DB-017](../DATABASE.md#db-017)). |
| backend/src/modules/assets/entities/asset.entity.ts | Modified | v2 `Asset` entity: nullable `photo_path`, `name_search`, `deleted_at`, `geography(Point,4326)` location transformer, database-defaulted `asset_number`, and all named index metadata including partial GiST/GIN indexes (How 1, 3, 4; [DB-002](../DATABASE.md#db-002), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-011](../DATABASE.md#db-011), [DB-013](../DATABASE.md#db-013), [DB-018](../DATABASE.md#db-018)). |
| backend/src/database/migrations/1797498845268-InitialSchema.ts | Created | v2 initial migration: PostGIS and `pg_trgm` extensions, three enums, `asset_number_seq`, three tables, defaults, RESTRICT foreign keys, and all eleven named indexes with a clean `down` (How 2-4). |
| backend/src/database/migrations/1797004346426-InitialSchema.ts | Deleted | v1 initial migration replaced by the v2 migration per Q2. |
| backend/test/database/migrations/initial-schema.e2e-spec.ts | Created | Database integration suite covering fresh migration, idempotent rerun, entity metadata alignment, UUID v7, enum defaults, asset numbering/immutability, unique violations, foreign key RESTRICT, geography storage, soft-delete retention, and clean revert (How 5-6). |
| backend/test/database/migration-cli.e2e-spec.ts | Modified | Updated the `migration:show` expectation to the v2 migration name and optional numeric prefix (Q2 adjacent edit; How 5). |
| backend/src/modules/{auth,users,categories,assets,dashboard}/** (v1 non-entity files) | Deleted | Removed conflicting v1 services, controllers, modules, DTOs, guards, query/type helpers, and affected unit specs per Q1; owning v2 tasks recreate them. |
| backend/src/common/decorators/allow-during-must-change.decorator.ts, backend/src/common/guards/must-change-password.guard.ts | Deleted | Removed v1 forced-password-change guard/decorator that conflicts with v2 accounts per Q1. |
| backend/src/database/seeds/{demo-data,placeholder-photo,seed}.ts and their specs | Deleted | Removed v1 seed fixtures/specs that reference removed v1 columns and modules per Q1; [TASK-010](TASK-010-bootstrap-and-demo-seeds.md) owns v2 seeds. |
| backend/test/{asset-photos,assets,auth,categories,dashboard,guards,users}.e2e-spec.ts, backend/test/fixtures/photos.ts | Deleted | Removed v1 end-to-end tests and fixtures that target the removed v1 API and schema per Q1; owning tasks add v2 tests. |

`backend/src/modules/storage/**` was retained because it does not conflict with the v2 entities; no changes remain in that folder.

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a fresh local database, When `migration:run` executes, Then PostGIS, `pg_trgm`, tables, enums, sequences, constraints, and all DATABASE.md indexes exist. | `initial-schema.e2e-spec.ts > fresh migration > enables PostGIS and pg_trgm, creates the three tables, enums, sequence, constraints, and every named index`; manual fresh database `geowathiq_migration_check` + reset local `geowathiq`: psql showed `pg_trgm,postgis`, tables `asset_categories,assets,users`, and 11 named indexes. | Pass |
| 2 | Given migrations already applied, When `migration:run` executes again, Then no schema change occurs and exit code is 0. | `initial-schema.e2e-spec.ts > fresh migration > records the migration once and makes a second migration:run a no-op` (full schema snapshot unchanged); manual second `yarn migration:run` against migrated local `geowathiq` exited 0 with `No migrations are pending` and unchanged schema hash (`f97fcd1955b9d8af17d88f4bf6a3026d`). | Pass |
| 3 | Given existing accounts or categories, When inserting a duplicate `lower(username)`, a duplicate trimmed Arabic category name, or a duplicate `lower(trim(name_en))`, Then the database rejects it with a unique violation. | `initial-schema.e2e-spec.ts > entity behavior and constraints > rejects case-insensitive duplicate usernames and locally stored username casing`; `... > rejects duplicate Arabic category names and case/trim duplicates of English names` (asserts `23505` on `uix_users_username_lower`, `uix_asset_categories_name_ar`, `uix_asset_categories_name_en_lower`). | Pass |
| 4 | Given a new asset without an explicit number, When inserted, Then `asset_number` is generated as `AST-` plus a zero-padded sequence value and is immutable on update. | `initial-schema.e2e-spec.ts > entity behavior and constraints > generates zero-padded unique asset numbers from the sequence and keeps them immutable on update` (`AST-000001`, `AST-000002`, explicit entity number ignored, update to `AST-999999` ignored, duplicate `AST-000001` rejected with `23505` on `uix_assets_asset_number`); enum-defaults test also checks `/^AST-\d{6,}$/`. | Pass |
| 5 | Given an asset soft-deleted by setting `deleted_at`, When inspecting rows, Then the row and its `photo_path` remain; deleting its category row is rejected by the foreign key. | `initial-schema.e2e-spec.ts > entity behavior and constraints > retains soft-deleted assets with their photo_path and blocks deleting referenced categories and creators` (row and `photo_path` retained; category and creator deletes rejected with `23001` on `fk_assets_category` and `fk_assets_created_by`). | Pass |
| 6 | Given a location point, When stored, Then it is a PostGIS `geography(Point,4326)` value and the partial GiST index exists. | `initial-schema.e2e-spec.ts > fresh migration > enables PostGIS and pg_trgm, creates the three tables, enums, sequence, constraints, and every named index` (`geography(Point,4326)`, `gix_assets_location` method `gist` with `deleted_at IS NULL` predicate); `... > stores required geography points and rejects a missing location` (`ST_GeometryType` = `ST_Point`, SRID 4326, coordinates match, null location rejected with `23502`). | Pass |
| 7 | Given the migrations after tests, When `migration:revert` runs once, Then the migration's objects are removed cleanly; all integration tests, type-check, and lint pass. | `initial-schema.e2e-spec.ts > migration revert > removes only the objects created by the migration in one revert` (tables, sequence, enums, named indexes, and migration row removed; unrelated `revert_sentinel` row and shared extensions preserved); manual `yarn migration:revert` against fresh database removed the v2 objects cleanly; commands below all exited 0. | Pass |

Additional How-step checks covered by the suite: entity metadata alignment with all migrated columns/defaults/indexes (`keeps entity metadata aligned with the migrated schema`), UUID v7 application generation for all three entities (`generates UUID v7 identifiers in the application on insert`), and enum defaults/invalid enum rejection (`applies enum defaults active and good and rejects invalid enum values`).

Commands run: `yarn typecheck` exit 0; `yarn lint` exit 0; `yarn format:check` exit 0; `yarn build` exit 0; `yarn test --runInBand` 5 suites / 110 tests passed; `yarn test:common` 3 suites / 31 tests passed; `TEST_DATABASE_URL=<local geowathiq_test URL> yarn test:database` 5 suites / 26 tests passed; `yarn migration:show` against local `geowathiq` printed `[X] 2 InitialSchema1797498845268`.

[TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) quality matrix: changed scope **Schema, migration, or data-access change**. During editing: affected Jest database integration tests against local PostgreSQL/PostGIS, type-check, and lint -> Pass. Before `Done`: affected backend unit/API tests, PostgreSQL/PostGIS database integration tests, strict type-check, and lint/format -> Pass (results above). Checkpoint suites (cross-browser E2E and performance measurement) are reserved for feature/wave/pre-delivery checkpoints and are not run at task level.

### Deviations
- **Q1 - Conflicting v1 backend code.** v1 services, controllers, DTOs, guards, seeds, and tests targeted removed v1 columns and modules (`email`, `must_change_password`, single category name, non-soft-delete assets). Options offered: A) remove conflicting v1 files and let owning v2 tasks recreate them (Recommended); B) keep and adapt them inside this task; C) Not decided yet. **Choice:** A (written answer in this session, 2026-12-17). Removed the conflicting v1 modules, guard/decorator, seeds, and affected tests; `backend/src/modules/storage/**` was kept because it is compatible.
- **Q2 - v1 migration replacement.** Options offered: A) create a new timestamped v2 migration and delete v1 `1797004346426-InitialSchema.ts` (Recommended); B) edit the v1 migration in place; C) Not decided yet. **Choice:** A (written answer in this session, 2026-12-17). Also applied the small adjacent edit to `backend/test/database/migration-cli.e2e-spec.ts` needed by the migration name change.
- **Q3 - Fresh database verification.** The local `geowathiq` database still held the v1 schema and data, and the `geowathiq` role lacks `CREATEDB`/superuser. Options offered: A) reset local `geowathiq` with superuser credentials (destroying v1 data) and use a separate `geowathiq_test` database for integration tests (Recommended); B) verify only against a temporary superuser database; C) Not decided yet. **Choice:** A (written answer in this session, 2026-12-17). The local `geowathiq` database was recreated owned by `geowathiq` and migrated with `InitialSchema1797498845268`; `geowathiq_test` was created owned by `geowathiq` with PostGIS installed for the database suite. The temporary `geowathiq_migration_check` database was also used for fresh-run/revert verification and then dropped.
- **Implementation note - `name_search`:** [DB-011](../DATABASE.md#db-011) specifies stored normalized search text maintained by the application without changing displayed values, so `name_search` is a plain `text NOT NULL` column with the partial GIN trigram index rather than a database-generated expression. Normalization and write-path maintenance remain for [TASK-013](TASK-013-assets-core-backend.md) and [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md).
- **Implementation note - extensions on revert:** `up` creates `postgis` and `pg_trgm` with `IF NOT EXISTS`; `down` removes only the migration's tables, enums, sequence, and named indexes and leaves the shared database-level extensions installed, verified with a sentinel table surviving revert.

### Follow-ups
- Owning v2 tasks must recreate backend modules/services/controllers/DTOs/tests removed under Q1: [TASK-002](TASK-002-auth-and-session-backend.md) (auth), [TASK-009](TASK-009-accounts-administration-backend.md) (users), [TASK-011](TASK-011-categories-backend.md) (categories), [TASK-013](TASK-013-assets-core-backend.md) / [TASK-014](TASK-014-nearby-warning-backend.md) / [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md) (assets and queries), [TASK-026](TASK-026-dashboard-aggregates-backend.md) (dashboard), and [TASK-010](TASK-010-bootstrap-and-demo-seeds.md) (seeds/tests).
- `name_search` Arabic/English normalization and maintenance on asset create/update belong to [TASK-013](TASK-013-assets-core-backend.md) / [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md).
- [TASK-002](TASK-002-auth-and-session-backend.md) now has all dependencies `Done`; it was re-checked and promoted from `Blocked` to `Ready` in the same session.
