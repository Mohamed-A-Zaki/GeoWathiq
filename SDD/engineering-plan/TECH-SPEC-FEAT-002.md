# Feature Technical Specification — FEAT-002 Asset registry

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Feature:** [FEAT-002 Asset registry](../features/FEAT-002-asset-registry.md)
- **Stage approval:** recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md); Product Design and DS decisions remain pending client visual approval
- **PRDs:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md)
- **Related technical decisions:** [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)
- **Architecture and data:** [ARCH-003](../ARCHITECTURE.md#arch-003), [ARCH-013](../ARCHITECTURE.md#arch-013), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-018](../ARCHITECTURE.md#arch-018), [ARCH-023](../ARCHITECTURE.md#arch-023), [ARCH-038](../ARCHITECTURE.md#arch-038), [ARCH-040](../ARCHITECTURE.md#arch-040), [ARCH-042](../ARCHITECTURE.md#arch-042), [ARCH-043](../ARCHITECTURE.md#arch-043), [DB-002](../DATABASE.md#db-002), [DB-006](../DATABASE.md#db-006), [DB-007](../DATABASE.md#db-007), [DB-008](../DATABASE.md#db-008), [DB-009](../DATABASE.md#db-009), [DB-010](../DATABASE.md#db-010), [DB-011](../DATABASE.md#db-011), [DB-012](../DATABASE.md#db-012), [DB-013](../DATABASE.md#db-013), [DB-014](../DATABASE.md#db-014), [DB-017](../DATABASE.md#db-017), [DB-018](../DATABASE.md#db-018)
- **Design system:** [components.md](../design-system/components.md), [tokens.md](../design-system/tokens.md), [rtl-and-i18n.md](../design-system/rtl-and-i18n.md), [DS-035–DS-039](../design-system/README.md)

## 1. Scope and outcomes

The Asset registry feature delivers admin-managed bilingual categories and field assets with strict validation limits, automatic immutable asset number and registration date, three fixed statuses with any-to-any changes, required location inside Saudi Arabia, optional single photo and notes, a non-blocking 10 m same-category nearby warning, soft deletion with indefinite retention, and shared list/search/filter/sort/pagination behavior ([PRD-013](../prds/PRD-013-asset-core-data-fields.md)–[PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md)).

## 2. Affected components

### Backend (`backend/`)

| Path | Responsibility |
|---|---|
| `backend/src/modules/categories/` | Category list/options/create/edit/delete service/controller/DTOs; uniqueness translation; in-use guard |
| `backend/src/modules/assets/assets.controller.ts`, `assets.service.ts`, `dto/` | Asset create/detail/update/delete and photo upload/remove; asset-number/date/status rules; location validation; persistence |
| `backend/src/modules/assets/data-access/proximity` | Parameterized PostGIS `ST_DWithin` nearby query |
| `backend/src/modules/assets/assets-proximity.*` | `GET /assets/nearby` endpoint and DTO |
| `backend/src/modules/assets/assets-search.controller.ts`, `assets-search.service.ts`, `data-access/search/` | List/search/filter/sort/pagination and map feed queries; Arabic normalization; Riyadh date-range bounds |
| `backend/src/modules/storage/` | `StorageService` interface, local-disk adapter, magic-byte/type/size validation, non-guessable keys, atomic write/replace helpers, authenticated photo streaming |
| `backend/src/common/validation/` | Limit constants and decorators shared by DTOs |
| `backend/src/modules/assets/entities/` | `Asset` entity with geography location, enums, soft-delete marker, derived `name_search` |
| `backend/src/modules/categories/entities/` | `AssetCategory` entity and functional unique indexes |

### Frontend (`frontend/`)

| Path | Responsibility |
|---|---|
| `frontend/src/features/assets/` | Asset list page, filter bar, table, status badge usage, delete confirmation, create/edit form, location picker, photo field, nearby warning alert, API hooks, `index.ts` public surface |
| `frontend/src/features/categories/` | Category table, create/edit dialog, in-use delete message, pagination/sorting |
| `frontend/src/features/map/` | Consumes the shared assets list/map feed and filters; see [TECH-SPEC-FEAT-003.md](TECH-SPEC-FEAT-003.md) |
| `frontend/src/shared/components/` | Shared pagination controls, filter bar pieces, status badge/legend primitives, confirmation dialog, loading/empty/error states |
| `frontend/src/shared/lib/` | Validation mirrors, Arabic search normalization display helpers, Riyadh `YYYY-MM-DD` date parsing/display, query-key invalidation helpers |

## 3. Functional design

### 3.1 Categories

- Fields: `nameAr` required trimmed 1–100, unique among Arabic names after trimming (written form); `nameEn` required trimmed 1–100, unique case-insensitively via `lower(trim(name_en))`; `description` optional trimmed ≤500, stored `null` when empty. Both names stored separately; no requirement that they be translations ([PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)).
- System Admin creates, edits, and deletes categories; both roles may read `GET /asset-categories` and `GET /asset-categories/options` because asset filters/forms need the complete category list. The options endpoint is unpaginated and always contains every category ([PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).
- Deletion is blocked with 409 `CATEGORY_IN_USE` while any `assets` row uses the category, including rows with `deleted_at IS NOT NULL`; the database FK uses `ON DELETE RESTRICT` ([PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [DB-010](../DATABASE.md#db-010)). Blocked deletion explains that assets (including deleted ones) still use the category.
- Initial data: three normal manageable categories — Arabic `أعمدة الإنارة` / English `Light poles`, `الأشجار` / `Trees`, `اللوحات الإرشادية` / `Guide signs` — seeded once by the setup seed, not hard-coded immutable ([PRD-043](../prds/PRD-043-initial-category-data.md), [DB-012](../DATABASE.md#db-012)).
- Category list: shared 10-row pagination, default `created_at desc`, sortable by name in the active language (`lang=ar|en` selects `name_ar` or `name_en` ordering) or created date, page clamped to last page ([PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).

### 3.2 Assets — fields, numbering, registration date, statuses

- Required fields: `name` (trimmed, 1–100 code points, duplicates allowed), `categoryId` (one existing category), `status` (`good` default | `needs_maintenance` | `out_of_service`), `location` (inside Saudi Arabia). Optional: one `photo` (JPG/PNG ≤5 MB), `notes` (≤1,000 code points). Automatic/read-only: `assetNumber`, `createdAt`. Creator `created_by_user_id` is recorded from the authenticated account and never edited ([PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [DB-018](../DATABASE.md#db-018)).
- **Asset number:** generated automatically on insert as `'AST-' || lpad(nextval('asset_number_seq')::text, 6, '0')` (e.g. `AST-000001`, widening naturally past 6 digits), unique and immutable; never accepted in create/update DTOs ([PRD-017](../prds/PRD-017-asset-number-generation.md), [DB-002](../DATABASE.md#db-002)).
- **Registration date:** `assets.created_at` set by PostgreSQL `now()` in UTC at creation; never changes on edit, status change, or soft delete; displayed as Gregorian `DD/MM/YYYY` in Asia/Riyadh ([PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [DB-008](../DATABASE.md#db-008)).
- **Statuses:** fixed enum `good` (Good / بحالة جيدة), `needs_maintenance` (Needs maintenance / يحتاج إلى صيانة), `out_of_service` (Out of service / خارج الخدمة). New asset defaults to `good`; System Admin may pick another before saving. After creation any status may change to any other with no reason, note, restriction, or history ([PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md)).
- **Edit:** `PATCH` accepts `name`, `categoryId`, `status`, `location`, `notes`; registration date and asset number are rejected/not editable. Soft-deleted assets are not editable and return 404 on detail/update/delete/photo routes.
- **Soft deletion:** System Admin only; confirmation dialog required; `DELETE /assets/:id` sets `deleted_at = now()`. The row and its photo file are retained indefinitely; there is no automatic purge, restore endpoint, deleted-records screen, or restore UI. Soft-deleted assets are excluded from list, search, map, dashboard, and detail responses, but still count as category usage ([PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [DB-007](../DATABASE.md#db-007), [ARCH-040](../ARCHITECTURE.md#arch-040)).
- **Editing/replacing/removing photo:** `POST /assets/:id/photo` with a single multipart file validates magic bytes/extension/size before writing a new non-guessable key; then updates `assets.photo_path`; then deletes the previous file. A failed DB update deletes the newly written temp file and leaves the old photo intact. `DELETE /assets/:id/photo` clears `photo_path` and deletes the stored file. Soft delete keeps the file ([PRD-020](../prds/PRD-020-asset-photo.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [DB-013](../DATABASE.md#db-013)).
- **Photo serving:** authenticated `GET /api/v1/photos/:key` returns the stored image bytes with correct `Content-Type` and `nosniff`; anonymous requests 401; invalid/unknown key 404; no directory traversal; the uploads directory is outside the web root ([TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](../ARCHITECTURE.md#arch-038)).

### 3.3 Location capture and nearby warning

- Location is captured by an embedded Leaflet map picker during create/edit: click or drag pin; accessible latitude/longitude numeric inputs stay synchronized; optional "Use current location" device GPS shortcut fills coordinates when permission is granted (denied/unavailable leaves manual pin usable); no address search, reverse geocoding, or written address ([PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md)).
- Backend and frontend validate the point inside the shared Saudi Arabia boundary polygon; outside returns/produces `LOCATION_OUTSIDE_KSA` (see [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#location-boundary)). An asset cannot be saved without a valid location.
- **Nearby warning:** when the System Admin sets/changes an asset's location (new asset) or edits an existing asset's location or category, the form queries `GET /api/v1/assets/nearby` with the chosen coordinates, category, and current asset id when editing. The backend returns non-deleted assets with the same category at `ST_DWithin(location, chosen_point, 10)` metres, excluding the asset being edited. The form shows a non-blocking warning naming matching assets (asset number + name + distance) and allows saving without acknowledgement; no server-side save blocking based on this query. If the check fails (network/server error), the form shows a non-blocking notice and saving is still governed by normal validation ([PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-043](../ARCHITECTURE.md#arch-043)).

### 3.4 Search, filters, sorting, list behavior

- `GET /api/v1/assets` requires authentication (both roles). Query parameters: `search`, `categoryId`, `status`, `from`, `to`, `sort` (`asset_number` | `name` | `created_at`), `order` (`asc` | `desc`), `page`. Default `sort=created_at`, `order=desc`, `page=1`, fixed `pageSize=10` ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).
- Search matches partial, case-insensitive substrings of asset name (normalized Arabic/English, e.g. `اشجار` matches `الأشجار`) or asset number; does not search notes/category names; normalization never changes stored/displayed names. Filters: category, status, inclusive registration-date range (`from`/`to` each optional and interpreted in Asia/Riyadh; one-sided ranges valid); all conditions combine with AND. Soft-deleted assets always excluded. Clearing search/filters restores all non-deleted assets ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [DB-011](../DATABASE.md#db-011)).
- `GET /api/v1/assets/map` applies the same search/filter parameters and returns all matching non-deleted assets (no pagination, minimal map fields) for the map view, so list and map rules cannot diverge ([PRD-026](../prds/PRD-026-map-search-and-filtering.md), [TECH-SPEC-FEAT-003.md](TECH-SPEC-FEAT-003.md)).
- Sorting: changing sort returns to page 1; changing filters/search returns to page 1; if a page is beyond the last page after deletion, response contains the last page. Empty list shows empty state with no pagination controls. Table shows rows at 10 per page with range line, numbered page buttons with ellipses, previous/next following reading direction, marked current page ([PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [DS-037](../design-system/README.md#ds-037)).
- Frontend list components: filter bar (debounced search, category select fed by complete options, status select, date inputs), sortable headers (`asset number`, `name`, `registration date`), status badges with icon/text, photo indicator, actions (Edit/Delete only for System Admin; Viewer read-only rows and no action controls), loading skeletons, empty state with clear-filters action when filtered, error alert with retry ([DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038)).
- Delete confirmation dialog states the asset disappears from list/search/map/dashboard, is retained, and has no restore in current scope; on cancel nothing changes; on confirm calls DELETE and invalidates asset list, map, and dashboard queries ([PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [DS-039](../design-system/README.md#ds-039)).

### 3.5 Frontend form behavior

- Create form: required name, category select (complete options), status select defaulting to Good, location picker, optional single photo (preview; replace/remove), optional notes with `0/1000` counter. Edit form: same fields plus read-only asset number and registration date in the shared page header; no asset number/date inputs.
- Client-side validation mirrors server limits and shows Arabic/English field messages; server field errors map to the same fields; save button disabled/busy during submission; 401 redirects to sign-in; 403 shows not-authorized; unexpected errors remain inline without losing entered data.
- After create/update/delete/photo change, TanStack Query invalidates asset list/detail, map, and dashboard keys ([TDR-006](../tdrs/TDR-006-tanstack-query.md), [ARCH-030](../ARCHITECTURE.md#arch-030)).

## 4. API contracts

Cross-cutting conventions and DTOs: [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#3-api-conventions-and-contracts). Endpoints:

| Method and path | Role | Request | Success | Key errors |
|---|---|---|---|---|
| `GET /api/v1/asset-categories` | authenticated | `page`, `lang=ar|en`, `sort=name|created_at`, `order` | 200 `{ items: CategoryResponse[], meta }` | 400 |
| `GET /api/v1/asset-categories/options` | authenticated | none | 200 `{ items: CategoryResponse[] }` (all) | 401 |
| `POST /api/v1/asset-categories` | System Admin | `CreateCategoryDto` | 201 `CategoryResponse` | 400 field codes, 409 duplicate |
| `PATCH /api/v1/asset-categories/:id` | System Admin | `UpdateCategoryDto` | 200 `CategoryResponse` | 400, 404, 409 duplicate |
| `DELETE /api/v1/asset-categories/:id` | System Admin | none | 204 | 404, 409 `CATEGORY_IN_USE` |
| `GET /api/v1/assets` | authenticated | list query above | 200 `{ items: AssetResponse[], meta }` | 400 invalid query/date |
| `GET /api/v1/assets/map` | authenticated | `search`, `categoryId`, `status`, `from`, `to` | 200 `{ items: MapAsset[] }` | 400 |
| `GET /api/v1/assets/nearby` | System Admin | `latitude`, `longitude`, `categoryId`, optional `excludeAssetId` | 200 `{ items: NearbyAsset[] }` | 400, 403 |
| `GET /api/v1/assets/:id` | authenticated | path UUID | 200 `AssetResponse` | 404 (missing/deleted) |
| `POST /api/v1/assets` | System Admin | `CreateAssetDto` (JSON or multipart with single `photo`) | 201 `AssetResponse` | 400 field codes, 404 category, 413/415 photo |
| `PATCH /api/v1/assets/:id` | System Admin | `UpdateAssetDto` | 200 `AssetResponse` | 400, 404, 413/415 if multipart photo attached (photo uses dedicated endpoint) |
| `DELETE /api/v1/assets/:id` | System Admin | none | 204 | 404 |
| `POST /api/v1/assets/:id/photo` | System Admin | multipart single `photo` | 200 `AssetResponse` | 400, 404, 413 `PHOTO_TOO_LARGE`, 415 `PHOTO_TYPE_INVALID` |
| `DELETE /api/v1/assets/:id/photo` | System Admin | none | 204 | 404 |
| `GET /api/v1/photos/:key` | authenticated | path key | 200 image bytes | 401, 404 |

## 5. Validation and limits

Exact rules and limits are in [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#validation-and-input-limits) and [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md): category names 1–100 each and per-language uniqueness; description ≤500; asset name required trimmed ≤100; notes ≤1,000; photo optional single JPG/PNG ≤5,242,880 bytes validated by extension + magic bytes; location required inside the KSA boundary; status fixed enum defaulting to `good`; username/account limits live in [TECH-SPEC-FEAT-001.md](TECH-SPEC-FEAT-001.md). Backend is authoritative; frontend mirrors constants and localized messages; database unique violations translate to 409 field-specific codes.

## 6. Tests and completion criteria

- **Category API tests:** create/list/options/edit/delete; Arabic duplicate after trim → 409; English duplicate differing by case → 409; 100/101-code-point boundaries; description 500/501; Viewer GET options allowed/mutations 403; delete unused 204; delete while only soft-deleted asset references category → 409; pagination/sort/clamp; seeded three categories manageable.
- **Asset API tests:** create with default Good and explicit statuses; `AST-000001` generation, uniqueness, immutability; `createdAt` immutable; update all editable fields; any-to-any status changes without reason; validation boundaries for name/notes/location; outside-KSA rejects; soft delete sets `deleted_at`, hides from list/detail/map/dashboard queries, keeps row and photo, and still blocks category delete; photo upload/replace/remove validation (extension, JPEG/PNG magic bytes, exact 5,242,880 accepted, +1 rejected, multiple files rejected, path traversal key rejected, old photo preserved on failed replace); Viewer 403 on all mutations.
- **Nearby API tests:** point at 10.0 m included, 10.01 m excluded; same category only; soft-deleted and excluded asset omitted; parameterized query; requires System Admin.
- **Search/list tests:** partial case-insensitive name and number; notes/category names not matched; Arabic normalization variants match without altering stored/displayed `name`; `%`/`_` escaped; category/status/date filters AND-combined; `from` only, `to` only, both inclusive in Riyadh timezone; invalid date/range 400; default newest-first; sort by number/name/date toggles; 10-row pages with clamped out-of-range page; empty result meta; map feed shares filters and has no 10-row limit; soft-deleted excluded.
- **Frontend tests:** form validation/locales/counter/optional photo/preview/read-only fields; location picker click/drag/inputs, GPS denial path, boundary error, nearby warning non-blocking; list filter/sort/pagination/range line/empty/error/loading; delete confirm dialog content and cancellation; Viewer read-only; category dialogs and in-use message; RTL/LTR and keyboard/focus behavior.
- **Completion criteria:** all tests pass; type-check/lint pass; search/filter ≤2 s under [TEST-CONDITIONS.md](TEST-CONDITIONS.md) at 10,000 assets; no client-side-only enforcement gaps; API/OpenAPI matches this specification.

## 7. Dependencies

- Requires [FEAT-001](../features/FEAT-001-foundation-access.md) auth/roles/validation/shell foundation and schema/seed tasks (`TASK-005`, `TASK-008`, `TASK-010`, `TASK-011`–`TASK-016`, `TASK-018`, `TASK-021`, `TASK-025`).
- [FEAT-003](../features/FEAT-003-geo-map.md) map uses the asset list/map feed and filters; [FEAT-004](../features/FEAT-004-dashboard.md) dashboard uses the asset/category schema and invalidation keys.
- External: local PostgreSQL/PostGIS + `pg_trgm`; local filesystem uploads directory; configurable OSM-compatible tile URL.

## 8. v1 reuse classification (Reuse / Adjust / Remove / New)

- **Reuse:** asset list/filter/table primitives, asset form layout and shared page header, category CRUD screen patterns, cannot-delete-in-use category rule, Leaflet map picker approach, soft-delete concept, 10-row pagination basis, PostGIS location column.
- **Adjust:** asset fields (photo becomes optional; notes limit; status default/free transitions; auto-number/registration date read-only); category fields (required bilingual names, optional description, per-language uniqueness, limits); asset form/list for limits, zero-state, shared filters and soft delete confirmation; list pagination/sorting default newest-first and page clamping; seed categories become manageable.
- **Remove:** required asset photo; written address/geocoding fields; any fixed category immutability; delete category with soft-deleted assets allowed; any restore/purge feature.
- **New:** bilingual validation with per-field codes and limits; 10 m same-category nearby warning API and UI; optional GPS shortcut; Arabic normalization search; map feed consistent with list filters; uploads storage abstraction with magic-byte/size validation and private authenticated serving; demo dataset seed for 50 accounts/10,000 assets.

## 9. Open items

All technical decisions referenced here are Approved with the Engineering Planning stage (technical owner, 2026-12-16; [approval record](../open-questions/APPROVALS-2026-12-16.md)). Approved defaults include the Arabic normalization mapping and the 5,242,880-byte photo threshold. The exact KSA boundary polygon dataset and clustering/upload library versions remain implementation details to record in the relevant tasks. Product Design and DS decisions remain pending client visual approval; all tasks remain `Not approved` pending their own written planning decisions and gates.
