# Database Design (v2)

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Baseline:** v2; v1 design archived at tag `v1-baseline` for traceability
- **Sources:** approved [PRDs](prds/README.md), approved [TDRs](tdrs/README.md), and [PROCESS.md](PROCESS.md)
- **Stage approval:** recorded in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md) (Engineering Planning & Technical Specifications, technical owner, 2026-12-16). This approves the database design; Product Design and all DS decisions were approved separately on 2026-12-16, and no schema is implemented by either approval.

## Purpose and inputs
This file defines the data model for GeoWathiq (جيو واثق): tables, fields, keys, relationships, constraints, indexes, and where each product rule is enforced. It follows the 43 approved PRDs and the approved TDRs. Every decision row below is `Approved` by the technical owner as recorded in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md); implementation is tracked per task in [tasks/README.md](tasks/README.md) (26 tasks are `Done`, [TASK-023](tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) are `Ready`, and 7 tasks are `Blocked`).

## Database at a glance
- **Type and engine:** relational, PostgreSQL with the **PostGIS** extension ([TDR-008](tdrs/TDR-008-postgres-postgis.md)).
- **ORM / migrations:** TypeORM entities and versioned migrations ([TDR-013](tdrs/TDR-013-typeorm-migrations.md)).
- **Key conventions:** UUID v7 primary keys ([DB-001](#db-001)); `timestamptz` UTC with Riyadh display ([DB-008](#db-008)); asset soft delete via `deleted_at` ([DB-007](#db-007)); accounts never deleted ([DB-003](#db-003)); native PostgreSQL enums ([DB-005](#db-005)).
- **Tables:** `users`, `asset_categories`, `assets`; enum types (`user_role`, `account_status`, `asset_status`); sequence `asset_number_seq`. No session table (stateless JWT, [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md)); no business-audit table ([PRD-044](prds/PRD-044-business-audit-and-technical-logging.md)).
- **v2 changes from the frozen v1 prototype:** `users.email` and `users.must_change_password` are removed and `username` and `status` are added; accounts are never deleted; categories gain required `name_ar` and `name_en`; assets gain `deleted_at` and the photo becomes optional.

## Data model diagram

### Relational: Entity Relationship Diagram
```mermaid
erDiagram
    users ||--o{ assets : creates
    asset_categories ||--o{ assets : classifies

    users {
        uuid id PK
        text name
        text username UK
        text password_hash
        user_role role
        account_status status
        timestamptz created_at
        timestamptz updated_at
    }

    asset_categories {
        uuid id PK
        text name_ar UK
        text name_en UK
        text description
        timestamptz created_at
        timestamptz updated_at
    }

    assets {
        uuid id PK
        text asset_number UK
        text name
        text name_search
        uuid category_id FK
        asset_status status
        geography location
        text photo_path
        text notes
        uuid created_by_user_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
```
Legend: `||--o{` one-to-many. A category has zero or more asset rows and each asset has exactly one category. A user creates zero or more assets and each asset has exactly one creator. Soft-deleted assets remain rows, so they still count as using their category.

## Entities and relationships
| Entity | Purpose | PRD sources |
|---|---|---|
| `users` | System accounts (System Admin / Viewer) that sign in, act as creator, and are enabled or disabled | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-003](prds/PRD-003-account-management.md), [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) |
| `asset_categories` | Bilingual, manageable grouping of assets | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [PRD-043](prds/PRD-043-initial-category-data.md) |
| `assets` | Field assets with identity, status, location, optional photo, notes, and soft-delete marker | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md) |

