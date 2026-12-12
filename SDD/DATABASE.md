# Database Design

## Purpose and inputs
This file defines the data model for GeoWathiq (جيو واثق): the tables, fields, keys, relationships, constraints, indexes, and where each product rule is enforced. It is derived from the approved PRDs ([prds/README.md](prds/README.md)) and TDRs ([tdrs/README.md](tdrs/README.md)); the most relevant are listed inline below.

## Database at a glance
- **Type and engine:** relational, PostgreSQL with the **PostGIS** extension ([TDR-008](tdrs/TDR-008-postgres-postgis.md)).
- **ORM / migrations:** TypeORM entities + migrations ([TDR-013](tdrs/TDR-013-typeorm-migrations.md)).
- **Key conventions:** UUID v7 primary keys [[DB-001](#db-001)]; `timestamptz` in UTC [[DB-008](#db-008)]; no soft delete — hard delete [[DB-007](#db-007)]; native PostgreSQL enums [[DB-005](#db-005)].
- **Number of tables:** 3 (`users`, `asset_categories`, `assets`) + 2 enum types (`user_role`, `asset_status`) + 1 sequence (`asset_number_seq`). No session table (stateless JWT, [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md)).

## Data model diagram

### Relational: Entity Relationship Diagram
```mermaid
erDiagram
    users ||--o{ assets : creates
    asset_categories ||--o{ assets : classifies

    users {
        uuid id PK
        text name
        text email UK
        text password_hash
        user_role role
        boolean must_change_password
        timestamptz created_at
        timestamptz updated_at
    }

    asset_categories {
        uuid id PK
        text name UK
        text description
        timestamptz created_at
        timestamptz updated_at
    }

    assets {
        uuid id PK
        text asset_number UK
        text name
        uuid category_id FK
        asset_status status
        geography location
        text photo_path
        text notes
        uuid created_by_user_id FK
        timestamptz created_at
        timestamptz updated_at
    }
```
Legend: `||--o{` one-to-many. A category has zero or more assets and each asset has exactly one category. A user creates zero or more assets and each asset has exactly one creator.

## Entities and relationships
| Entity | Purpose | PRD sources |
|---|---|---|
| `users` | System accounts (System Admin / Viewer) that sign in and own actions | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-006](prds/PRD-006-login-identifier-and-authentication.md), [PRD-011](prds/PRD-011-admin-created-initial-password.md), [PRD-012](prds/PRD-012-account-core-fields.md), [PRD-032](prds/PRD-032-account-deletion-creator-protection.md) |
| `asset_categories` | Grouping of assets (light poles, trees, guide signs, …) | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-asset-category-fields-and-uniqueness.md) |
| `assets` | Field assets with identity, condition, location, and photo | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-018](prds/PRD-018-asset-deletion.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md) |

