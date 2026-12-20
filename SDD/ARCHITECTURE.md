# Architecture (v2)

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Baseline:** v2; v1 architecture archived at tag `v1-baseline` for traceability
- **Inputs:** approved [PRDs](prds/README.md), approved [TDRs](tdrs/README.md), [DATABASE.md](DATABASE.md) ([DB-001](DATABASE.md#db-001) to [DB-018](DATABASE.md#db-018)), [design system](design-system/README.md) ([DS-001](design-system/README.md#ds-001) to [DS-040](design-system/README.md#ds-040)), and the frozen v1 prototype at the repository root.
- **Stage approval:** recorded in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md) (Engineering Planning & Technical Specifications, technical owner, 2026-12-16). Product Design and all DS decisions were approved separately in the Product Design stage recorded 2026-12-16 in the same approval record.

## Purpose

This is the single architecture record for GeoWathiq (جيو واثق): where every kind of file lives, how it is named, which layer may depend on which, and how the v2 corrections fit the reusable v1 structure. Every architecture rule below is `Approved` by the technical owner as recorded in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md); no application code is changed until task gates pass.

## Architecture at a glance

- **Style:** feature-first (vertical slices) with a shared layer and explicit dependency rules ([ARCH-001](#arch-001)).
- **Stack (approved in TDRs):** TypeScript strict ([TDR-001](tdrs/TDR-001-typescript.md)), React + Vite SPA ([TDR-002](tdrs/TDR-002-react-vite-spa.md)), Tailwind CSS v4 ([TDR-003](tdrs/TDR-003-tailwind-v4.md)), shadcn/ui on Radix ([TDR-004](tdrs/TDR-004-shadcn-ui.md)), Zustand ([TDR-005](tdrs/TDR-005-zustand.md)), TanStack Query ([TDR-006](tdrs/TDR-006-tanstack-query.md)), NestJS v12 ([TDR-007](tdrs/TDR-007-nestjs-v12.md)), PostgreSQL + PostGIS ([TDR-008](tdrs/TDR-008-postgres-postgis.md)), REST `/api/v1` + OpenAPI ([TDR-012](tdrs/TDR-012-rest-api-openapi.md)), TypeORM migrations ([TDR-013](tdrs/TDR-013-typeorm-migrations.md)), HTTP-only cookie auth with expiring stateless JWT and per-request account check ([TDR-009](tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md)), Leaflet + configurable OSM tiles ([TDR-015](tdrs/TDR-015-leaflet-openstreetmap.md)), local-disk photo storage behind an abstraction ([TDR-016](tdrs/TDR-016-photo-storage-local-disk.md)), local trial delivery ([TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md)), Argon2id ([TDR-018](tdrs/TDR-018-password-hashing-argon2id.md)), react-i18next ([TDR-019](tdrs/TDR-019-i18n-react-i18next.md)), Vitest/Jest/Playwright ([TDR-020](tdrs/TDR-020-testing-strategy.md)), ESLint + Prettier ([TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md)), and validation limits ([TDR-022](tdrs/TDR-022-validation-and-input-limits.md)).
- **Key principles:**
  1. Features own their code; cross-feature use goes through a public entry point ([ARCH-006](#arch-006)).
  2. Backend flows controller → service → data access; no layer is skipped ([ARCH-005](#arch-005)).
  3. Database rules are enforced where [DATABASE.md](DATABASE.md) says ([ARCH-018](#arch-018)).
  4. Design tokens are owned in `frontend/src/styles/` and consumed through semantic tokens ([ARCH-020](#arch-020)).
  5. Backend authorization is authoritative; frontend guards only mirror it ([ARCH-029](#arch-029)).
  6. Both roles land on the dashboard home at `/` ([ARCH-039](#arch-039)).

## Folder structure

```text
GeoWathiq/
├── SDD/                       # specs and plan only, never application code [ARCH-002]
├── frontend/                  # React + Vite + TypeScript SPA [ARCH-002]
│   ├── src/
│   │   ├── app/               # composition root: router, providers, shell [ARCH-004]
│   │   │   ├── layouts/
│   │   │   └── pages/
│   │   ├── features/          # one folder per domain [ARCH-001]
│   │   │   ├── auth/          # api/, pages/
│   │   │   ├── users/         # api/, components/, pages/
│   │   │   ├── categories/    # api/, components/, pages/
│   │   │   ├── assets/        # api/, components/, lib/, pages/
│   │   │   ├── map/           # components/, pages/
│   │   │   └── dashboard/     # api/, components/, pages/
│   │   ├── shared/
│   │   │   ├── ui/            # shadcn/ui primitives [ARCH-021]
│   │   │   ├── components/    # shared composed components [ARCH-022]
│   │   │   ├── lib/           # axios client, query client, formatters, hooks [ARCH-030]
│   │   │   ├── hooks/
│   │   │   ├── stores/        # cross-feature Zustand UI/session stores [ARCH-032]
│   │   │   ├── i18n/          # react-i18next config + locales [ARCH-025]
│   │   │   ├── config/        # VITE_ env access [ARCH-027]
│   │   │   └── types/         # cross-feature UI types [ARCH-019]
│   │   ├── styles/            # Tailwind @theme + design tokens + globals [ARCH-020]
│   │   ├── assets/
│   │   ├── test/
│   │   └── main.tsx
│   ├── index.html
│   └── vite.config.ts
├── backend/                   # NestJS v12 REST API [ARCH-002]
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── config/            # env parsing + validation [ARCH-027]
│   │   ├── common/            # guards, filters, interceptors, pipes, decorators
│   │   ├── database/
│   │   │   ├── migrations/    # versioned TypeORM migrations [ARCH-014]
│   │   │   └── seeds/         # idempotent seeds [ARCH-015]
│   │   ├── health/
│   │   └── modules/           # one Nest module per domain [ARCH-003]
│   │       ├── auth/
│   │       ├── users/
│   │       ├── categories/
│   │       ├── assets/
│   │       ├── dashboard/
│   │       └── storage/
│   └── test/                  # Jest/Supertest API tests [ARCH-033]
├── e2e/                       # Playwright black-box tests [ARCH-033]
└── SDD/ARCHITECTURE.md        # this file
```

## Domain map

| Domain | PRDs | Data ([DATABASE.md](DATABASE.md)) | Module paths | Key UI components | Rule |
|---|---|---|---|---|---|
| auth | [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md), [PRD-010](prds/PRD-010-session-duration.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-044](prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md) | `users` ([DB-004](DATABASE.md#db-004), [DB-016](DATABASE.md#db-016)) | `frontend/src/features/auth/`, `backend/src/modules/auth/` | Login form, route guard, language switch | [ARCH-003](#arch-003) |
| users | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-002](prds/PRD-002-admin-only-account-provisioning.md), [PRD-003](prds/PRD-003-account-management.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | `users` ([DB-003](DATABASE.md#db-003), [DB-005](DATABASE.md#db-005), [DB-009](DATABASE.md#db-009), [DB-016](DATABASE.md#db-016)) | `frontend/src/features/users/`, `backend/src/modules/users/` | Users table, create/edit/reset dialogs, status badge | [ARCH-003](#arch-003) |
| categories | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-043](prds/PRD-043-initial-category-data.md) | `asset_categories` ([DB-009](DATABASE.md#db-009), [DB-010](DATABASE.md#db-010), [DB-012](DATABASE.md#db-012), [DB-017](DATABASE.md#db-017)) | `frontend/src/features/categories/`, `backend/src/modules/categories/` | Categories table, dialog, empty state | [ARCH-003](#arch-003) |
| assets | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-023](prds/PRD-023-asset-registration-date.md), [PRD-033](prds/PRD-033-map-location-capture.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md), [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md) | `assets` ([DB-002](DATABASE.md#db-002), [DB-006](DATABASE.md#db-006), [DB-007](DATABASE.md#db-007), [DB-011](DATABASE.md#db-011), [DB-013](DATABASE.md#db-013), [DB-018](DATABASE.md#db-018)) | `frontend/src/features/assets/`, `backend/src/modules/assets/` | Assets table, filter bar, asset form, location picker, photo field, nearby alert, soft-delete confirm | [ARCH-003](#arch-003) |
| map | [PRD-024](prds/PRD-024-map-assets-by-status.md), [PRD-025](prds/PRD-025-map-asset-details.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md) | `assets` geography and filters ([DB-006](DATABASE.md#db-006), [DB-011](DATABASE.md#db-011)) | `frontend/src/features/map/`, `backend/src/modules/assets/` (map feed and proximity) | Map view, status markers, legend, details panel, shared filter bar | [ARCH-003](#arch-003) |
| dashboard | [PRD-008](prds/PRD-008-dashboard-visibility.md), [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](prds/PRD-031-dashboard-total-scope.md), [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md) | `assets` + `asset_categories` aggregates ([DB-007](DATABASE.md#db-007), [DB-011](DATABASE.md#db-011)) | `frontend/src/features/dashboard/`, `backend/src/modules/dashboard/` | KPI tiles, category/status breakdown, quick-access cards | [ARCH-003](#arch-003), [ARCH-044](#arch-044) |
| storage | [PRD-020](prds/PRD-020-asset-photo.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md) | `assets.photo_path` ([DB-013](DATABASE.md#db-013)) | `backend/src/modules/storage/` | Photo field in asset form and details | [ARCH-038](#arch-038) |

The `map` feature reads assets through the assets API; there is no separate backend `map` module. Proximity (10 m) and map-feed queries live in the assets module data-access layer ([ARCH-016](#arch-016)).

## Layers and dependency rules

### Frontend

Layers: **app** (router/providers/shell), **features**, **shared/ui** (primitives), **shared/core** (composed components, lib, hooks, stores, i18n, config, types), **styles**.

| Importer → Imported | app | features | shared/ui | shared/core | styles |
|---|---|---|---|---|---|
| app | — | public entry | allowed | allowed | allowed |
| features | forbidden | own + others' `index.ts` | allowed | allowed | forbidden |
| shared/ui | forbidden | forbidden | allowed | allowed (`lib` only) | forbidden |
| shared/core | forbidden | forbidden | forbidden | allowed | forbidden |
| styles | forbidden | forbidden | forbidden | forbidden | allowed |

- Features MUST NOT import `app/` ([ARCH-008](#arch-008)).
- A feature MUST expose a public `index.ts`; other code imports the feature only through it ([ARCH-006](#arch-006)).
- Routing is defined in `frontend/src/app/router.tsx` with React Router; the index route `/` renders the dashboard home for both authenticated roles ([ARCH-039](#arch-039)).
- Design tokens live in `frontend/src/styles/`; components use semantic tokens, never hard-coded palette values ([ARCH-020](#arch-020)).

```mermaid
flowchart TD
  app --> features
  app --> shared
  features --> shared
  features -. public index .-> features
  sharedCore[shared/core] --> sharedUi[shared/ui]
  shared --> styles[styles tokens]
```

### Backend

Layers: **controller** → **service** → **data-access / TypeORM repository**; cross-cutting **guards, pipes, filters, interceptors** in `common/`.

- A controller validates the request DTO, calls its module service, and returns the response DTO; controllers do not query the database directly ([ARCH-005](#arch-005)).
- A module exposes its service; other modules do not import another module's entities ([ARCH-011](#arch-011)).
- Raw SQL is limited to PostGIS and trigram queries in data-access files ([ARCH-013](#arch-013), [ARCH-016](#arch-016)).
- The account status and role are re-read on every protected request; disabled accounts and changed roles are effective on the next request ([ARCH-029](#arch-029), [ARCH-041](#arch-041)).
- Dashboard aggregation is one backend endpoint returning total, every category, and all three statuses with zeros filled ([ARCH-044](#arch-044)).

### Cross-feature rules

- Code moves to `shared/` when two or more features need it ([ARCH-035](#arch-035)).
- Shared validation limits live in each app's shared constants, with the backend authoritative ([ARCH-042](#arch-042)).
- The dependency graph is acyclic; ESLint and review enforce import boundaries ([ARCH-007](#arch-007), [ARCH-034](#arch-034)).

## Naming conventions

| Item | Convention | Example | Rule |
|---|---|---|---|
| Frontend feature folder | kebab-case domain under [`features/`](features/README.md) | `assets/`, `users/` | [ARCH-003](#arch-003) |
| React component file | PascalCase or kebab-case file exporting PascalCase component, consistent with existing prototype | `asset-form.tsx` exports `AssetForm` | [ARCH-026](#arch-026) |
| Hook | `use` prefix, camelCase | `useAssetsQuery` | [ARCH-026](#arch-026) |
| Zustand store | `use<Domain>Store` | `useSessionStore` | [ARCH-032](#arch-032) |
| Backend module | kebab-case domain folder; Nest class `<Domain>Module` | `modules/users/users.module.ts` | [ARCH-009](#arch-009) |
| Backend DTO | `<Action><Domain>Dto` | `CreateUserDto`, `ResetPasswordDto` | [ARCH-017](#arch-017) |
| Database table / column | `snake_case`, plural tables | `asset_categories.name_ar` | [ARCH-018](#arch-018) |
| API route | plural kebab-case resource under `/api/v1` | `/api/v1/asset-categories` | [ARCH-030](#arch-030) |
| Error code | `SCREAMING_SNAKE_CASE` in `error.code` | `USERNAME_TAKEN` | [ARCH-028](#arch-028) |
| Test file | `<name>.spec.ts` for unit/API, `<flow>.spec.ts` under `e2e/` | `e2e/assets.spec.ts` | [ARCH-033](#arch-033) |

## Cross-cutting concerns

- **API contract and OpenAPI:** REST/JSON under `/api/v1`, documented with OpenAPI/Swagger; DTOs validate input and shape responses ([TDR-012](tdrs/TDR-012-rest-api-openapi.md)).
- **Auth transport and session:** signed JWT in an HttpOnly cookie; approved defaults of 30-minute idle timeout and 8-hour absolute lifetime, configurable by environment; per-request account lookup; logout clears the cookie ([TDR-009](tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md)).
- **CSRF:** SameSite=Lax cookie plus allowed Origin/Referer check for mutating requests ([ARCH-037](#arch-037)).
- **Passwords:** Argon2id hashes with per-password salt; policy 8–128 characters, case-sensitive; never logged or returned ([TDR-018](tdrs/TDR-018-password-hashing-argon2id.md)).
- **Validation:** limits and normalization per [Project Technical Specification](engineering-plan/PROJECT-TECHNICAL-SPEC.md#validation-and-input-limits); backend authoritative and frontend mirrors ([TDR-022](tdrs/TDR-022-validation-and-input-limits.md)).
- **Error envelope:** `{ error: { code, message, details? } }`; unauthorized requests return 401/403 with localized message codes ([ARCH-028](#arch-028)).
- **Logging:** structured technical/security logs with request id, route, status, duration, actor id where authenticated; never passwords, cookies, tokens, or full sensitive payloads; no business audit trail ([PRD-044](prds/PRD-044-business-audit-and-technical-logging.md), [ARCH-028](#arch-028)).
- **Search normalization:** backend normalizes Arabic search text (alef/hamza forms, taa marbuta, diacritics, tatweel) into `name_search` without altering stored or displayed names ([DB-011](DATABASE.md#db-011)).
- **Dates:** stored UTC (`timestamptz`), displayed and filtered in Riyadh timezone as Gregorian DD/MM/YYYY ([DB-008](DATABASE.md#db-008), [TDR-019](tdrs/TDR-019-i18n-react-i18next.md)).
- **Soft delete:** all read queries exclude `deleted_at IS NOT NULL`; category-in-use and creator references still see the rows ([ARCH-040](#arch-040)).
- **Storage:** local disk behind a storage interface; uploads directory configured by environment; private serving through authenticated API; replacement is atomic ([ARCH-038](#arch-038)).
- **Configuration:** environment variables validated at startup per app; no secrets in frontend ([ARCH-027](#arch-027), [TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md)).

## Decision log

| ID | Rule (one line) | Source | Status | Options offered | Related | Date |
|---|---|---|---|---|---|---|
| <a id="arch-001"></a>ARCH-001 | Code is organized feature-first (vertical slices) | Open | Approved | A Feature-first; B Layer-first; C Hybrid; D Not decided yet | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-013](prds/PRD-013-asset-core-data-fields.md), [TDR-002](tdrs/TDR-002-react-vite-spa.md), [TDR-007](tdrs/TDR-007-nestjs-v12.md) | 2026-12-16 |
| <a id="arch-002"></a>ARCH-002 | Repository has `frontend/`, `backend/`, `e2e/`, and `SDD/` at the root | Derived | Approved | A One repository with separate `frontend/`, `backend/`, `e2e/`, `SDD/`; B split repositories; C monorepo packages; D Not decided yet | [TDR-010](tdrs/TDR-010-repo-layout-separate-folders.md), [TDR-011](tdrs/TDR-011-scaffolding-clis.md), [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md) | 2026-12-16 |
| <a id="arch-003"></a>ARCH-003 | Domains map to feature folders, backend modules, and tables: auth, users, categories, assets, map, dashboard, storage | Derived | Approved | A Domain names aligned across frontend, backend, and database; B separate naming per layer; C single shared module; D Not decided yet | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md) | 2026-12-16 |
| <a id="arch-004"></a>ARCH-004 | Frontend layers are app / features / shared / styles | Derived | Approved | A app, features, shared, styles; B flat src folder; C route-colocated only; D Not decided yet | [PRD-005](prds/PRD-005-responsive-web-access.md), [TDR-002](tdrs/TDR-002-react-vite-spa.md) | 2026-12-16 |
| <a id="arch-005"></a>ARCH-005 | Backend flows controller → service → data access; controllers never query the database directly | Derived | Approved | A controller → service → data access; B controllers query repositories directly; C repository pattern only; D Not decided yet | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md), [TDR-007](tdrs/TDR-007-nestjs-v12.md) | 2026-12-16 |
| <a id="arch-006"></a>ARCH-006 | Cross-feature use goes through a public entry point (`index.ts` for frontend features; module service for backend modules) | Open | Approved | A Explicit public entry point; B any file may be imported across features; C shared barrel only; D Not decided yet | [TDR-007](tdrs/TDR-007-nestjs-v12.md), [TDR-010](tdrs/TDR-010-repo-layout-separate-folders.md) | 2026-12-16 |
| <a id="arch-007"></a>ARCH-007 | The dependency graph has no cycles | Default | Approved | A No cycles; B allow feature cycles; C no restriction; D Not decided yet | [TDR-010](tdrs/TDR-010-repo-layout-separate-folders.md), [TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md) | 2026-12-16 |
| <a id="arch-008"></a>ARCH-008 | Frontend features never import `app/`; `shared` never imports features | Default | Approved | A Enforce both directions; B allow shared to import features; C no rule; D Not decided yet | [TDR-002](tdrs/TDR-002-react-vite-spa.md), [TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md) | 2026-12-16 |
| <a id="arch-009"></a>ARCH-009 | Backend module anatomy is module, controller, service, DTO, and entities | Default | Approved | A Standard anatomy; B grouped by layer globally; C minimal controllers with inline logic; D Not decided yet | [TDR-007](tdrs/TDR-007-nestjs-v12.md) | 2026-12-16 |
| <a id="arch-010"></a>ARCH-010 | A frontend feature exposes only its `index.ts` public surface | Default | Approved | A `index.ts` only; B deep imports allowed; C package exports; D Not decided yet | [TDR-002](tdrs/TDR-002-react-vite-spa.md) | 2026-12-16 |
| <a id="arch-011"></a>ARCH-011 | A backend module exposes its service (and selected DTOs); entities are not imported across modules | Default | Approved | A Service public surface; B cross-module entity imports allowed; C shared entity package; D Not decided yet | [TDR-007](tdrs/TDR-007-nestjs-v12.md) | 2026-12-16 |
| <a id="arch-012"></a>ARCH-012 | Entities live with their owning backend module under `backend/src/modules/<domain>/entities/` | Derived | Approved | A Entities per owning module; B all entities in one shared folder; C raw SQL only; D Not decided yet | [TDR-013](tdrs/TDR-013-typeorm-migrations.md), [DB-016](DATABASE.md#db-016), [DB-017](DATABASE.md#db-017), [DB-018](DATABASE.md#db-018) | 2026-12-16 |
| <a id="arch-013"></a>ARCH-013 | Data access uses injected TypeORM repositories in services; raw SQL is limited to PostGIS and full-text/trigram queries in data-access files | Open | Approved | A Injected repositories plus isolated raw-SQL data-access files; B raw SQL everywhere; C ORM only without PostGIS raw SQL; D Not decided yet | [TDR-008](tdrs/TDR-008-postgres-postgis.md), [TDR-013](tdrs/TDR-013-typeorm-migrations.md) | 2026-12-16 |
| <a id="arch-014"></a>ARCH-014 | Migrations live in `backend/src/database/migrations/` | Derived | Approved | A Migrations in `backend/src/database/migrations/`; B migrations beside modules; C auto-synchronize schema; D Not decided yet | [TDR-013](tdrs/TDR-013-typeorm-migrations.md), [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md) | 2026-12-16 |
| <a id="arch-015"></a>ARCH-015 | Seeds live in `backend/src/database/seeds/` and are idempotent | Derived | Approved | A Idempotent seeds under `backend/src/database/seeds/`; B seed via migration only; C manual SQL scripts; D Not decided yet | [TDR-013](tdrs/TDR-013-typeorm-migrations.md), [PRD-043](prds/PRD-043-initial-category-data.md) | 2026-12-16 |
| <a id="arch-016"></a>ARCH-016 | PostGIS proximity SQL (`ST_DWithin`, geography distance in metres) lives in the assets module data-access layer | Derived | Approved | A Assets data-access proximity queries; B compute distances in application code; C separate geo microservice; D Not decided yet | [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md), [TDR-008](tdrs/TDR-008-postgres-postgis.md), [DB-006](DATABASE.md#db-006) | 2026-12-16 |
| <a id="arch-017"></a>ARCH-017 | Requests are validated at the boundary by class-validator DTOs with shared limit constants; the backend is authoritative and the frontend mirrors the rules | Derived | Approved | A DTO validation at the boundary with shared constants and frontend mirror; B validate only in services; C frontend-only validation; D Not decided yet | [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md) | 2026-12-16 |
| <a id="arch-018"></a>ARCH-018 | Each database rule is enforced where [`DATABASE.md`](DATABASE.md) says; application services add business checks; constraints are not duplicated loosely | Derived | Approved | A Enforce per DATABASE.md ownership; B application-only checks; C database-only checks; D Not decided yet | [DB-007](DATABASE.md#db-007), [DB-009](DATABASE.md#db-009), [DB-010](DATABASE.md#db-010) | 2026-12-16 |
| <a id="arch-019"></a>ARCH-019 | Frontend and backend types are duplicated per app; OpenAPI is the contract reference and generated types are an optional follow-up | Open | Approved | A Duplicated types with OpenAPI contract reference; B shared types package; C generated client mandatory; D Not decided yet | [TDR-001](tdrs/TDR-001-typescript.md), [TDR-012](tdrs/TDR-012-rest-api-openapi.md), [TDR-005](tdrs/TDR-005-zustand.md) | 2026-12-16 |
| <a id="arch-020"></a>ARCH-020 | Design tokens and theme live in `frontend/src/styles/` and drive Tailwind v4 `@theme` and shadcn variables | Derived | Approved | A Tokens and theme under `frontend/src/styles/`; B inline styles in components; C per-feature theme files; D Not decided yet | [TDR-003](tdrs/TDR-003-tailwind-v4.md), [TDR-004](tdrs/TDR-004-shadcn-ui.md), [PRD-005](prds/PRD-005-responsive-web-access.md) | 2026-12-16 |
| <a id="arch-021"></a>ARCH-021 | shadcn/ui primitives live in `frontend/src/shared/ui/` | Derived | Approved | A shadcn primitives in `shared/ui`; B copy primitives per feature; C third-party kit; D Not decided yet | [TDR-004](tdrs/TDR-004-shadcn-ui.md) | 2026-12-16 |
| <a id="arch-022"></a>ARCH-022 | Composed cross-feature components live in `frontend/src/shared/components/` | Default | Approved | A Shared composed components in `shared/components`; B duplicate per feature; C keep all in `shared/ui`; D Not decided yet | [TDR-004](tdrs/TDR-004-shadcn-ui.md), [PRD-005](prds/PRD-005-responsive-web-access.md) | 2026-12-16 |
| <a id="arch-023"></a>ARCH-023 | Feature-specific components live inside their feature folder | Derived | Approved | A Components inside owning feature; B all components in shared; C route files only; D Not decided yet | [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md) | 2026-12-16 |
| <a id="arch-024"></a>ARCH-024 | Icons come from Lucide; fonts and image assets have fixed folders and never use inline SVG copies of standard icons | Derived | Approved | A Lucide icons and fixed asset folders; B mixed icon sets; C custom icon font; D Not decided yet | [PRD-005](prds/PRD-005-responsive-web-access.md), [PRD-024](prds/PRD-024-map-assets-by-status.md) | 2026-12-16 |
| <a id="arch-025"></a>ARCH-025 | i18n and RTL resources live in `frontend/src/shared/i18n/` with Arabic default and English second locale | Derived | Approved | A Resources under `shared/i18n`; B per-feature locale files; C inline strings; D Not decided yet | [PRD-004](prds/PRD-004-arabic-first-language-and-switching.md), [PRD-042](prds/PRD-042-date-display-and-timezone.md), [TDR-019](tdrs/TDR-019-i18n-react-i18next.md) | 2026-12-16 |
| <a id="arch-026"></a>ARCH-026 | Naming follows the conventions table (files, classes, hooks, DTOs, tables, CSS tokens) | Default | Approved | A Conventions table enforced; B ad hoc naming; C different convention per feature; D Not decided yet | [TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-001](tdrs/TDR-001-typescript.md) | 2026-12-16 |
| <a id="arch-027"></a>ARCH-027 | Configuration and environment are read through one module per app (`backend/src/config/`, `frontend/src/shared/config/`); no secrets in frontend | Default | Approved | A One config module per app; B direct `process.env`/`import.meta.env` across code; C config file committed with secrets; D Not decided yet | [TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md) | 2026-12-16 |
| <a id="arch-028"></a>ARCH-028 | Errors use one envelope `{{ error: {{ code, message, details? }} }}` returned by a global backend filter and rendered by the frontend | Open | Approved | A Unified error envelope; B framework default errors; C per-module error formats; D Not decided yet | [PRD-007](prds/PRD-007-unauthorized-access-handling.md), [TDR-012](tdrs/TDR-012-rest-api-openapi.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md) | 2026-12-16 |
| <a id="arch-029"></a>ARCH-029 | Authentication is enforced by guards plus a per-request account status/role check; admin routes are protected on the backend and mirrored by frontend route guards | Derived | Approved | A Guards plus per-request account check; B frontend-only guards; C trust JWT claims until expiry; D Not decided yet | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-010](prds/PRD-010-session-duration.md), [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md) | 2026-12-16 |
| <a id="arch-030"></a>ARCH-030 | HTTP uses Axios in `shared/lib/api` with per-feature query keys and TanStack Query cache invalidation on mutations | Open | Approved | A Axios + TanStack Query per-feature keys; B manual fetch in every component; C global store for server data; D Not decided yet | [TDR-006](tdrs/TDR-006-tanstack-query.md), [TDR-012](tdrs/TDR-012-rest-api-openapi.md), [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-029](prds/PRD-029-dashboard-indicators.md) | 2026-12-16 |
| <a id="arch-031"></a>ARCH-031 | Routing uses React Router in `frontend/src/app/router.tsx` with lazy feature routes | Open | Approved | A React Router with lazy routes in `app/router.tsx`; B single-page tab state without URLs; C Next.js file routing; D Not decided yet | [TDR-002](tdrs/TDR-002-react-vite-spa.md), [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md) | 2026-12-16 |
| <a id="arch-032"></a>ARCH-032 | Zustand is used for client/session/UI state only; server data stays in TanStack Query | Derived | Approved | A Zustand for UI/session state only and TanStack Query for server state; B all state in Zustand; C all state in React Context; D Not decided yet | [TDR-005](tdrs/TDR-005-zustand.md), [TDR-006](tdrs/TDR-006-tanstack-query.md), [PRD-004](prds/PRD-004-arabic-first-language-and-switching.md) | 2026-12-16 |
| <a id="arch-033"></a>ARCH-033 | Unit and API tests are colocated or in `backend/test/`; browser end-to-end tests live in `e2e/` | Default | Approved | A Colocated unit/API tests and `e2e/` for Playwright; B one test folder at root; C manual testing only; D Not decided yet | [TDR-020](tdrs/TDR-020-testing-strategy.md), [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md) | 2026-12-16 |
| <a id="arch-034"></a>ARCH-034 | Import boundaries are enforced by ESLint rules plus code review | Open | Approved | A ESLint boundary rules plus review; B review only; C no boundary enforcement; D Not decided yet | [TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md) | 2026-12-16 |
| <a id="arch-035"></a>ARCH-035 | Code moves to `shared/` when two or more features need it | Default | Approved | A Shared after second consumer; B move everything to shared early; C allow duplication; D Not decided yet | [TDR-004](tdrs/TDR-004-shadcn-ui.md), [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md) | 2026-12-16 |
| <a id="arch-036"></a>ARCH-036 | The account domain is named `users` in code and UI routes while the product language says accounts | Open | Approved | A `users` for code/routes and accounts in product copy; B rename the domain to accounts everywhere; C mixed naming; D Not decided yet | [PRD-003](prds/PRD-003-account-management.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="arch-037"></a>ARCH-037 | Mutating requests require a SameSite=Lax session cookie and an allowed Origin/Referer check; state-changing GET requests are not used | Open | Approved | A SameSite=Lax HttpOnly cookie plus Origin/Referer check on mutations; B no origin check; C bearer tokens in localStorage; D Not decided yet | [PRD-046](prds/PRD-046-security-requirements-baseline.md), [TDR-009](tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md) | 2026-12-16 |
| <a id="arch-038"></a>ARCH-038 | Asset photos are optional JPG/PNG files up to 5 MB stored behind a storage abstraction, served privately through the API, replaced atomically, and retained with soft-deleted assets | Derived | Approved | A Local storage abstraction + private serving + atomic replace + retain with soft-deleted asset; B store image bytes in the database; C public uploads directory with direct static paths; D Not decided yet | [PRD-020](prds/PRD-020-asset-photo.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md), [TDR-016](tdrs/TDR-016-photo-storage-local-disk.md), [DB-013](DATABASE.md#db-013) | 2026-12-16 |
| <a id="arch-039"></a>ARCH-039 | Both roles land on `/` which renders the dashboard home; the Viewer navigation includes dashboard, assets, and map; there is no role-based redirect to assets | Derived | Approved | A `/` dashboard home for both roles; B Viewer redirected to `/assets`; C separate role home pages; D Not decided yet | [PRD-008](prds/PRD-008-dashboard-visibility.md), [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md) | 2026-12-16 |
| <a id="arch-040"></a>ARCH-040 | Soft-deleted assets are excluded in backend queries by `deleted_at IS NULL`; category-in-use checks include them | Derived | Approved | A Explicit backend exclusion + unfiltered category-in-use check; B database views only; C frontend filtering only; D Not decided yet | [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md), [DB-007](DATABASE.md#db-007) | 2026-12-16 |
| <a id="arch-041"></a>ARCH-041 | Accounts are never deleted; status (`active`/`inactive`) and role changes take effect on the next protected request; there is no forced-password-change state | Derived | Approved | A Status/role check per request with no delete and no must-change flag; B delete accounts; C invalidate sessions only on expiry; D Not decided yet | [PRD-003](prds/PRD-003-account-management.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-010](prds/PRD-010-session-duration.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md) | 2026-12-16 |
| <a id="arch-042"></a>ARCH-042 | Validation limits are defined once in each app and mirrored; the backend rejects invalid input with field-specific codes and localized messages | Derived | Approved | A Central limit constants and field-level errors; B inline magic numbers per DTO; C database constraints only; D Not decided yet | [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md) | 2026-12-16 |
| <a id="arch-043"></a>ARCH-043 | Map location capture uses Leaflet with configurable tile URL, optional device-GPS shortcut, Saudi-Arabia bounds validation, and a non-blocking 10 m same-category nearby warning | Derived | Approved | A Leaflet + pin + optional GPS + bounds check + 10 m warning; B commercial geocoding provider; C address text only; D Not decided yet | [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-024](prds/PRD-024-map-assets-by-status.md), [PRD-033](prds/PRD-033-map-location-capture.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md), [TDR-015](tdrs/TDR-015-leaflet-openstreetmap.md) | 2026-12-16 |
| <a id="arch-044"></a>ARCH-044 | Dashboard aggregates are computed by one backend endpoint per dashboard load: total non-deleted assets, counts by every category including zeros, and counts by all three statuses including zeros | Derived | Approved | A Single backend aggregate endpoint with zero-filled groups; B frontend aggregates full asset list; C several endpoints per widget; D Not decided yet | [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](prds/PRD-031-dashboard-total-scope.md), [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md) | 2026-12-16 |

## Approval status

All decisions [ARCH-001](#arch-001) to [ARCH-044](#arch-044) are `Approved` by the technical owner on 2026-12-16 in the Engineering Planning & Technical Specifications stage ([approval record](open-questions/APPROVALS-2026-12-16.md)). Product Design and [DS-001](design-system/README.md#ds-001) to [DS-039](design-system/README.md#ds-039) were approved separately on 2026-12-16, and [DS-040](design-system/README.md#ds-040) was approved on 2026-12-18 (superseding [DS-011](design-system/README.md#ds-011)). The frozen v1 code at the repository root is reference material only; no application change is made before task gates pass with Ready tasks.

## Blocked

None.

## Verification

- Every path named in the domain map and folder structure exists or is created by a planned task after approval.
- ESLint boundary rules and `tsc --noEmit` pass on both apps once implemented.
- Protected endpoints reject disabled accounts and role changes on the next request.
- Soft-deleted assets do not appear in list, search, map, or dashboard responses, and still block category deletion.
- Dashboard endpoint returns every category and all three statuses, including zeros.

## v1 traceability

| v1 decision area | v1 reference | v2 classification |
|---|---|---|
| Feature-first structure, folder layout, module anatomy | v1 [ARCH-001](#arch-001) to [ARCH-018](#arch-018), [ARCH-026](#arch-026), [ARCH-027](#arch-027) | Reuse (rules retained) |
| Type sharing and API boundary | v1 [ARCH-019](#arch-019) | Reuse; OpenAPI contract remains reference |
| Tokens, primitives, shared components | v1 [ARCH-020](#arch-020) to [ARCH-025](#arch-025), [ARCH-035](#arch-035) | Reuse/Adjust (v2 token and component updates in design system) |
| Auth guards, admin naming, error envelope, Axios/Query | v1 [ARCH-028](#arch-028) to [ARCH-032](#arch-032), [ARCH-036](#arch-036) | Adjust: `/` dashboard home replaces role redirect; users domain name kept |
| CSRF and cookie rules | v1 [ARCH-037](#arch-037) | Reuse |
| Photo storage | v1 [ARCH-038](#arch-038) | Adjust: optional photo, retained with soft-deleted assets |
| Role landing | v1 [ARCH-039](#arch-039) (System Admin dashboard home, Viewer redirected to assets) | Remove/Replace: both roles land on dashboard home ([ARCH-039](#arch-039)) |
| v1 hard delete of accounts and assets | v1 code and DATABASE [DB-003](DATABASE.md#db-003)/[DB-007](DATABASE.md#db-007) | Remove: accounts never deleted; assets soft-deleted ([ARCH-040](#arch-040), [ARCH-041](#arch-041)) |
| New validation, map, dashboard aggregation rules | — | New ([ARCH-042](#arch-042) to [ARCH-044](#arch-044)) |
