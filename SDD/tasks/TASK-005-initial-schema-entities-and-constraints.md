# TASK-005: Create the initial PostgreSQL schema, entities, and constraints through versioned migrations

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-004](TASK-004-postgis-typeorm-foundation.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-004](TASK-004-postgis-typeorm-foundation.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-012](../ARCHITECTURE.md#arch-012), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-014](../ARCHITECTURE.md#arch-014), [ARCH-018](../ARCHITECTURE.md#arch-018), [DB-001](../DATABASE.md#db-001), [DB-002](../DATABASE.md#db-002), [DB-003](../DATABASE.md#db-003), [DB-005](../DATABASE.md#db-005), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-008](../DATABASE.md#db-008), [DB-009](../DATABASE.md#db-009), [DB-010](../DATABASE.md#db-010), [DB-011](../DATABASE.md#db-011), [DB-013](../DATABASE.md#db-013), [DB-016](../DATABASE.md#db-016), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018)
- **Touches:** backend/src/database/migrations, backend/src/modules/users/entities, backend/src/modules/categories/entities, backend/src/modules/assets/entities, backend/test/database/migrations
- **Thread:** None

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

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-004](TASK-004-postgis-typeorm-foundation.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-005 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-005 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
