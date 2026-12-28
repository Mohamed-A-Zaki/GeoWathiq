# Project Technical Specification (v2)

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Baseline:** v2; v1 implementation and specs archived at tag `v1-baseline`
- **Stage approval:** recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md) (Engineering Planning & Technical Specifications, technical owner, 2026-12-16). Product Design and `DS-001` to `DS-039` were approved separately in the Product Design stage recorded there on 2026-12-16; [DS-040](../design-system/README.md#ds-040) was approved by the technical owner on 2026-12-18 in [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md), superseding [DS-011](../design-system/README.md#ds-011). Technical additions [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) and [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md) were approved 2026-12-16 in [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md). **Updated 2026-12-27:** the owner's written no-testing directive ([ANSWERS-2026-12-27-remove-all-testing.md](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md)) is recorded in [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md), and [ARCH-077](../ARCHITECTURE.md#arch-077) to [ARCH-081](../ARCHITECTURE.md#arch-081); [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), and [PRD-041](../prds/PRD-041-supported-browsers.md) are superseded, and this active document describes build/typecheck/lint/format/manual verification only.
- **Inputs:** [PRDs](../prds/README.md), [TDRs](../tdrs/README.md) (`TDR-001` to `TDR-045`), [DATABASE.md](../DATABASE.md), [design system](../design-system/README.md), [ARCHITECTURE.md](../ARCHITECTURE.md)
- **Feature specifications:** [FEAT-001](TECH-SPEC-FEAT-001.md), [FEAT-002](TECH-SPEC-FEAT-002.md), [FEAT-003](TECH-SPEC-FEAT-003.md), [FEAT-004](TECH-SPEC-FEAT-004.md)

This document describes the approved implementation of the whole v2 baseline. Every technical choice in it is `Approved` by the technical owner as recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md), together with the 2026-12-16 technical additions recorded in [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md); Product Design and the design-system decisions were approved separately in the Product Design stage on 2026-12-16, not by this technical stage. Implementation progress is tracked per task in [tasks/README.md](../tasks/README.md); only `Ready` tasks may start.

## 1. Approach and stack

Keep the healthy v1 stack and change only what the approved v2 PRDs require ([TDR-001](../tdrs/TDR-001-typescript.md) to [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) to [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)):