| Relationship | Cardinality | Implemented as | Delete behavior | PRD / rule |
|---|---|---|---|---|
| `asset_categories` → `assets` | 1 → 0..N | FK `assets.category_id` | `ON DELETE RESTRICT` — a category in use cannot be deleted | [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md) [[DB-010](#db-010)] |
| `users` → `assets` (creator) | 1 → 0..N | FK `assets.created_by_user_id` | `ON DELETE RESTRICT` — a user who created an asset cannot be deleted | [PRD-032](prds/PRD-032-account-deletion-creator-protection.md) [[DB-003](#db-003)] |

## Tables / collections

### `users` [DB-005]
Purpose: system accounts. PRD sources: [PRD-012](prds/PRD-012-account-core-fields.md), [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-006](prds/PRD-006-login-identifier-and-authentication.md), [PRD-011](prds/PRD-011-admin-created-initial-password.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [[DB-001](#db-001)] |
| `name` | text | No |  |  | Account name ([PRD-012](prds/PRD-012-account-core-fields.md)) |
| `email` | text | No | UNIQUE |  | Stored lowercased; unique sign-in identifier ([PRD-006](prds/PRD-006-login-identifier-and-authentication.md)) |
| `password_hash` | text | No |  |  | Argon2id hash only, never plain text ([TDR-018](tdrs/TDR-018-password-hashing-argon2id.md), [PRD-011](prds/PRD-011-admin-created-initial-password.md)) |
| `role` | `user_role` | No | enum |  | Exactly one role ([PRD-001](prds/PRD-001-user-roles-and-permissions.md)) |
| `must_change_password` | boolean | No |  | `false` | Set true for the seeded initial admin so it must change its password at first sign-in [[DB-004](#db-004)] |
| `created_at` | timestamptz | No |  | `now()` | Creation time ([PRD-012](prds/PRD-012-account-core-fields.md)) [[DB-008](#db-008)] |
| `updated_at` | timestamptz | No |  | `now()` | Maintained on update [[DB-008](#db-008)] |

Indexes:
- `uix_users_email`: UNIQUE(`email`) — enforces unique email ([PRD-006](prds/PRD-006-login-identifier-and-authentication.md)).

### `asset_categories` [DB-005]
Purpose: asset categories. PRD sources: [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-asset-category-fields-and-uniqueness.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [[DB-001](#db-001)] |
| `name` | text | No | UNIQUE |  | Required, unique category name ([PRD-016](prds/PRD-016-asset-category-fields-and-uniqueness.md)) |
| `description` | text | Yes |  |  | Optional description ([PRD-016](prds/PRD-016-asset-category-fields-and-uniqueness.md)) |
| `created_at` | timestamptz | No |  | `now()` | [[DB-008](#db-008)] |
| `updated_at` | timestamptz | No |  | `now()` | [[DB-008](#db-008)] |

Indexes:
- `uix_asset_categories_name`: UNIQUE(`name`) — enforces unique category name ([PRD-016](prds/PRD-016-asset-category-fields-and-uniqueness.md)).

### `assets` [DB-005]
Purpose: field assets. PRD sources: [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-018](prds/PRD-018-asset-deletion.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [[DB-001](#db-001)] |
| `asset_number` | text | No | UNIQUE | `'AST-' || lpad(nextval('asset_number_seq')::text, 6, '0')` | Auto-generated, unique, read-only; prefix `AST-` ([PRD-017](prds/PRD-017-asset-number-generation.md)) [[DB-002](#db-002)] |
| `name` | text | No |  |  | Asset name ([PRD-013](prds/PRD-013-asset-core-data-fields.md)) |
| `category_id` | uuid | No | FK → `asset_categories(id)` ON DELETE RESTRICT |  | Exactly one category ([PRD-015](prds/PRD-015-asset-category-management.md)) [[DB-010](#db-010)] |
| `status` | `asset_status` | No | enum | `'good'` | One of three statuses ([PRD-014](prds/PRD-014-asset-statuses.md)) [[DB-005](#db-005)] |
| `location` | geography(Point,4326) | No |  |  | Required geographic point; metre-based distance ([PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md)) [[DB-006](#db-006)] |
| `photo_path` | text | No |  |  | Relative path of the single required photo on local disk ([PRD-020](prds/PRD-020-asset-photo.md)) ([TDR-016](tdrs/TDR-016-photo-storage-local-disk.md)); old file removed on replace/delete [[DB-013](#db-013)] |
| `notes` | text | Yes |  |  | Optional free text ([PRD-013](prds/PRD-013-asset-core-data-fields.md)) |
| `created_by_user_id` | uuid | No | FK → `users(id)` ON DELETE RESTRICT |  | Creator; blocks deleting creators ([PRD-032](prds/PRD-032-account-deletion-creator-protection.md)) [[DB-003](#db-003)] |
| `created_at` | timestamptz | No |  | `now()` | Serves as the registration date ([PRD-023](prds/PRD-023-asset-registration-date.md)) [[DB-008](#db-008)] |
| `updated_at` | timestamptz | No |  | `now()` | [[DB-008](#db-008)] |

Indexes:
- `uix_assets_asset_number`: UNIQUE(`asset_number`) — unique asset number ([PRD-017](prds/PRD-017-asset-number-generation.md)).
- `ix_assets_category_id`: btree(`category_id`) — filter by category ([PRD-022](prds/PRD-022-asset-search-and-filtering.md)).
- `ix_assets_status`: btree(`status`) — filter by status and dashboard counts ([PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-029](prds/PRD-029-dashboard-indicators.md)).
- `ix_assets_created_by`: btree(`created_by_user_id`) — creator guard checks and FK performance ([PRD-032](prds/PRD-032-account-deletion-creator-protection.md)).
- `gix_assets_location`: GiST(`location`) — proximity query within 50 m ([PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md)) and map bounds ([PRD-024](prds/PRD-024-map-assets-by-status.md)).
- `gin_assets_name_trgm`: GIN(`name gin_trgm_ops`) — partial-name search ([PRD-022](prds/PRD-022-asset-search-and-filtering.md)).

## Enumerations and lookup values
| Name | Allowed values | Allowed transitions | PRD source |
|---|---|---|---|
| `user_role` | `system_admin`, `viewer` | None (fixed set; a user has exactly one role, which an admin may edit) | [PRD-001](prds/PRD-001-user-roles-and-permissions.md) |
| `asset_status` | `good`, `needs_maintenance`, `out_of_service` | Any value to any other; new asset defaults to `good`; only System Admin changes it | [PRD-014](prds/PRD-014-asset-statuses.md) |

## Business rules and where they are enforced
| Rule (from PRD) | Enforced by | Mechanism | Decision ID |
|---|---|---|---|
| Exactly two roles; one role per user ([PRD-001](prds/PRD-001-user-roles-and-permissions.md)) | DB + application | `user_role` enum; authorization guards in the backend | [[DB-005](#db-005)] |
| Unique email per account ([PRD-006](prds/PRD-006-login-identifier-and-authentication.md), [PRD-012](prds/PRD-012-account-core-fields.md)) | DB | UNIQUE index on `users.email` | [[DB-009](#db-009)] |
| Passwords never stored/shown in plain text ([PRD-011](prds/PRD-011-admin-created-initial-password.md)) | Application + DB | Only `password_hash` (Argon2id) is stored; API never returns it | [[DB-005](#db-005)] |
| At least one active System Admin ([PRD-009](prds/PRD-009-minimum-one-active-admin.md)) | Application | Deletion/edit in a transaction that re-checks the admin count (row lock) | — |
| Auto-generated, unique, read-only asset number ([PRD-017](prds/PRD-017-asset-number-generation.md)) | DB | `asset_number_seq` sequence + default expression + UNIQUE index | [[DB-002](#db-002)] |
| Unique category name ([PRD-016](prds/PRD-016-asset-category-fields-and-uniqueness.md)) | DB | UNIQUE index on `asset_categories.name` | [[DB-009](#db-009)] |
| A category with assets cannot be deleted ([PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md)) | DB | FK `category_id` ON DELETE RESTRICT | [[DB-010](#db-010)] |
| A user who created assets cannot be deleted ([PRD-032](prds/PRD-032-account-deletion-creator-protection.md)) | DB + application | FK `created_by_user_id` ON DELETE RESTRICT; app returns a clear message | [[DB-003](#db-003)] |
| An asset has exactly one of three statuses ([PRD-014](prds/PRD-014-asset-statuses.md)) | DB | `asset_status` enum, NOT NULL, default `good` | [[DB-005](#db-005)] |
| Location is required ([PRD-021](prds/PRD-021-asset-location-requirement.md)) and used for 50 m proximity ([PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md)) | DB | `location` NOT NULL geography point + GiST index + `ST_DWithin` (metres) | [[DB-006](#db-006)] |
| Exactly one required photo ([PRD-020](prds/PRD-020-asset-photo.md)) | DB + application | Single NOT NULL `photo_path` column (no separate photo rows) | — |
| Photo file follows the asset on replace/delete | Application | Storage abstraction writes the new file before the row update, then removes the previous file; asset delete removes the file after the row delete [[DB-013](#db-013)] | [[DB-013](#db-013)] |
| Deleting an asset is permanent ([PRD-018](prds/PRD-018-asset-deletion.md)) | Application | Physical `DELETE`; no archive/tombstone columns | [[DB-007](#db-007)] |
| Dashboard counts: total, by category, by status, include out-of-service, show zeros ([PRD-029](prds/PRD-029-dashboard-indicators.md)/030/031) | Application | Aggregate queries (`COUNT`, `GROUP BY`) over `assets`; zero rows for empty groups computed in the query, not stored | — |
| Search by number/name/category; filter by category/status ([PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md)) | DB | Indexes: `uix_assets_asset_number`, `gin_assets_name_trgm`, `ix_assets_category_id`, `ix_assets_status` + join to category | [[DB-011](#db-011)] |

## Conventions
- **IDs** [[DB-001](#db-001)]: UUID v7, generated by the application before insert; column type `uuid`.
- **Naming:** `snake_case` for tables and columns; singular/plural per table names above. Align with `SDD/ARCHITECTURE.md` once it exists.
- **Timestamps** [[DB-008](#db-008)]: `timestamptz` stored in UTC; `created_at` defaults to `now()`; `updated_at` refreshed on update. `assets.created_at` is the registration date ([PRD-023](prds/PRD-023-asset-registration-date.md)).
- **Money:** not applicable (no monetary values in this product).
- **Soft delete** [[DB-007](#db-007)]: not used; deletes are permanent (assets per [PRD-018](prds/PRD-018-asset-deletion.md), eligible accounts per [PRD-032](prds/PRD-032-account-deletion-creator-protection.md)).
- **Nullability:** `NOT NULL` unless a field is explicitly optional (`description`, `notes`).
- **Enums** [[DB-005](#db-005)]: native PostgreSQL enum types (`user_role`, `asset_status`).
- **Email** [[DB-009](#db-009)]: stored lowercased; uniqueness enforced by the database.

## Indexes and main queries
| Query / access pattern (from PRDs) | Index or key that serves it | Table |
|---|---|---|
| Find an asset by asset number ([PRD-022](prds/PRD-022-asset-search-and-filtering.md)) | `uix_assets_asset_number` (unique) | `assets` |
| Partial search by asset name ([PRD-022](prds/PRD-022-asset-search-and-filtering.md)) | `gin_assets_name_trgm` (pg_trgm GIN) | `assets` |
| Filter assets by category ([PRD-022](prds/PRD-022-asset-search-and-filtering.md)) | `ix_assets_category_id` + join on `asset_categories` | `assets` |
| Filter assets by status / dashboard by status ([PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-029](prds/PRD-029-dashboard-indicators.md)) | `ix_assets_status` | `assets` |
| Show all assets on the map / map bounds ([PRD-024](prds/PRD-024-map-assets-by-status.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md)) | `gix_assets_location` (GiST) | `assets` |
| Nearby-asset check within 50 m ([PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md)) | `gix_assets_location` with `ST_DWithin(location, :point, 50)` | `assets` |
| Dashboard total and counts by category ([PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md)) | `ix_assets_category_id` + full scan/aggregate | `assets` |
| Look up a user by email at sign-in ([PRD-006](prds/PRD-006-login-identifier-and-authentication.md)) | `uix_users_email` (unique) | `users` |
| Check creator before deleting a user ([PRD-032](prds/PRD-032-account-deletion-creator-protection.md)) | `ix_assets_created_by` | `assets` |

## Data lifecycle and retention
- **Creation:** `created_at` set on insert for all tables; `updated_at` refreshed on update.
- **Assets:** permanent hard delete ([PRD-018](prds/PRD-018-asset-deletion.md)); deleted rows vanish from list, map, and counts. The stored photo file is deleted with the asset [[DB-013](#db-013)].
- **Photos:** a replacement removes the previous file; a failed save leaves the previous file and row unchanged [[DB-013](#db-013)].
- **Accounts:** hard delete only when the user created no existing assets and is not the last active System Admin ([PRD-032](prds/PRD-032-account-deletion-creator-protection.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md)).
- **History/audit:** no audit or status-history tables; no PRD requires them.
- **Backups and retention:** deferred with production hosting ([TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md)).

## Security and privacy of data
- `users.password_hash` stores Argon2id hashes only ([TDR-018](tdrs/TDR-018-password-hashing-argon2id.md)); plain-text passwords are never stored, logged, or returned.
- `email` and `name` are personal data; access is restricted by application-level role guards ([PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md)).
- No session table: the stateless JWT is validated and the user is re-checked per request ([TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md)).
- Database credentials and connection settings are configuration; TLS and secret management are part of the deferred deployment work.

## Migrations and seed data
- **Tool/policy:** TypeORM migrations; schema changes are versioned ([TDR-013](tdrs/TDR-013-typeorm-migrations.md)). No SQL or migration files are written by this design step.
- **Extensions:** the initial migration enables `postgis` and `pg_trgm`.
- **Seed data** (no scripts written here):
  - One initial **System Admin** created at setup from deployment-provided credentials, with `must_change_password = true` [[DB-004](#db-004)] and the forced change flow in [PRD-035](prds/PRD-035-forced-initial-password-change.md).
  - Three example categories: `Light poles`, `Trees`, `Guide signs` ([PRD-015](prds/PRD-015-asset-category-management.md) examples) [[DB-012](#db-012)].
  - A local-development **demo dataset** [[DB-014](#db-014)]: 50 accounts (10 System Admins with password `admin`, 40 Viewers with password `user`, `must_change_password = false`), 10 Arabic asset categories, and 300 assets spread across Riyadh, each with a placeholder photo file written under `UPLOADS_DIR`. The credentials are deliberately weak and must never be used outside a disposable local database; the seed stays idempotent.

## Decision log
| ID | Decision (one line) | Source | Status | Options offered (⭐ recommended, ✅ chosen) | Related | Date |
|---|---|---|---|---|---|---|
| <a id="db-001"></a>DB-001 | Primary keys are UUID v7 | Open | Approved | A ⭐ bigint identity; B ✅ UUID v7; C ULID; D Not decided yet | All tables | 2026-12-11 |
| <a id="db-002"></a>DB-002 | Asset number is a prefixed formatted string from a sequence | Open | Approved | A ⭐ padded numeric sequence; B ✅ prefixed formatted string (`AST-`); C reuse primary key; D Not decided yet | [PRD-017](prds/PRD-017-asset-number-generation.md) | 2026-12-11 |
| <a id="db-003"></a>DB-003 | A user who created assets cannot be hard-deleted (FK RESTRICT) | Open | Approved | A ⭐ snapshot name + nullable FK; B nullable FK only; C ✅ block user deletion; D Not decided yet. Resolved by superseding [PRD-003](prds/PRD-003-admin-account-management.md) with [PRD-032](prds/PRD-032-account-deletion-creator-protection.md) | [PRD-032](prds/PRD-032-account-deletion-creator-protection.md) | 2026-12-11 |
| <a id="db-004"></a>DB-004 | Seed one initial System Admin at setup with forced password change | Open | Approved | A ⭐✅ seed initial admin at setup; B one-time bootstrap CLI; C first-account self-registration; D Not decided yet | [PRD-002](prds/PRD-002-admin-only-account-provisioning.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-035](prds/PRD-035-forced-initial-password-change.md) | 2026-12-11 |
| <a id="db-005"></a>DB-005 | Roles and asset statuses are native PostgreSQL enums | Derived/Default | Approved | Derived from [PRD-001](prds/PRD-001-user-roles-and-permissions.md) and [PRD-014](prds/PRD-014-asset-statuses.md); enum convention assumed default, confirmed by the user | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-014](prds/PRD-014-asset-statuses.md) | 2026-12-11 |
| <a id="db-006"></a>DB-006 | Location is `geography(Point,4326)` with a GiST index | Derived | Approved | Derived from [TDR-008](tdrs/TDR-008-postgres-postgis.md) and [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md) (metre-based 50 m check); no options were offered | [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md), [TDR-008](tdrs/TDR-008-postgres-postgis.md) | 2026-12-11 |
| <a id="db-007"></a>DB-007 | Hard delete for assets; hard delete for eligible accounts | Derived | Approved | Derived from [PRD-018](prds/PRD-018-asset-deletion.md) and [PRD-032](prds/PRD-032-account-deletion-creator-protection.md); no soft delete columns | [PRD-018](prds/PRD-018-asset-deletion.md), [PRD-032](prds/PRD-032-account-deletion-creator-protection.md) | 2026-12-11 |
| <a id="db-008"></a>DB-008 | `timestamptz` (UTC), `created_at`/`updated_at`; registration date = `assets.created_at` | Default | Approved | Assumed default, confirmed by the user | [PRD-023](prds/PRD-023-asset-registration-date.md) | 2026-12-11 |
| <a id="db-009"></a>DB-009 | Unique indexes on `users.email`, `asset_categories.name`, `assets.asset_number` | Derived | Approved | Derived from [PRD-006](prds/PRD-006-login-identifier-and-authentication.md), [PRD-016](prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-017](prds/PRD-017-asset-number-generation.md); no options were offered | [PRD-006](prds/PRD-006-login-identifier-and-authentication.md), [PRD-016](prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-017](prds/PRD-017-asset-number-generation.md) | 2026-12-11 |
| <a id="db-010"></a>DB-010 | `assets.category_id` FK is `ON DELETE RESTRICT` | Derived | Approved | Derived from [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md); no options were offered | [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md) | 2026-12-11 |
| <a id="db-011"></a>DB-011 | Trigram GIN index on asset name + btree indexes for search/filter | Default | Approved | Assumed default, confirmed by the user (pg_trgm for name search) | [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md) | 2026-12-11 |
| <a id="db-012"></a>DB-012 | Seed three example categories (light poles, trees, guide signs) | Default | Approved | Assumed default, confirmed by the user (from [PRD-015](prds/PRD-015-asset-category-management.md) examples) | [PRD-015](prds/PRD-015-asset-category-management.md) | 2026-12-11 |
| <a id="db-013"></a>DB-013 | Photo files live outside PostgreSQL and are removed on replace/delete | Open | Approved | A ⭐✅ local files + cleanup; B store photo bytes in PostgreSQL; C local files, keep old files; D Not decided yet | [PRD-020](prds/PRD-020-asset-photo.md), [TDR-016](tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](ARCHITECTURE.md#arch-038) | 2026-12-11 |
| <a id="db-014"></a>DB-014 | A local-development demo dataset is added to `yarn seed` (50 accounts, 300 assets) | Open | Approved | A separate opt-in `seed:demo` command; B ✅ extend the existing `yarn seed`; C no demo dataset; D Not decided yet | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-020](prds/PRD-020-asset-photo.md), [TASK-066](tasks/TASK-066-demo-seed-dataset.md) | 2026-12-12 |

## Not approved (pending)
None. Every decision above is Approved; there are no Blocked items.