| Relationship | Cardinality | Implemented as | Delete behavior | PRD / rule |
|---|---|---|---|---|
| `asset_categories` → `assets` | 1 → 0..N (including soft-deleted rows) | FK `assets.category_id` | `ON DELETE RESTRICT` — a category with any asset row cannot be deleted | [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md) ([DB-010](#db-010)) |
| `users` → `assets` (creator) | 1 → 0..N | FK `assets.created_by_user_id` | `ON DELETE RESTRICT`; accounts are retained and never deleted | [PRD-003](prds/PRD-003-account-management.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) ([DB-003](#db-003)) |

## Tables

### `users` ([DB-016](#db-016))
Purpose: system accounts. PRD sources: [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [DB-001](#db-001) |
| `name` | text | No |  |  | Required full name, 1–100 characters ([PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md)) |
| `username` | text | No | UNIQUE (functional on `lower(username)`) |  | Required, 3–50 ASCII chars `A-Z a-z 0-9 . _ -`, stored as entered, compared case-insensitively across all accounts including disabled ([PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)) ([DB-009](#db-009)) |
| `password_hash` | text | No |  |  | Argon2id hash only; never plain text ([PRD-011](prds/PRD-011-initial-password-and-reset.md), [TDR-018](tdrs/TDR-018-password-hashing-argon2id.md)) |
| `role` | `user_role` | No | enum |  | Exactly one role; System Admin or Viewer ([PRD-001](prds/PRD-001-user-roles-and-permissions.md)) |
| `status` | `account_status` | No | enum | `'active'` | Active or inactive; a new account is active unless disabled; disabled accounts keep the row ([PRD-003](prds/PRD-003-account-management.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)) |
| `created_at` | timestamptz | No |  | `now()` | Creation time ([DB-008](#db-008)) |
| `updated_at` | timestamptz | No |  | `now()` | Updated on edit or password reset ([DB-008](#db-008)) |

There is no `email` column and no `must_change_password` column in v2. An account edit updates `name`, `username`, `role`, or `status` only; a password reset updates `password_hash` and `updated_at` only.

### `asset_categories` ([DB-017](#db-017))
Purpose: asset categories. PRD sources: [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [DB-001](#db-001) |
| `name_ar` | text | No | UNIQUE |  | Required Arabic name, trimmed, 1–100 characters, unique among Arabic names ([PRD-016](prds/PRD-016-category-fields-and-uniqueness.md)) ([DB-009](#db-009)) |
| `name_en` | text | No | UNIQUE (functional on `lower(trim(name_en))`) |  | Required English name, trimmed, 1–100 characters, unique case-insensitively among English names ([PRD-016](prds/PRD-016-category-fields-and-uniqueness.md)) |
| `description` | text | Yes |  |  | Optional description, at most 500 characters ([PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md)) |
| `created_at` | timestamptz | No |  | `now()` | [DB-008](#db-008) |
| `updated_at` | timestamptz | No |  | `now()` | [DB-008](#db-008) |

### `assets` ([DB-018](#db-018))
Purpose: field assets. PRD sources: [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-023](prds/PRD-023-asset-registration-date.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [DB-001](#db-001) |
| `asset_number` | text | No | UNIQUE | `'AST-' || lpad(nextval('asset_number_seq')::text, 6, '0')` | Auto-generated, unique, read-only ([PRD-017](prds/PRD-017-asset-number-generation.md)) ([DB-002](#db-002)) |
| `name` | text | No |  |  | Required, 1–100 characters; names need not be unique ([PRD-013](prds/PRD-013-asset-core-data-fields.md)) |
| `name_search` | text | No | GIN trigram index | derived from `name` by the application | Normalized Arabic/English search text; never displayed or substituted for `name` ([PRD-022](prds/PRD-022-asset-search-and-filtering.md)) ([DB-011](#db-011)) |
| `category_id` | uuid | No | FK → `asset_categories(id)` ON DELETE RESTRICT |  | Exactly one category ([PRD-015](prds/PRD-015-asset-category-management.md)) ([DB-010](#db-010)) |
| `status` | `asset_status` | No | enum | `'good'` | One of Good, Needs maintenance, Out of service; free change by System Admin ([PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md)) ([DB-005](#db-005)) |
| `location` | geography(Point,4326) | No | GiST index |  | Required point inside Saudi Arabia; metre-based distance ([PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md)) ([DB-006](#db-006)) |
| `photo_path` | text | Yes |  |  | Optional single photo stored on local disk; nullable; retained with the asset ([PRD-020](prds/PRD-020-asset-photo.md)) ([DB-013](#db-013)) |
| `notes` | text | Yes |  |  | Optional free text, at most 1,000 characters ([PRD-013](prds/PRD-013-asset-core-data-fields.md)) |
| `created_by_user_id` | uuid | No | FK → `users(id)` ON DELETE RESTRICT |  | Creator; accounts are never deleted ([PRD-003](prds/PRD-003-account-management.md)) ([DB-003](#db-003)) |
| `created_at` | timestamptz | No |  | `now()` | Registration date; not editable and unchanged by edits/status/soft delete ([PRD-023](prds/PRD-023-asset-registration-date.md)) ([DB-008](#db-008)) |
| `updated_at` | timestamptz | No |  | `now()` | Maintained on update ([DB-008](#db-008)) |
| `deleted_at` | timestamptz | Yes | partial indexes exclude non-null | `NULL` | Soft-delete marker; non-null means deleted from lists, search, map, dashboard; never auto-purged; no restore ([PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md)) ([DB-007](#db-007)) |

Indexes:
- `uix_users_username_lower`: UNIQUE(`lower(username)`) — case-insensitive unique username across all accounts ([PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)).
- `uix_asset_categories_name_ar`: UNIQUE(`name_ar`) — unique Arabic name.
- `uix_asset_categories_name_en_lower`: UNIQUE(`lower(trim(name_en))`) — case-insensitive unique English name.
- `uix_assets_asset_number`: UNIQUE(`asset_number`) — unique asset number.
- `ix_assets_category_id`: btree(`category_id`) — category filter and dashboard by category.
- `ix_assets_status`: btree(`status`) where `deleted_at IS NULL` — status filter and dashboard by status.
- `ix_assets_created_at`: btree(`created_at`) where `deleted_at IS NULL` — default newest-first ordering and registration-date range filter.
- `ix_assets_created_by`: btree(`created_by_user_id`) — creator lookup and FK performance.
- `gix_assets_location`: GiST(`location`) where `deleted_at IS NULL` — map bounds and 10 m proximity check.
- `gin_assets_name_search_trgm`: GIN(`name_search gin_trgm_ops`) where `deleted_at IS NULL` — partial normalized name search.
- `gin_assets_asset_number_trgm`: GIN(`asset_number gin_trgm_ops`) where `deleted_at IS NULL` — partial asset-number search.

## Enumerations and lookup values
| Name | Allowed values | Allowed transitions | PRD source |
|---|---|---|---|
| `user_role` | `system_admin`, `viewer` | A System Admin may change another account's role between the two; never their own; never the last active System Admin | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-003](prds/PRD-003-account-management.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md) |
| `account_status` | `active`, `inactive` | A System Admin may enable or disable another account; never their own; never the last active System Admin | [PRD-003](prds/PRD-003-account-management.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) |
| `asset_status` | `good`, `needs_maintenance`, `out_of_service` | Any value to any other by a System Admin; new asset defaults to `good`; no history | [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) |

## Business rules and where they are enforced
| Rule (from PRD) | Enforced by | Mechanism | Decision ID |
|---|---|---|---|
| Exactly two roles; one role per account ([PRD-001](prds/PRD-001-user-roles-and-permissions.md)) | DB + application | `user_role` enum; backend authorization guards | [DB-005](#db-005) |
| Username unique case-insensitively across all accounts, including disabled ([PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)) | DB + application | Functional UNIQUE index `lower(username)`; duplicate error translated to a clear localized message | [DB-009](#db-009) |
| Accounts are never deleted; editing data never changes the password; reset is separate ([PRD-003](prds/PRD-003-account-management.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)) | DB + application | No delete endpoint; edit DTO omits password; reset endpoint updates only `password_hash` and `updated_at` | [DB-003](#db-003), [DB-016](#db-016) |
| At least one active System Admin ([PRD-009](prds/PRD-009-minimum-one-active-admin.md)) | Application | Transaction with row lock re-counts active System Admins before role change or disable | [DB-005](#db-005) |
| Passwords never stored or shown in plain text ([PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md)) | Application + DB | Only `password_hash` (Argon2id); API never returns it; logs never include it | [DB-016](#db-016) |
| Auto-generated, unique, read-only asset number ([PRD-017](prds/PRD-017-asset-number-generation.md)) | DB | `asset_number_seq` default expression + UNIQUE index; DTO rejects edits | [DB-002](#db-002) |
| Arabic and English category names required and unique within each language ([PRD-016](prds/PRD-016-category-fields-and-uniqueness.md)) | DB + application | UNIQUE(`name_ar`) and functional UNIQUE on `lower(trim(name_en))`; input limits 1–100 | [DB-009](#db-009), [DB-017](#db-017) |
| A category with any asset row, including soft-deleted, cannot be deleted ([PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md)) | DB + application | FK `category_id` ON DELETE RESTRICT; count query checks all rows | [DB-010](#db-010) |
| Asset name required ≤100 characters; notes optional ≤1,000; photo optional ([PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-020](prds/PRD-020-asset-photo.md)) | Application + DB | DTO validation mirrored in frontend; NOT NULL name/category/status/location/creator; nullable `photo_path` and `notes` | [DB-018](#db-018) |
| Asset status is one of three; default Good; free change ([PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md)) | DB + application | `asset_status` enum NOT NULL DEFAULT `good`; admin-only update | [DB-005](#db-005) |
| Location required inside Saudi Arabia; 10 m same-category nearby warning ([PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md)) | DB + application | `geography(Point,4326)` NOT NULL + GiST; bounds validation in DTO/service; `ST_DWithin(location, :point, 10)` | [DB-006](#db-006) |
| Soft-deleted assets excluded from list, search, map, dashboard and counts; retained; still use category ([PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md)) | DB + application | `deleted_at` marker; all read queries filter `deleted_at IS NULL`; category guard does not filter | [DB-007](#db-007), [DB-010](#db-010) |
| Search by name or number with Arabic/English normalization; filters by category, status, inclusive registration-date range ([PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md)) | Application + DB | `name_search` normalized on write, trigram indexes, range on `created_at` computed in Riyadh timezone | [DB-011](#db-011) |
| Registration date automatic and immutable; stored UTC, displayed DD/MM/YYYY Riyadh ([PRD-023](prds/PRD-023-asset-registration-date.md), [PRD-042](prds/PRD-042-date-display-and-timezone.md)) | Application + DB | `created_at` set once; update DTO omits it | [DB-008](#db-008) |
| Photo file follows replace; retained for soft-deleted asset ([PRD-020](prds/PRD-020-asset-photo.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md)) | Application | Write new file before row update, remove previous file after commit; soft delete does not remove file | [DB-013](#db-013) |
| Dashboard total (all statuses), by category and by status, zero counts shown, soft-deleted excluded ([PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](prds/PRD-031-dashboard-total-scope.md)) | Application | Aggregate queries over `assets WHERE deleted_at IS NULL`; categories/statuses fetched from their tables and left-joined so zero counts appear | [DB-007](#db-007), [DB-011](#db-011) |
| No business audit tables or history ([PRD-044](prds/PRD-044-business-audit-and-technical-logging.md)) | Scope | No audit or status-history tables; technical logs are operational, not product data | [DB-018](#db-018) |

## Conventions
- **IDs** ([DB-001](#db-001)): UUID v7, generated by the application before insert; column type `uuid`.
- **Naming:** `snake_case` for tables and columns; modules in `SDD/ARCHITECTURE.md` use the same domain names.
- **Timestamps** ([DB-008](#db-008)): `timestamptz` stored in UTC; `created_at` defaults to `now()`; `updated_at` refreshed on update by the application. `assets.created_at` is the registration date ([PRD-023](prds/PRD-023-asset-registration-date.md)).
- **Money:** not applicable; no monetary values exist.
- **Delete policy** ([DB-007](#db-007)): assets are soft-deleted via `deleted_at`; accounts are never deleted; categories are hard-deleted only when no asset row references them.
- **Nullability:** `NOT NULL` unless a field is explicitly optional (`users` none; `asset_categories.description`, `assets.photo_path`, `assets.notes`, `assets.deleted_at` are nullable).
- **Enums** ([DB-005](#db-005)): native PostgreSQL enum types.
- **Username** ([DB-009](#db-009)): stored as entered; lookup and uniqueness use `lower(username)`; format enforced by backend DTO per [TDR-022](tdrs/TDR-022-validation-and-input-limits.md).
- **Category names** ([DB-009](#db-009)): `name_ar` compared in written form after trimming; `name_en` compared on `lower(trim(name_en))`; display uses the active UI language.
- **Search text** ([DB-011](#db-011)): `name_search` is derived from `name` and never displayed; normalization strips diacritics and tatweel and unifies alef/hamza and taa marbuta forms.

## Indexes and main queries
| Query / access pattern | Index or key that serves it | Table |
|---|---|---|
| Sign-in lookup by username (case-insensitive) and duplicate check on create/edit | `uix_users_username_lower` | `users` |
| Account list sorted by name or created date with 10-row pages | `created_at` index recommended for default order; name sort uses `lower(name)` | `users` |
| Category list and complete options feed | `uix_asset_categories_name_ar`, `uix_asset_categories_name_en_lower`, `created_at` | `asset_categories` |
| Asset by asset number or partial number search | `uix_assets_asset_number`, `gin_assets_asset_number_trgm` | `assets` |
| Partial search by asset name (normalized Arabic/English) | `gin_assets_name_search_trgm` | `assets` |
| Filter assets by category; dashboard counts by category | `ix_assets_category_id` | `assets` |
| Filter assets by status; dashboard counts by status | `ix_assets_status` | `assets` |
| Registration-date range and newest-first order | `ix_assets_created_at` | `assets` |
| Map assets and map bounds | `gix_assets_location` | `assets` |
| Nearby-asset warning within 10 m (same category, non-deleted, excluding current asset) | `gix_assets_location` + `ix_assets_category_id` + `ST_DWithin(location, :point, 10)` | `assets` |
| Block deletion of a category while any asset row uses it | `ix_assets_category_id` | `assets` |

## Data lifecycle and retention
- **Creation:** `created_at` set on insert; `updated_at` refreshed on update; asset number assigned from the sequence.
- **Assets:** soft delete sets `deleted_at`; the row and its photo remain; read endpoints exclude it; category-in-use checks include it; no automatic purge and no restore function exist ([PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md)).
- **Photos:** optional single file; replacing it writes the new file then removes the previous file after the row update succeeds; soft delete keeps the file; failed updates leave the previous file and row unchanged ([DB-013](#db-013)).
- **Accounts:** retained forever; disabling sets `status = 'inactive'`; no delete endpoint, no purge ([PRD-003](prds/PRD-003-account-management.md)).
- **Categories:** deleted only when no asset row references them ([PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md)).
- **History/audit:** no business-audit or status-history tables ([PRD-044](prds/PRD-044-business-audit-and-technical-logging.md)).
- **Backups:** local trial procedure copies the database and uploads directory; no production schedule is imposed ([DB-015](#db-015), [TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md)).

## Security and privacy of data
- `users.password_hash` stores Argon2id hashes only ([TDR-018](tdrs/TDR-018-password-hashing-argon2id.md)); plain-text passwords are never stored, logged, or returned.
- `users.name` and `users.username` are personal data; access is restricted by backend role guards ([PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md)).
- No email data is collected or stored ([PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)).
- No session table: the stateless JWT is validated and the account status/role are re-read on each protected request ([TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md)).
- Database credentials and storage paths come from environment configuration and are never committed ([TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md)).
- Technical log content, levels, retention, and access are defined in the [Project Technical Specification](engineering-plan/PROJECT-TECHNICAL-SPEC.md).

## Migrations and seed data
- **Tool/policy:** TypeORM migrations; schema changes are versioned and tested against a fresh database ([TDR-013](tdrs/TDR-013-typeorm-migrations.md)). No SQL or migration file is written by this design step.
- **Extensions:** the initial migration enables `postgis` and `pg_trgm`.
- **Seed data** (no scripts written here):
  - One first active System Admin created at setup from deployment-provided environment credentials, hashed with Argon2id, with no forced password change ([DB-004](#db-004)).
  - Three manageable bilingual categories: light poles (أعمدة الإنارة / Light poles), trees (الأشجار / Trees), guide signs (اللوحات الإرشادية / Guide signs) ([DB-012](#db-012), [PRD-043](prds/PRD-043-initial-category-data.md)).
  - Optional local demo dataset behind an explicit command for performance testing: 50 accounts, 10 categories, 10,000 assets, using disposable local credentials only ([DB-014](#db-014)); never run automatically against a shared database.

## Decision log
| ID | Decision | Source | Status | Options offered | Related | Date |
|---|---|---|---|---|---|---|
| <a id="db-001"></a>DB-001 | Primary keys are UUID v7 generated by the application | Default | Approved | A bigint identity (recommended in v1 analysis); B UUID v7; C ULID; D Not decided yet | [TDR-013](tdrs/TDR-013-typeorm-migrations.md) | 2026-12-16 |
| <a id="db-002"></a>DB-002 | Asset number is an immutable, unique, prefixed formatted string (`AST-` + zero-padded sequence) generated on insert | Open | Approved | A padded numeric sequence only; B prefixed `AST-` formatted string from a sequence; C reuse the primary key; D Not decided yet | [PRD-017](prds/PRD-017-asset-number-generation.md), [TDR-013](tdrs/TDR-013-typeorm-migrations.md) | 2026-12-16 |
| <a id="db-003"></a>DB-003 | Account rows are never hard-deleted; creator attribution is kept by FK `ON DELETE RESTRICT` | Derived | Approved | A nullable creator FK; B snapshot creator name; C keep accounts (active/inactive) and FK RESTRICT; D Not decided yet | [PRD-003](prds/PRD-003-account-management.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-004"></a>DB-004 | Seed one first active System Admin at setup from deployment-provided credentials; no forced initial password change | Open | Approved | A seed first admin at setup with deployment credentials; B one-time bootstrap CLI; C first-account self-registration; D Not decided yet | [PRD-002](prds/PRD-002-admin-only-account-provisioning.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-005"></a>DB-005 | Native PostgreSQL enums for `user_role` (system_admin, viewer), `account_status` (active, inactive) and `asset_status` (good, needs_maintenance, out_of_service, default good) | Derived | Approved | A native PostgreSQL enums; B text + CHECK constraints; C lookup tables; D Not decided yet | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-006"></a>DB-006 | Asset location is required `geography(Point,4326)` with a GiST index; inside-Saudi-Arabia bounds checked by the application | Derived | Approved | A PostGIS geography point + GiST + application bounds check; B latitude/longitude numeric columns; C free-text location; D Not decided yet | [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-033](prds/PRD-033-map-location-capture.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md), [TDR-008](tdrs/TDR-008-postgres-postgis.md) | 2026-12-16 |
| <a id="db-007"></a>DB-007 | Assets use soft delete via nullable `deleted_at`; rows are retained indefinitely, never auto-purged, and have no restore function | Derived | Approved | A nullable `deleted_at` retained forever; B boolean `is_deleted` only; C hard delete; D Not decided yet | [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md) | 2026-12-16 |
| <a id="db-008"></a>DB-008 | Timestamps are `timestamptz` stored in UTC; `created_at` defaults to `now()`, `updated_at` is updated by the application; `assets.created_at` is the immutable registration date displayed in Riyadh (UTC+3) as DD/MM/YYYY | Default | Approved | A `timestamptz` in UTC + Riyadh display; B local timestamps; C store formatted date text; D Not decided yet | [PRD-023](prds/PRD-023-asset-registration-date.md), [PRD-042](prds/PRD-042-date-display-and-timezone.md) | 2026-12-16 |
| <a id="db-009"></a>DB-009 | Uniqueness indexes: `users.username` unique on `lower(username)` across all accounts; category Arabic name unique after trim and English name unique on `lower(trim(name_en))`; `assets.asset_number` unique | Derived | Approved | A functional unique indexes as described; B application-only uniqueness checks; C case-sensitive unique columns; D Not decided yet | [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-010"></a>DB-010 | `assets.category_id` FK is `ON DELETE RESTRICT` and counts soft-deleted rows, so a category in use cannot be deleted | Derived | Approved | A FK RESTRICT counting all asset rows; B application-only check; C cascade delete; D Not decided yet | [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md) | 2026-12-16 |
| <a id="db-011"></a>DB-011 | Search/filter indexes: GIN trigram on normalized asset name, btree on asset number, `category_id`, `status`, `created_at`, `deleted_at`, and stored normalized search text maintained by the application without changing displayed values | Open | Approved | A stored normalized search text + GIN trigram and btree filters on non-deleted rows; B full sequential scan; C external search engine; D Not decided yet | [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md), [PRD-023](prds/PRD-023-asset-registration-date.md), [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md) | 2026-12-16 |
| <a id="db-012"></a>DB-012 | Seed three manageable initial categories with Arabic and English names: light poles (أعمدة الإنارة / Light poles), trees (الأشجار / Trees), guide signs (اللوحات الإرشادية / Guide signs) | Default | Approved | A seed three manageable bilingual categories; B hard-coded immutable categories; C no initial categories; D Not decided yet | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [PRD-043](prds/PRD-043-initial-category-data.md) | 2026-12-16 |
| <a id="db-013"></a>DB-013 | Asset photos are optional single files on local disk outside PostgreSQL via nullable `photo_path`; replacement removes the previous file after a successful save; files of soft-deleted assets are retained | Open | Approved | A local disk + nullable `photo_path` + storage abstraction and retained deleted-asset files; B photo bytes in PostgreSQL; C cloud object store; D Not decided yet | [PRD-020](prds/PRD-020-asset-photo.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md), [TDR-016](tdrs/TDR-016-photo-storage-local-disk.md) | 2026-12-16 |
| <a id="db-014"></a>DB-014 | An opt-in local demo seed generates the documented volume (50 accounts, 10 categories, 10,000 assets) for performance testing only | Open | Approved | A opt-in `seed:demo` command for 50 accounts and 10,000 assets; B extend the default seed; C no demo dataset; D Not decided yet | [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](prds/PRD-040-performance-and-capacity-targets.md), [TDR-020](tdrs/TDR-020-testing-strategy.md) | 2026-12-16 |
| <a id="db-015"></a>DB-015 | Retention and backup: soft-deleted assets are retained with no purge or restore; local trial backup copies the PostgreSQL/PostGIS database and uploads directory | Derived | Approved | A retain all asset rows + document DB and uploads backup; B purge soft-deleted assets after a schedule; C no backup; D Not decided yet | [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md), [TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md) | 2026-12-16 |
| <a id="db-016"></a>DB-016 | `users` stores id, full name, username, password hash, role, account status, created_at, updated_at; no email column and no forced-password-change flag | Derived | Approved | A account columns without email or must_change_password; B keep an optional email column; C separate profile table; D Not decided yet | [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-017"></a>DB-017 | `asset_categories` stores bilingual required names `name_ar` and `name_en` plus optional `description` up to 500 characters | Derived | Approved | A bilingual name columns + optional description; B single name column with translation table; C JSON names; D Not decided yet | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md) | 2026-12-16 |
| <a id="db-018"></a>DB-018 | `assets` stores immutable asset number and registration date, required name/category/status/location/creator, optional photo and notes, and `deleted_at`; status changes are free and unhistoried | Derived | Approved | A single assets table with the listed fields; B separate status history table; C split location table; D Not decided yet | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) | 2026-12-16 |

## Approval status

All decisions [DB-001](#db-001) to [DB-018](#db-018) are `Approved` by the technical owner on 2026-12-16 in the Engineering Planning & Technical Specifications stage ([approval record](open-questions/APPROVALS-2026-12-16.md)). Product Design and the design-system decisions were approved separately on 2026-12-16. No database change is implemented by these approvals; implementation waits for `Ready` tasks.

## Blocked
None.