| Area | Technical choice | Source |
|---|---|---|
| Language | Strict TypeScript (`strict: true`, no implicit `any`) in both apps; compiler pinned in lockfile; no new JavaScript source files | [TDR-001](../tdrs/TDR-001-typescript.md) |
| Frontend | React SPA built with Vite, lazy-loaded feature routes, served under the same origin as the API in the local trial | [TDR-002](../tdrs/TDR-002-react-vite-spa.md) |
| Styling and UI | Tailwind CSS v4 with CSS-first `@theme` token mapping; shadcn/ui primitives on Radix; tokens from `frontend/src/styles/` | [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [DS-001–DS-024](../design-system/README.md) |
| Client state | Zustand for session/language/UI state only; TanStack Query for all server state with feature query keys and mutation invalidation | [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md) |
| Backend | NestJS v12 on Node.js; feature modules `auth`, `users`, `categories`, `assets`, `dashboard`, `storage`; controllers → services → data access | [TDR-007](../tdrs/TDR-007-nestjs-v12.md), [ARCH-005](../ARCHITECTURE.md#arch-005) |
| Database | PostgreSQL with PostGIS (`geography(Point,4326)`) and `pg_trgm`; TypeORM entities and versioned migrations; functional/partial/GiST/GIN indexes from [DATABASE.md](../DATABASE.md) | [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md) |
| API | REST/JSON under `/api/v1`, OpenAPI/Swagger, class-validator DTOs, one error envelope | [TDR-012](../tdrs/TDR-012-rest-api-openapi.md) |
| Search relevance ordering | Asset list search ordered by match-quality tiers (exact → prefix → partial), same-tier ties newest-first; `sort=relevance` query value, `order` ignored, no effective search falls back to `created_at desc`; map feed unchanged | [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md) |
| Authentication | Signed stateless JWT in an HttpOnly cookie; Argon2id password hashes; per-request account re-read; SameSite=Lax plus Origin/Referer check | [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-041](../ARCHITECTURE.md#arch-041) |
| Map | Leaflet via `react-leaflet`; OSM-compatible configurable tile URL; GeoJSON/pin capture; optional device GPS; no geocoding; status markers and clustering | [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [ARCH-043](../ARCHITECTURE.md#arch-043) |
| Photo storage | Local disk behind a `StorageService` abstraction, private uploads directory outside the web root, non-guessable keys, authenticated serving | [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](../ARCHITECTURE.md#arch-038) |
| i18n | `react-i18next`; Arabic (`ar`) default RTL, English (`en`) second locale LTR; saved language; Gregorian DD/MM/YYYY in Asia/Riyadh (UTC+3) with Western digits | [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md) |
| Verification (no automated testing) | No test suites, test files, fixtures, harnesses, scripts, test-only dependencies, configs, or evidence; verify with production builds, type checks, ESLint, Prettier where configured, SDD checker and Markdown review for specs/docs, and concise manual/runtime checks in the running app | [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [ARCH-078](../ARCHITECTURE.md#arch-078) (supersedes [TDR-020](../tdrs/TDR-020-testing-strategy.md)) |
| Task gate | Each task runs the applicable build/type-check/lint/format checks and concise manual/runtime checks and records them in its Implementation record; a failed or not-run required check blocks `Done`; no test-suite gate and no checkpoint test suite | [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) (supersedes [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)) |
| Quality | ESLint, Prettier, type-check and import-boundary rules in both apps | [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-034](../ARCHITECTURE.md#arch-034) |
| Hosting | Runnable local trial from documented commands; no paid service, domain, or cloud commitment; external services configurable for future KSA hosting | [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md) |

Dependencies introduced by the v2 correction (approved): `argon2` for Argon2id, `cookie-parser` for cookie parsing, `multer` or an equivalent streaming multipart parser for single-photo upload with a 5 MB limit, `@nestjs/swagger` for OpenAPI, `react-leaflet` + `leaflet` and a clustering library (`leaflet.markercluster` / `react-leaflet-cluster` as the planned implementation choice), plus existing v1 dependencies. No new framework, database, or hosting platform is introduced.

## 2. Runtime configuration

Every configuration value is read through one config module per app ([ARCH-027](../ARCHITECTURE.md#arch-027)). Backend startup fails with a clear error if a required value is missing or invalid. Frontend `VITE_` variables are non-secret build-time values only; no secret ever enters the frontend bundle.

| Variable | App | Required | Default | Purpose |
|---|---|---|---|---|
| `NODE_ENV` | backend | yes | `development` | Runtime mode; `production` disables demo seeding |
| `PORT` | backend | no | `3000` | API listen port (local default) |
| `DATABASE_URL` | backend | yes | none | PostgreSQL connection URL used by the app and migrations |
| `JWT_SECRET` | backend | yes | none | HMAC signing key for session JWT; minimum 32 bytes; no default |
| `SESSION_IDLE_MINUTES` | backend | no | `30` | Idle timeout; approved default |
| `SESSION_ABSOLUTE_HOURS` | backend | no | `8` | Absolute session lifetime; approved default |
| `SESSION_TOUCH_INTERVAL_SECONDS` | backend | no | `300` | Minimum interval between sliding-cookie refreshes |
| `COOKIE_SECURE` | backend | no | `false` for local HTTP; `true` under HTTPS | Secure attribute on session cookie |
| `ALLOWED_ORIGINS` | backend | yes in production | `http://localhost:5173` in development | Comma-separated origins allowed for CORS credentials and CSRF Origin/Referer checks |
| `UPLOADS_DIR` | backend | yes | `./uploads` | Private uploads directory outside any static web root |
| `LOG_DIR` | backend | no | `./logs` | Technical/security log output directory |
| `LOG_LEVEL` | backend | no | `info` | Minimum log level (`error`, `warn`, `info`, `debug`) |
| `LOG_RETENTION_DAYS` | backend | no | `90` | Retention window; approved default |
| `BOOTSTRAP_ADMIN_USERNAME` | seed command only | setup | none | First System Admin username; setup seed flow |
| `BOOTSTRAP_ADMIN_FULL_NAME` | seed command only | setup | none | First System Admin full name |
| `BOOTSTRAP_ADMIN_PASSWORD` | seed command only | setup | none | First System Admin initial password; never logged or committed |
| `VITE_API_BASE_URL` | frontend | no | `/api/v1` | API base path/URL |
| `VITE_TILE_URL` | frontend | yes | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` in trial | Configurable OSM-compatible tile template |
| `VITE_TILE_ATTRIBUTION` | frontend | no | OSM attribution | Tile attribution text |

All defaults (session durations, touch interval, log retention, ports, URLs) are recorded in the [engineering plan README](README.md#approved-defaults-and-remaining-task-level-choices) and are approved engineering defaults. Product Design and the design system were approved separately on 2026-12-16.

## 3. API conventions and contracts

### 3.1 Cross-cutting rules

- **Base path:** `/api/v1`; OpenAPI served at `/api/docs` in non-production and enabled in trial; JSON request/response with UTF-8.
- **Authentication:** every endpoint except `POST /api/v1/auth/sign-in`, `GET /api/v1/health`, and the OpenAPI docs requires a valid session cookie. `POST /api/v1/auth/sign-out` requires a valid session or clears an expired cookie harmlessly.
- **Authorization:** role checks are enforced by backend guards and services ([ARCH-029](../ARCHITECTURE.md#arch-029), [PRD-001](../prds/PRD-001-user-roles-and-permissions.md)). Viewer may read assets, categories (for filter/options), map feed, and dashboard; only System Admin may create/edit/delete assets and categories, manage accounts, and reset passwords.
- **Error envelope ([ARCH-028](../ARCHITECTURE.md#arch-028)):**
  ```json
  { "error": { "code": "VALIDATION_FAILED", "message": "Validation failed", "details": [{ "field": "username", "code": "USERNAME_LENGTH", "message": "Username must be 3–50 characters" }] } }
  ```
  `message` is a stable fallback; frontend localizes using `code`/`details[].code` in Arabic and English. No stack traces, SQL, hashes, cookies, tokens, or passwords appear in responses.
- **Status codes:** 200 read/update, 201 create, 204 delete/sign-out/reset side-effect-free response, 400 validation, 401 unauthenticated/invalid credentials, 403 forbidden role or CSRF, 404 missing or soft-deleted asset, 409 conflict (duplicate, in-use category, last active admin, self-action), 413 photo too large, 415 photo type, 429 sign-in throttled, 500 generic error.
- **Pagination:** fixed `pageSize = 10`; query `page` (1-based, default 1), `sort`, `order=asc|desc`. If `page` exceeds the last page, the service clamps to the last page and returns that page with `meta: { page, pageSize: 10, total, totalPages }`; when total is 0, `page=1`, `totalPages=0` and `items=[]`. Clients never choose page size. `GET /api/v1/assets` accepts an additional `sort=relevance` value; its contract is in [Search normalization and matching](#search-normalization-and-matching) and [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md).
- **Dates in API:** timestamps are ISO 8601 UTC (`createdAt`, `updatedAt`, `deletedAt`); date filter params `from` and `to` are `YYYY-MM-DD` interpreted in `Asia/Riyadh` (UTC+3): `from` at 00:00:00+03:00 inclusive, `to` at 23:59:59.999+03:00 inclusive. Invalid dates or `from > to` return 400.
- **IDs:** UUID v7 strings generated by the application ([DB-001](../DATABASE.md#db-001)).
- **Validation:** class-validator DTOs at the boundary with `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`; unknown readonly fields such as `assetNumber`, `createdAt`, `deletedAt`, `password_hash`, or `password` on an account edit are rejected or ignored as specified per endpoint ([TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-017](../ARCHITECTURE.md#arch-017)).
- **CSRF:** session cookie is `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` when `COOKIE_SECURE=true`; every state-changing request (`POST`, `PATCH`, `PUT`, `DELETE`) requires an `Origin` (or `Referer` fallback) matching `ALLOWED_ORIGINS`; otherwise 403 `CSRF_ORIGIN_REJECTED` ([ARCH-037](../ARCHITECTURE.md#arch-037)).

### 3.2 Endpoint summary

| Method | Path | Role | Purpose | Feature spec |
|---|---|---|---|---|
| GET | `/api/v1/health` | public | Liveness and database connectivity status; no secrets | [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |
| POST | `/api/v1/auth/sign-in` | public | Username/password sign-in; sets session cookie | [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |
| POST | `/api/v1/auth/sign-out` | authenticated | Clears session cookie | [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |
| GET | `/api/v1/auth/me` | authenticated | Current account id, full name, username, role, status | [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |
| GET | `/api/v1/users` | System Admin | Paginated accounts list, sort `name`/`created_at`, default `created_at desc`, 10 rows | [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |
| POST | `/api/v1/users` | System Admin | Create account with initial password | [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |
| GET | `/api/v1/users/:id` | System Admin | Single account (no password/hash) | [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |
| PATCH | `/api/v1/users/:id` | System Admin | Edit full name, username, role, or status; never password; self/last-admin protections | [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |
| POST | `/api/v1/users/:id/reset-password` | System Admin | Set new password only; never returns it | [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |
| GET | `/api/v1/asset-categories` | authenticated | Paginated bilingual categories; sort `name_ar`/`name_en`/`created_at` via `lang=ar|en`; default `created_at desc` | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| GET | `/api/v1/asset-categories/options` | authenticated | Complete unpaginated category options for filters and forms | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| POST | `/api/v1/asset-categories` | System Admin | Create bilingual category | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| PATCH | `/api/v1/asset-categories/:id` | System Admin | Edit bilingual category | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| DELETE | `/api/v1/asset-categories/:id` | System Admin | Delete only when no asset row (including soft-deleted) uses it | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| GET | `/api/v1/assets` | authenticated | Paginated list/search/filter/sort; `sort=asset_number\|name\|created_at\|relevance` (default `created_at`), default `created_at desc`; `sort=relevance` ranks search results exact → prefix → partial, ignores `order`, and falls back to `created_at desc` when no effective search text; 10 rows | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| GET | `/api/v1/assets/map` | authenticated | Map feed: every non-deleted asset matching the shared search/filter rules; no pagination | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| GET | `/api/v1/assets/nearby` | System Admin | Assets within 10 m, same category, non-deleted, excluding specified asset | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| GET | `/api/v1/assets/:id` | authenticated | Asset details including category, photo URL, notes, asset number, registration date | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| POST | `/api/v1/assets` | System Admin | Create asset; optional single photo uploaded in same multipart request or subsequent photo endpoint | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| PATCH | `/api/v1/assets/:id` | System Admin | Edit fields, status, category, location, notes; registration date and asset number ignored/rejected | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| DELETE | `/api/v1/assets/:id` | System Admin | Soft delete (`deleted_at = now()`); retains photo and row | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| POST | `/api/v1/assets/:id/photo` | System Admin | Upload or replace optional single JPG/PNG photo ≤5 MB | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| DELETE | `/api/v1/assets/:id/photo` | System Admin | Remove photo from non-deleted asset and delete file | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| GET | `/api/v1/photos/:key` | authenticated | Private photo streaming; key is non-guessable stored filename | [TECH-SPEC-FEAT-002](TECH-SPEC-FEAT-002.md) |
| GET | `/api/v1/dashboard/summary` | authenticated | Total non-deleted assets, counts for every category, counts for all three statuses | [TECH-SPEC-FEAT-004](TECH-SPEC-FEAT-004.md) |

No import, export, business audit, account-delete, asset-restore, or hard-delete endpoints exist ([PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md)).

### 3.3 Resource DTO contracts

**Auth**

- `SignInDto`: `username` string required (trimmed, 3–50 ASCII `A-Z a-z 0-9 . _ -`), `password` string required (8–128 printable characters, never trimmed).
- Sign-in response 200: `{ user: { id, name, username, role, status } }` with `Set-Cookie` session cookie. Invalid credentials (unknown username, wrong password, disabled account) return 401 `{ error: { code: "INVALID_CREDENTIALS", message: "Invalid username or password" } }` with no indication which field failed.
- `GET /auth/me` 200: `{ id, name, username, role, status }`; the role returned is the current database role.

**Accounts** (no email, no `must_change_password`, no plain-text password or hash ever returned)

- `AccountResponse`: `{ id, name, username, role: "system_admin" | "viewer", status: "active" | "inactive", createdAt, updatedAt }`.
- `CreateUserDto`: `name` (trimmed 1–100 Unicode code points), `username` (trimmed 3–50 ASCII pattern), `password` (8–128 printable characters), `role` (`system_admin` | `viewer`). New account status defaults to `active`.
- `UpdateUserDto`: at least one of `name`, `username`, `role`, `status` (`active` | `inactive`). No `password` property exists; sending it is rejected by whitelist validation.
- `ResetPasswordDto`: `newPassword` (8–128 printable characters). Response 204; hash updated and `updated_at` set; no other field changes.
- Self-protection: a System Admin cannot set their own `status` to `inactive` or change their own `role`; response 409 `SELF_ACTION_NOT_ALLOWED`. Any change that would leave zero active `system_admin` accounts returns 409 `LAST_ACTIVE_ADMIN`.

**Categories**

- `CategoryResponse`: `{ id, nameAr, nameEn, description: string | null, assetCount: number, createdAt, updatedAt }`, where `assetCount` is the count of all `assets` rows whose `category_id` is the category, including rows with `deleted_at IS NOT NULL`.
- `CreateCategoryDto` / `UpdateCategoryDto`: `nameAr` required trimmed 1–100 code points, `nameEn` required trimmed 1–100 code points, `description` optional trimmed ≤500 code points (empty string stored as `null`).
- Duplicate conflicts: 409 `CATEGORY_NAME_AR_TAKEN` or `CATEGORY_NAME_EN_TAKEN`, mapped from unique violations `uix_asset_categories_name_ar` / `uix_asset_categories_name_en_lower`.
- In-use delete: 409 `CATEGORY_IN_USE` while any `assets` row (including `deleted_at IS NOT NULL`) references the category; the database FK is `ON DELETE RESTRICT`.

**Assets**

- `AssetResponse`: `{ id, assetNumber, name, category: { id, nameAr, nameEn }, status, location: { latitude, longitude }, photoUrl: string | null, notes: string | null, createdAt, updatedAt }`; `deletedAt` is never returned for live responses.
- `CreateAssetDto`: `name` required trimmed 1–100 code points, `categoryId` UUID required, `status` optional (`good` default | `needs_maintenance` | `out_of_service`), `location: { latitude, longitude }` required numbers inside Saudi Arabia, `notes` optional ≤1,000 code points. Occurring photo upload may be included as multipart `photo` field on `POST /api/v1/assets` or via `POST /api/v1/assets/:id/photo`; maximum one file.
- `UpdateAssetDto`: optional `name`, `categoryId`, `status`, `location`, `notes`. `assetNumber`, `createdAt`, `deletedAt`, `createdByUserId` are never accepted for update. Any status may change to any other status with no reason or history.
- `NearbyQueryDto`: `latitude` number required, `longitude` number required, `categoryId` UUID required, `excludeAssetId` UUID optional. Response 200: `{ items: [{ id, assetNumber, name, distanceMeters }] }`; System Admin only.
- `AssetListResponse` for `GET /api/v1/assets`: `{ items: AssetResponse[], meta: { page, pageSize: 10, total, totalPages } }`. Query parameters: optional `search`, `categoryId`, `status`, `from`, `to`, `sort` (`asset_number` | `name` | `created_at` | `relevance`, default `created_at`), `order` (`asc` | `desc`, default `desc`), `page`; unknown or invalid values return 400. `sort=relevance` orders matching assets by exact full name/asset-number match, then prefix, then partial match (best tier across name and number), with same-tier ties by `created_at desc` and a stable id tiebreaker; `order` is accepted and validated but has no effect with `sort=relevance`; with missing, empty, or whitespace-only `search` it returns 200 ordered `created_at desc` with active filters still applied; the default newest-first order is unchanged when `sort` is omitted ([PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md)).
- `AssetMapResponse` for `GET /api/v1/assets/map`: `{ items: [{ id, assetNumber, name, status, categoryId, latitude, longitude }] }`; no pagination; 10,000-asset initial volume must fit the performance conditions.
- Photo serving: `GET /api/v1/photos/:key` streams `image/jpeg` or `image/png` with `Content-Type`, `X-Content-Type-Options: nosniff`, `Cache-Control: private, max-age=300`; requires authentication; resolves only keys stored in `assets.photo_path` and never accepts path segments, `..`, or user-supplied names.

**Dashboard**

- `GET /api/v1/dashboard/summary` 200: `{ total: number, byCategory: [{ categoryId, nameAr, nameEn, count: number }], byStatus: [{ status: "good" | "needs_maintenance" | "out_of_service", count: number }] }`. `byCategory` includes every category row including zero; `byStatus` always has all three entries in fixed order including zero ([ARCH-044](../ARCHITECTURE.md#arch-044)).

## Validation and input limits

The limits below are approved in [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) and recorded in the [stage approval record](../open-questions/APPROVALS-2026-12-16.md). Backend validation is authoritative; frontend mirrors the same constants and displays localized messages. Length counts Unicode code points unless a rule explicitly says ASCII ([TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)). Whitespace-only values fail required checks. Passwords are never trimmed, echoed, or logged.

| Field | Required | Rule | Backend enforcement | Frontend mirror / message keys |
|---|---|---|---|---|
| Username | Yes | Trimmed; 3–50 characters; ASCII `A-Z a-z 0-9 . _ -` only; no whitespace; stored as entered; uniqueness compared on `lower(username)` across all accounts including disabled | DTO + `uix_users_username_lower`; 409 `USERNAME_TAKEN`; 400 `USERNAME_LENGTH` / `USERNAME_CHARACTERS` / `USERNAME_REQUIRED` | Same min/max and character hint; localized `users.errors.username*` in `ar`/`en` |
| Full name | Yes | Trimmed; 1–100 code points; any Unicode text | DTO `FULL_NAME_REQUIRED` / `FULL_NAME_LENGTH` | `NAME_MAX=100`, localized |
| Password | Yes at create and reset | 8–128 characters; case-sensitive; printable characters only (no non-printable control characters); never trimmed; no forced change; no composition rule | DTO `PASSWORD_REQUIRED` / `PASSWORD_LENGTH` / `PASSWORD_CHARACTERS`; Argon2id hash; never logged or returned | Same min/max, never prefilled, localized |
| Category Arabic name | Yes | Trimmed; 1–100 code points; unique among Arabic names after trimming (written-form comparison) | DTO `CATEGORY_NAME_AR_REQUIRED` / `CATEGORY_NAME_AR_LENGTH`; unique index `uix_asset_categories_name_ar`; 409 `CATEGORY_NAME_AR_TAKEN` | `CATEGORY_NAME_MAX=100`, localized |
| Category English name | Yes | Trimmed; 1–100 code points; unique among English names case-insensitively | DTO `CATEGORY_NAME_EN_REQUIRED` / `CATEGORY_NAME_EN_LENGTH`; unique index `uix_asset_categories_name_en_lower` on `lower(trim(name_en))`; 409 `CATEGORY_NAME_EN_TAKEN` | Same, localized |
| Category description | No | Trimmed; at most 500 code points; empty becomes `null` | DTO `CATEGORY_DESCRIPTION_LENGTH` | `CATEGORY_DESCRIPTION_MAX=500`, localized |
| Asset name | Yes | Trimmed; 1–100 code points; duplicates allowed; stored as entered; `name_search` derived without altering `name` | DTO `ASSET_NAME_REQUIRED` / `ASSET_NAME_LENGTH` | `ASSET_NAME_MAX=100`, localized |
| Asset notes | No | At most 1,000 code points; trimmed? preserved line breaks; exact user text stored (no silent truncation) | DTO `ASSET_NOTES_LENGTH` | `ASSET_NOTES_MAX=1000`, localized counter |
| Asset location | Yes | Latitude and longitude finite numbers; point inside Saudi Arabia boundary polygon; rounded/stored full precision from form | DTO + boundary service `LOCATION_REQUIRED` / `LOCATION_OUTSIDE_KSA` | Pin picker and inputs validate against the same boundary and show localized error |
| Asset photo | No | Zero or one file; extension `.jpg`/`.jpeg`/`.png`; magic bytes match JPEG (`FF D8 FF`) or PNG (`89 50 4E 47 0D 0A 1A 0A`); at most 5 MB = **5,242,880 bytes** as the approved size threshold; single file only | Multipart limit and magic-byte check; 413 `PHOTO_TOO_LARGE`, 415 `PHOTO_TYPE_INVALID`, 400 `PHOTO_REQUIRED`/`PHOTO_COUNT_INVALID` | Pre-check type/size and localized messages |
| Asset status | Yes | One of fixed enum `good`, `needs_maintenance`, `out_of_service`; default `good` on create; any transition allowed | DTO `IsEnum`; 400 `ASSET_STATUS_INVALID`; DB enum `asset_status` default `'good'` | Select always required; defaults to Good |
| Asset number | Automatic, read-only | Generated unique `AST-` + zero-padded sequence (`DB-002`); never accepted from client | DB sequence default + unique index; update DTO rejects/ignores | Displayed read-only; no input |
| Registration date | Automatic, read-only | `assets.created_at`; never editable or changed by edits/status/soft delete; displayed Gregorian DD/MM/YYYY in Asia/Riyadh | DTO excludes `createdAt`; DB default `now()` | Displayed read-only; filter inputs use `YYYY-MM-DD`; labels DD/MM/YYYY |

Validation error details are field-specific (`details: [{ field, code, message }]`) and the frontend maps codes to Arabic and English strings. PostgreSQL unique violations (`23505`) on the named indexes are translated into the conflict codes above with HTTP 409 instead of a generic 500. Database constraint violations that are not mapped by a known index/key are logged and returned as 500 with no internal detail.

### Search normalization and matching

- Normalization is used for searching only and never changes stored or displayed values. `assets.name_search` stores the normalized `name` maintained by the assets service on create and rename ([DB-011](../DATABASE.md#db-011)); it is not returned by the API.
- Approved normalization function (applied identically to the stored `name_search` and to the search term): Unicode lowercase (Latin case-insensitivity); remove Arabic diacritics/tashkeel (`U+064B–U+065F`, `U+0670`) and tatweel (`U+0640`); unify alef forms `أ إ آ ٱ` to `ا`; unify `ة` to `ه`; unify `ى` to `ي`; unify `ؤ` to `و`; unify `ئ` to `ي`; remove standalone hamza `ء`; collapse whitespace and trim. Asset numbers are matched with `lower(asset_number)`.
- Search matches partial substrings in `name_search` OR `asset_number` (not notes, category names, or other fields). `%`, `_`, and `\` in user input are escaped so they are literal characters. Empty/whitespace search is ignored. Search and filters combine with AND; all queries add `deleted_at IS NULL` ([ARCH-040](../ARCHITECTURE.md#arch-040)).
- **Relevance ordering on the list:** when `GET /api/v1/assets` is called with `sort=relevance`, the matching non-deleted set is ranked by its best match-quality tier across name (using the same normalized matching) and asset number: exact full value match first, then values starting with the search term (prefix), then values containing the term anywhere (partial). Within a tier, results order by registration date descending, then by the stable id tiebreaker used for pagination so pages never repeat or skip a result. `order` has no effect with `sort=relevance`; explicit `sort=name`, `sort=asset_number`, or `sort=created_at` overrides relevance while searching; `sort=relevance` with no effective search text (missing, empty, or whitespace-only) returns 200 with the filtered list ordered `created_at desc` and no error ([PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md)). The UI sends `sort=relevance` while searching with no explicit column chosen; with no search and no chosen column it omits `sort`/`order`, and clearing search with no chosen column returns to newest-first ([PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)).
- Arabic/English normalization and search behavior on the list and map uses the same service method so both views always agree; relevance ordering changes only the list order — `GET /api/v1/assets/map` keeps no `sort`/`order`/relevance parameter and its marker order is unaffected ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md)).

### Location boundary

- Backend and frontend validate coordinates against a shared simplified GeoJSON polygon of the Saudi Arabia border (with an outer bounding box latitude 16.0–32.3 N, longitude 34.4–56.0 E used as a fast reject). Coordinates outside the polygon return `LOCATION_OUTSIDE_KSA`; points in neighbouring countries or water outside the border are rejected; Riyadh, Jeddah, Dammam, and other KSA cities are inside.
- The exact polygon dataset is an implementation detail to be committed as a shared constant and checked manually with representative inside/outside points (Riyadh, Jeddah, Dammam, border and neighbouring-country points) when location validation changes; the inside-Saudi-Arabia rule is approved in this package. No geocoding, address lookup, or reverse geocoding is used ([TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [PRD-033](../prds/PRD-033-map-location-capture.md)).

## 4. Authentication, sessions, and security design

- **Password storage:** Argon2id via `argon2` with random per-password salt; parameters tuned to the trial hardware and recorded in config (starting values: memory 19,456 KiB, iterations 2, parallelism 1, hash length 32, salt 16 — benchmarked during implementation and recorded, not hard-coded silently). Verification is constant-time inside the library. Hashes are never serialized ([TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)).
- **Session token:** signed JWT in the session cookie. Payload contains `sub` (account UUID), `role` at issue time (not trusted for authorization), `iat`, `idle` marker or compute sliding expiry, and `abs` (absolute expiry = `iat + SESSION_ABSOLUTE_HOURS`). Cookie `exp`/JWT expiry is `min(now + SESSION_IDLE_MINUTES, abs)`. On each authenticated request, the backend verifies signature and expiry, then reloads `users` by id and requires `status = 'active'`; the current database `role` is used for authorization. A disabled account or changed role is effective on the next protected request ([PRD-010](../prds/PRD-010-session-duration.md), [ARCH-041](../ARCHITECTURE.md#arch-041)).
- **Sliding idle refresh:** on an authenticated request, if the token is older than `SESSION_TOUCH_INTERVAL_SECONDS` and not near absolute expiry, the backend re-issues a fresh JWT cookie with new idle expiry capped at the original `abs`; the cookie stays HttpOnly. No session table exists ([TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md)). Sign-out clears the cookie with `Max-Age=0` and matching attributes.
- **Sign-in throttling:** a lightweight in-memory failed-attempt counter per `(lower(username), client IP)` allows 10 failed attempts per 15 minutes, returning 429 `TOO_MANY_ATTEMPTS` without revealing username existence; successful sign-in clears the counter. Single-process local trial only; documented as a production gap.
- **Security headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, frame denial (`X-Frame-Options: DENY` or CSP `frame-ancestors 'none'`), and a restrictive Content Security Policy compatible with configured tile hosts; no inline script except the Vite bundle. Transport protection is HTTPS at a reverse proxy when available locally; production TLS is a documented gap for the local trial.
- **Secrets:** only in backend environment; never committed; `.env` files git-ignored; examples contain placeholders only. Logs never contain passwords, password hashes, cookies, JWTs, `Authorization` headers, or full request bodies for auth/account endpoints ([PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md)).
- **Authorization outcomes:** every System Admin route returns 403 for an authenticated Viewer (and 401 for unauthenticated requests); every Viewer-readable route works for both roles; UI hiding is not relied upon. Account self/last-admin rules are enforced in a transaction with a row lock or serializable check to prevent concurrent races ([PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [TECH-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md)).
- **Photo privacy:** `UPLOADS_DIR` is not served as static content; photos are read only through `GET /api/v1/photos/:key` after authentication; filenames are random/non-guessable; uploaded filenames are never trusted; file writes use a temp name then atomic rename inside the uploads directory; replacement writes the new file, updates the row, then deletes the old file, leaving the old photo intact if the row update fails ([TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md)).

## 5. Technical and security logging

- **Format:** structured JSON lines to stdout and to `LOG_DIR` (one app log file plus rotation, or stdout captured by the process runner in the trial), with UTC timestamps, level, request id, method, route template (not raw query with secrets), status code, duration ms, authenticated actor id and role when present, and error code for failures ([PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md)).
- **Security events:** sign-in success/failure (username normalized, IP, no password), sign-out, 401/403, CSRF rejection, throttling, account create/role/status/password-reset actions (actor id, target id, action; never secret values), category/asset mutations (id and action only). These are technical/security logs, not a user-facing business audit trail and are not exposed through the product UI ([PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md)).
- **Never logged:** passwords, hashes, cookies, JWTs, CSRF secrets, full multipart bodies, or uploaded file contents.
- **Retention and access:** approved 90-day retention (`LOG_RETENTION_DAYS`), daily rotation and size cap (default 10 MB per file, keep 30 files as an operational backstop), logs stored under `LOG_DIR` with operator-only filesystem permissions; documented in [DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md). These are approved operating defaults with the stage approval.

## 6. Feature technical specifications

- **[FEAT-001](../features/FEAT-001-foundation-access.md) Foundation access:** [TECH-SPEC-FEAT-001.md](TECH-SPEC-FEAT-001.md) — roles, backend authorization, accounts, sign-in/session, i18n/RTL shell, browser support, security baseline.
- **[FEAT-002](../features/FEAT-002-asset-registry.md) Asset registry:** [TECH-SPEC-FEAT-002.md](TECH-SPEC-FEAT-002.md) — categories, assets, validation limits, statuses, asset number and registration date, optional photo, location capture, 10 m nearby warning, soft delete, search/filter, shared list behavior.
- **[FEAT-003](../features/FEAT-003-geo-map.md) Interactive map:** [TECH-SPEC-FEAT-003.md](TECH-SPEC-FEAT-003.md) — Leaflet, status markers, clustering, legend, details, shared filters, performance.
- **[FEAT-004](../features/FEAT-004-dashboard.md) Dashboard:** [TECH-SPEC-FEAT-004.md](TECH-SPEC-FEAT-004.md) — aggregate query/contract, zero counts, total scope, shared landing page.

## 7. Verification plan (no automated testing)

There are no automated tests and no test tooling ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [ARCH-078](../ARCHITECTURE.md#arch-078)). Verification uses what applies to the changed scope and is recorded in the task Implementation record:

- **Backend:** `yarn build` (`nest build`), `yarn typecheck` (`tsc --noEmit`), `yarn lint`, and `yarn format:check` as applicable; manual/runtime checks against the running API and local PostgreSQL/PostGIS covering the changed behavior (authentication/session/role, validation boundaries, category uniqueness/in-use guard, asset fields/status/photo/location/nearby warning/soft delete, search normalization and filters, relevance ordering, pagination clamping, dashboard counts excluding soft-deleted assets).
- **Frontend:** `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn build` as applicable; manual checks in the running app covering the changed flow (forms and validation messages, i18n/RTL/date formatting, list/pagination/sorting/search, map markers/details/filters, dashboard zero counts, loading/empty/error/read-only states, auth guards).
- **Manual/runtime checks:** start the apps, exercise the changed flow, and record the concise observation (environment, dataset, browser version where relevant, cold/warm state for performance). Use the opt-in demo seed at 50 accounts / 10,000 assets when checking performance targets.
- **Task gate:** each task runs the applicable build/type-check/lint/format checks and concise manual/runtime checks before `Done`; a failed or not-run required check blocks `Done`. There is no test-suite gate and no checkpoint test suite ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md)).
- **Performance and browsers:** the page-load ≤3 s and search/filter ≤2 s targets ([PRD-072](../prds/PRD-072-performance-and-capacity-targets.md)) and current stable Chrome, Edge, Firefox, and Safari support ([PRD-073](../prds/PRD-073-supported-browsers.md)) are checked by documented manual observation where a change affects them; no automated harness or cross-browser suite exists.

## 8. Delivery, operations, and performance conditions

- **Trial delivery:** local runnable stack with documented commands, environment configuration, migrations, setup seed, optional demo seed, backup/restore of database + uploads, and log handling; no paid service, domain, or production environment commitment ([TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md)).
- **Performance (manual observation):** page load ≤3 s and search/filter ≤2 s verified by documented manual observation in the local trial at the initial volume of 50 accounts and 10,000 non-deleted assets, recording environment, dataset, and cold/warm state; these numbers are not a hard cap and imply no concurrency target ([PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)).

## 9. AI leverage and parallel execution

- **AI leverage:** repetitive scaffolding (Nest modules/controllers/services/DTOs, TypeORM entities, React feature folders, shadcn forms/tables, i18n keys, migration boilerplate, documentation) is generated with AI assistance and reviewed by a human; security-sensitive code (auth, sessions, CSRF, Argon2id, admin-safety transactions, photo validation, SQL normalization/proximity) requires explicit human review against the specs and manual checks ([ESTIMATES.md](ESTIMATES.md)).
- **Parallel execution:** tasks carry explicit `Touches` and dependency order in [tasks/README.md](../tasks/README.md); independent disjoint tasks can run in separate git worktrees/threads only after both are Ready and the checker's `parallel` command confirms no overlap. Spec changes stay serial in one thread. Database migrations, validation constants, auth, and shared layout are foundation tasks that gate downstream work. Estimates in [ESTIMATES.md](ESTIMATES.md) assume AI-assisted development and show elapsed parallel vs. sequential effort.

## 10. Approved defaults and remaining task-level choices

The following engineering defaults are approved with this stage (2026-12-16, [approval record](../open-questions/APPROVALS-2026-12-16.md)): session idle 30 minutes / absolute 8 hours / touch interval 300 seconds ([TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md)); all validation limits and the 5,242,880-byte photo threshold ([TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)); Arabic search normalization mapping; Saudi Arabia boundary polygon rule; Argon2id starting parameters; sign-in throttling 10 failed attempts/15 minutes; JWT claim design; log retention 90 days/rotation 10 MB × 30 files; clustering library choice and local ports and directory defaults. The technical owner's 2026-12-16 additions answers ([ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)) approved [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) (quality matrix rules and checkpoint timing; later superseded by [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) on 2026-12-27) and [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md) (asset list `sort=relevance`, `order` ignored, empty/whitespace-search fallback to `created_at desc`). The 2026-12-27 owner directive records the no-testing policy and manual performance/browser checks in [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), and [PRD-073](../prds/PRD-073-supported-browsers.md). Backup/restore script placement is recorded in the [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) plan (`backend/scripts/ops/`, `docs/operations/backup-restore-and-logs.md`), and container definitions remain optional under the local non-container baseline. All 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; the 2026-12-18 visual-parity route A ([answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md)) approved [DS-040](../design-system/README.md#ds-040) and added [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md); on 2026-12-18 the technical owner answered Q1 for those seven tasks (option A, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)) and advanced all four features to `Building`. 26 tasks are `Done`, [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) and [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) are `Ready`, and 7 tasks are `Blocked`.

The engineering plan README lists the same defaults and the stage approval record: [README.md](README.md). All technical decisions in this package are `Approved`; Product Design and all DS decisions were approved separately (2026-12-16; [DS-040](../design-system/README.md#ds-040) on 2026-12-18, superseding [DS-011](../design-system/README.md#ds-011)). All 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; on 2026-12-18 the technical owner answered Q1 for the seven visual-parity tasks (option A, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)) and advanced all four features to `Building`; 26 tasks are `Done`, [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) and [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) are `Ready`, and 7 tasks are `Blocked`.

## Related records

- [Engineering plan package index](README.md), [Feature specifications](README.md#package-index), [Impact analysis](IMPACT-ANALYSIS.md), [No-testing policy](../tdrs/TDR-045-no-automated-testing-policy.md), [Delivery and operations](DELIVERY-AND-OPERATIONS.md), [Estimates](ESTIMATES.md), [Measurement](MEASUREMENT.md)
- [TDRs](../tdrs/README.md), [DATABASE.md](../DATABASE.md), [Design system](../design-system/README.md), [ARCHITECTURE.md](../ARCHITECTURE.md), [Tasks](../tasks/README.md)
- [PRDs](../prds/README.md), [Business Analysis](../BUSINESS-ANALYSIS.md), [Approval record](../open-questions/APPROVALS-2026-12-16.md)

## Dashboard contract extension (2026-12-27)

[TDR-048](../tdrs/TDR-048-extend-dashboard-summary-for-filters.md) extends the original summary with optional categoryId, status, from and to. See [FEAT-009](TECH-SPEC-FEAT-009.md). Calls without parameters retain the original behavior.
