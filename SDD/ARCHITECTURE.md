# Architecture

## Purpose and inputs

This is the single architecture record for GeoWathiq (جيو واثق): where every kind
of file lives, how it is named, and which layer may depend on which. It follows
the Approved specs: [TDR-001](tdrs/TDR-001-typescript.md)–[TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md),
[PRD-001](prds/PRD-001-user-roles-and-permissions.md)–[PRD-037](prds/PRD-037-role-based-landing-dashboard-home.md),
[SDD/DATABASE.md](DATABASE.md) ([DB-001](DATABASE.md#db-001)–[DB-014](DATABASE.md#db-014)), and the
[design system](design-system/README.md) ([DS-001](design-system/README.md#ds-001)–[DS-032](design-system/README.md#ds-032)). All inputs were
present. No section is omitted. Names of tables/modules/components match their
specs; the one naming difference (`accounts` vs `users`) is resolved by
[ARCH-036](#decision-log).

## Architecture at a glance

- **Style:** feature-first (vertical slices) with a shared layer and explicit
  layer dependencies. [ARCH-001](#decision-log)
- **Stack (from TDRs):** TypeScript ([TDR-001](tdrs/TDR-001-typescript.md)) · React + Vite SPA ([TDR-002](tdrs/TDR-002-react-vite-spa.md)) ·
  Tailwind v4 ([TDR-003](tdrs/TDR-003-tailwind-v4.md)) · shadcn/ui ([TDR-004](tdrs/TDR-004-shadcn-ui.md)) · Zustand ([TDR-005](tdrs/TDR-005-zustand.md)) · TanStack
  Query ([TDR-006](tdrs/TDR-006-tanstack-query.md)) · NestJS v12 ([TDR-007](tdrs/TDR-007-nestjs-v12.md)) · PostgreSQL + PostGIS ([TDR-008](tdrs/TDR-008-postgres-postgis.md)) ·
  HTTP-only cookie auth ([TDR-009](tdrs/TDR-009-http-only-cookie-auth.md)) · TypeORM ([TDR-013](tdrs/TDR-013-typeorm-migrations.md)) · Leaflet/OSM ([TDR-015](tdrs/TDR-015-leaflet-openstreetmap.md)) ·
  react-i18next ([TDR-019](tdrs/TDR-019-i18n-react-i18next.md)) · Vitest/Jest/Playwright ([TDR-020](tdrs/TDR-020-testing-strategy.md)) · ESLint + Prettier
  ([TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md)).
- **Key principles:**
  1. Features own their code; cross-feature use goes through a public entry
     point. [ARCH-006](#decision-log)
  2. Backend: controller → service → TypeORM repositories, no layers skipped.
     [ARCH-005](#decision-log)
  3. The database rules in `SDD/DATABASE.md` are enforced where that file says,
     not duplicated. [ARCH-018](#decision-log)
  4. Design tokens and theme are owned in one place, consumed via semantic
     tokens. [ARCH-020](#decision-log)
  5. Types are duplicated per app with OpenAPI as the contract reference.
     [ARCH-019](#decision-log)

## Folder structure

```text
GeoWathiq/
├── SDD/                       # specs and plan only, never code [ARCH-002]
├── frontend/                  # React SPA (Vite + TS) [ARCH-002]
│   ├── src/
│   │   ├── app/               # composition root: router, providers, shell [ARCH-004]
│   │   ├── features/          # one folder per domain [ARCH-001]
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── categories/
│   │   │   ├── assets/
│   │   │   ├── map/
│   │   │   └── dashboard/
│   │   ├── shared/
│   │   │   ├── ui/            # shadcn primitives (design system) [ARCH-021]
│   │   │   ├── components/    # composed shared components [ARCH-022]
│   │   │   ├── lib/           # axios client, query client, formatters [ARCH-030]
│   │   │   ├── hooks/         # cross-feature hooks [ARCH-035]
│   │   │   ├── stores/        # cross-feature Zustand stores [ARCH-032]
│   │   │   ├── i18n/          # react-i18next config + locales [ARCH-025]
│   │   │   ├── config/        # VITE_ env access [ARCH-027]
│   │   │   └── types/         # cross-feature UI types [ARCH-019]
│   │   ├── styles/            # Tailwind @theme + globals [ARCH-020]
│   │   └── main.tsx           # entry: mounts app, imports globals
│   ├── index.html
│   └── vite.config.ts
├── backend/                   # NestJS v12 API [ARCH-002]
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── config/            # env + validation [ARCH-027]
│   │   ├── common/            # guards, filters, interceptors, pipes, decorators
│   │   ├── database/          # data-source, migrations/, seeds/ [ARCH-014]
│   │   └── modules/           # one nest module per domain [ARCH-001]
│   │       ├── auth/
│   │       ├── users/
│   │       ├── categories/
│   │       ├── assets/
│   │       ├── dashboard/
│   │       └── storage/
│   └── test/                  # Supertest e2e [ARCH-033]
├── e2e/                       # Playwright black-box tests [ARCH-033]
└── SDD/ARCHITECTURE.md        # this file
```

## Domain map

| Domain | PRDs | Data (`SDD/DATABASE.md`) | Module path | Key UI components (design system) | Rule |
|---|---|---|---|---|---|
| auth | [PRD-006](prds/PRD-006-login-identifier-and-authentication.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-010](prds/PRD-010-session-persistence-until-logout.md), [PRD-011](prds/PRD-011-admin-created-initial-password.md) | `users` ([DB-001](DATABASE.md#db-001)–[DB-009](DATABASE.md#db-009)) | `frontend/src/features/auth/`, `backend/src/modules/auth/` | Login form, App shell, Language switch | [ARCH-003](#decision-log) |
| users | [PRD-002](prds/PRD-002-admin-only-account-provisioning.md), [PRD-012](prds/PRD-012-account-core-fields.md), [PRD-032](prds/PRD-032-account-deletion-creator-protection.md) | `users` ([DB-003](DATABASE.md#db-003), [DB-004](DATABASE.md#db-004)) | `frontend/src/features/users/`, `backend/src/modules/users/` | Table, Dialog, Form field, Badge | [ARCH-003](#decision-log) |
| categories | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md) | `asset_categories` ([DB-009](DATABASE.md#db-009), [DB-010](DATABASE.md#db-010), [DB-012](DATABASE.md#db-012)) | `frontend/src/features/categories/`, `backend/src/modules/categories/` | Table, Dialog, Form field | [ARCH-003](#decision-log) |
| assets | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-018](prds/PRD-018-asset-deletion.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-023](prds/PRD-023-asset-registration-date.md), [PRD-033](prds/PRD-033-map-location-capture.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md) | `assets` ([DB-002](DATABASE.md#db-002), [DB-006](DATABASE.md#db-006)–[DB-011](DATABASE.md#db-011), [DB-013](DATABASE.md#db-013)) | `frontend/src/features/assets/`, `backend/src/modules/assets/` | Table, Filter bar, Asset form, Photo upload, pin capture, nearby Alert | [ARCH-003](#decision-log) |
| map | [PRD-024](prds/PRD-024-map-assets-by-status.md), [PRD-025](prds/PRD-025-map-asset-details.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md) | `assets` geography ([DB-006](DATABASE.md#db-006)) | `frontend/src/features/map/`, `backend/src/modules/assets/` (proximity) | Map, marker, popup | [ARCH-003](#decision-log) |
| dashboard | [PRD-008](prds/PRD-008-dashboard-visibility-admin-only.md), [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](prds/PRD-031-dashboard-total-scope.md), [PRD-037](prds/PRD-037-role-based-landing-dashboard-home.md) | `assets` + `asset_categories` ([DB-010](DATABASE.md#db-010)) | `frontend/src/features/dashboard/`, `backend/src/modules/dashboard/` | KPI card, chart, Table, quick-access cards | [ARCH-003](#decision-log) |

The `map` feature reads assets through the assets API; there is no separate
backend `map` module. Proximity (50 m) lives in the assets module. [[ARCH-003](#arch-003)]

## Layers and dependency rules

### Frontend

Layers: **app** (router/providers/shell), **features**, **shared/ui**
(primitives), **shared/core** (components, lib, hooks, stores, i18n, config,
types), **styles**.

| Importer \ Imported | app | features | shared/ui | shared/core | styles |
|---|---|---|---|---|---|
| app | - | ✅ public | ✅ | ✅ | ✅ |
| features | ❌ | ✅ own + others' `index.ts` | ✅ | ✅ | ❌ |
| shared/ui | ❌ | ❌ | ✅ | ✅ (`lib` only) | ❌ |
| shared/core | ❌ | ❌ | ❌ | ✅ | ❌ |
| styles | ❌ | ❌ | ❌ | ❌ | ✅ |

```mermaid
flowchart TD
  app --> features
  app --> shared
  features --> shared
  features -.public index.-> features
  shared/ui --> lib[shared/lib]
```

- Features MUST NOT import `app/`. [[ARCH-008](#arch-008)]
- A feature MUST expose a public `index.ts`; other code imports the feature only
  through it. [[ARCH-006](#arch-006)]
- Routing is defined in `frontend/src/app/router.tsx` with React Router; admin
  routes are wrapped by the auth guard. The index route `/` is the role landing:
  a System Admin renders the lazy dashboard home and a Viewer is redirected to
  `/assets`; `/dashboard` redirects a System Admin to `/` and stays
  admin-guarded. [[ARCH-031](#arch-031)] [[ARCH-039](#arch-039)]
- `shared/*` MUST NOT import any feature. [[ARCH-008](#arch-008)]
- No dependency cycles. [[ARCH-007](#arch-007)]

Allowed:
`features/assets/pages/AssetListPage.tsx` → `shared/ui/button`, `shared/lib/api`.
Forbidden:
`shared/components/PageHeader.tsx` → `features/assets/...`;
`features/map/...` → `features/assets/components/AssetTable` (import
`features/assets` index instead).

### Backend

Layers: **controller**, **service**, **data access** (TypeORM `Repository<T>`,
raw PostGIS queries), **common** (guards/filters/interceptors/pipes/decorators),
**config**, **database** (data-source, migrations, seeds).

| Importer \ Imported | controller | service | data access | common | config | database |
|---|---|---|---|---|---|---|
| controller | - | ✅ | ❌ | ✅ | ❌ | ❌ |
| service | ❌ | ✅ own / others' exported service | ✅ own | ✅ | ✅ | ❌ |
| data access | ❌ | ❌ | ✅ own | ✅ | ✅ | ❌ |
| common | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| config | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| database | ❌ | ❌ | ✅ entities | ❌ | ✅ | ✅ |

```mermaid
flowchart TD
  c[controller] --> s[service]
  s --> d[data access]
  d --> db[(PostgreSQL + PostGIS)]
  s --> common
  c --> common
  s --> config
```

- Controllers MUST delegate to a service and MUST NOT touch repositories or
  `data-source`. [[ARCH-005](#arch-005)]
- A service MUST NOT call another module's data access or import its entity; it
  uses that module's exported service. [[ARCH-006](#arch-006)]
- `common/` MUST NOT import controllers, services, or data access. [[ARCH-008](#arch-008)]
- No dependency cycles. [[ARCH-007](#arch-007)]

Allowed:
`modules/assets/assets.controller.ts` → `modules/assets/assets.service`;
`modules/assets/assets.service.ts` → `modules/categories/categories.service`
(exported) for category checks.
Forbidden:
`modules/dashboard/dashboard.service.ts` → `modules/assets/entities/asset.entity`;
`modules/auth/auth.service.ts` → `modules/users/users.repository`.

## Feature / module anatomy

### Frontend feature

```text
features/<feature>/
├── api/           # axios calls + TanStack Query hooks [ARCH-030]
├── components/    # feature-only components [ARCH-023]
├── hooks/         # feature-only hooks
├── pages/         # route components
├── stores/        # feature-local Zustand (optional) [ARCH-032]
├── types.ts       # feature DTO types (duplicated) [ARCH-019]
├── index.ts       # public surface [ARCH-010]
└── *.test.tsx     # colocated unit tests [ARCH-033]
```

`index.ts` exports only what other features/routes need (pages, hooks, types);
internal components and stores stay private. Barrel files are limited to this
one `index.ts` per feature. [[ARCH-010](#arch-010)]

### Backend module

```text
modules/<module>/
├── <module>.module.ts       # wiring; imports own providers [ARCH-009]
├── <module>.controller.ts   # HTTP + DTO validation [ARCH-017]
├── <module>.service.ts      # business rules + injected repositories [ARCH-013]
├── dto/                     # class-validator request DTOs [ARCH-017]
├── entities/                # TypeORM entities for this module's table [ARCH-012]
├── data-access/             # raw PostGIS/proximity queries (only if needed) [ARCH-016]
└── *.spec.ts                # colocated unit tests [ARCH-033]
```

The module's public surface is its **exported service** (and DTOs it intentionally
exposes). Entities and repositories are private. [[ARCH-011](#arch-011)]

## Data-layer placement

| Artifact | Location | Rule enforced here (per `SDD/DATABASE.md`) | Rule |
|---|---|---|---|
| Entities | `backend/src/modules/<module>/entities/*.entity.ts` | structure, types, enums ([DB-001](DATABASE.md#db-001), [DB-005](DATABASE.md#db-005), [DB-006](DATABASE.md#db-006)) | [ARCH-012](#decision-log) |
| Repositories / queries | Injected `Repository<T>` inside `*.service.ts`; no custom repository classes | data access and simple business filters | [ARCH-013](#decision-log) |
| PostGIS proximity query | `backend/src/modules/assets/data-access/proximity.query.ts` | 50 m nearby check ([DB-006](DATABASE.md#db-006), [DB-011](DATABASE.md#db-011); [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md)) | [ARCH-016](#decision-log) |
| Migrations | `backend/src/database/migrations/` | schema, indexes, constraints ([DB-001](DATABASE.md#db-001)–[DB-011](DATABASE.md#db-011)) | [ARCH-014](#decision-log) |
| Seeds | `backend/src/database/seeds/` | initial admin + example categories ([DB-004](DATABASE.md#db-004), [DB-012](DATABASE.md#db-012)) | [ARCH-015](#decision-log) |
| DTOs + validation | `backend/src/modules/<module>/dto/*.dto.ts` | request shape; class-validator | [ARCH-017](#decision-log) |
| Shared DB config | `backend/src/database/data-source.ts`, `backend/src/config/` | connection, PostGIS extension | [ARCH-027](#decision-log) |
| Frontend DTO types | `frontend/src/features/<feature>/types.ts` | duplicated types; OpenAPI is the reference | [ARCH-019](#decision-log) |

Where each business rule is enforced (database, service, or UI) is owned by
[SDD/DATABASE.md](DATABASE.md); this architecture only places the code and MUST
NOT restate the rule. [[ARCH-018](#arch-018)]

## Design-system placement

| Artifact | Location | Who may import it | Rule |
|---|---|---|---|
| Tokens and theme (`@theme`, CSS variables) | `frontend/src/styles/theme.css` | imported once by `main.tsx` / app entry | [ARCH-020](#decision-log) |
| Global styles | `frontend/src/styles/globals.css` | app entry only | [ARCH-020](#decision-log) |
| Base UI primitives (shadcn copies) | `frontend/src/shared/ui/` | features, `shared/components` | [ARCH-021](#decision-log) |
| Composed shared components | `frontend/src/shared/components/` | features, `app` | [ARCH-022](#decision-log) |
| Feature components | `frontend/src/features/<feature>/components/` | own feature only | [ARCH-023](#decision-log) |
| Icons | `lucide-react`; local marker assets in `frontend/src/shared/assets/` | features, shared | [ARCH-024](#decision-log) |
| Fonts | Google Fonts CDN (`<link>` in `frontend/index.html`), families declared in `frontend/src/styles/theme.css` | global styles | [ARCH-024](#decision-log), [DS-021](design-system/README.md#ds-021) |
| RTL / i18n resources | `frontend/src/shared/i18n/` (`index.ts`, `locales/{ar,en}/`) | app, features | [ARCH-025](#decision-log) |

Token values and component specs are owned by the
[design system](design-system/README.md); this file only places them. [[ARCH-020](#arch-020)]

## Naming conventions

| Kind | Pattern | Example | Rule |
|---|---|---|---|
| Feature / module folder | lowercase domain noun | `assets/`, `users/`, `dashboard/` | [ARCH-026](#decision-log) |
| React feature component | PascalCase file + export | `AssetForm.tsx` | [ARCH-026](#decision-log) |
| shadcn primitive | kebab-case file | `shared/ui/button.tsx` | [ARCH-026](#decision-log) |
| Hook | `use` + PascalCase, `.ts` | `useAssets.ts` | [ARCH-026](#decision-log) |
| API module / query keys | `<feature>.api.ts` / `<feature>.keys.ts` | `assets.api.ts` | [ARCH-030](#decision-log) |
| Zustand store | `<scope>.store.ts` | `session.store.ts` | [ARCH-032](#decision-log) |
| Nest module/controller/service | `<name>.module.ts` / `.controller.ts` / `.service.ts` | `assets.controller.ts` | [ARCH-026](#decision-log) |
| Nest entity / DTO / guard | `<name>.entity.ts` / `*.dto.ts` / `<name>.guard.ts` | `asset.entity.ts` | [ARCH-026](#decision-log) |
| Frontend unit test | colocated `*.test.ts(x)` | `AssetForm.test.tsx` | [ARCH-033](#decision-log) |
| Backend unit test | colocated `*.spec.ts` | `assets.service.spec.ts` | [ARCH-033](#decision-log) |
| Backend e2e / Playwright | `backend/test/*.e2e-spec.ts` / `e2e/*.spec.ts` | `e2e/assets.spec.ts` | [ARCH-033](#decision-log) |
| Types | `types.ts` per feature; DTO classes per module | `features/assets/types.ts` | [ARCH-019](#decision-log) |
| Identifiers | PascalCase types/components; camelCase functions/vars | `Asset`, `loadAssets()` | [ARCH-026](#decision-log) |
| Env vars | `SCREAMING_SNAKE_CASE`; frontend `VITE_` prefix | `DATABASE_URL`, `VITE_API_URL` | [ARCH-027](#decision-log) |
| DB tables/columns | owned by `SDD/DATABASE.md` (snake_case, plural) | `assets`, `created_at` | [ARCH-018](#decision-log) |
| API routes | `/api/v1/<plural-resource>`, kebab-case | `/api/v1/asset-categories` | [ARCH-019](#decision-log) |

## Cross-cutting concerns

| Concern | Where it lives | Who may use it | Rule |
|---|---|---|---|
| Config / env | `backend/src/config/` (validated, injected); `frontend/src/shared/config/` | services via `ConfigService`; app/features via config module only | [ARCH-027](#decision-log) |
| Errors (backend) | `backend/src/common/filters/http-exception.filter.ts` → `{ error: { code, message, details? } }` | registered globally in `main.ts` | [ARCH-028](#decision-log) |
| Errors (frontend) | `frontend/src/shared/lib/api/` axios interceptor | all feature API calls | [ARCH-028](#decision-log) |
| Logging | `backend/src/common/interceptors/` using Nest `Logger` | global | [ARCH-028](#decision-log) |
| Auth / permissions | `backend/src/modules/auth/` + `common/guards/` (`JwtAuthGuard`, `RolesGuard`, `MustChangePasswordGuard`, per-request user check); `frontend/src/features/auth/` + route guard in `app/router.tsx` | guards decorate controllers; router guards wrap admin routes | [ARCH-029](#decision-log) |
| CSRF protection | `backend/src/common/guards/` + CORS config in `main.ts` | all mutating routes | `SameSite=Lax` cookie + Origin/Referer allowlist for POST/PATCH/DELETE; reject absent/mismatched origins with 403 [ARCH-037](#decision-log) |
| Session client state | `frontend/src/shared/stores/session.store.ts` (Zustand) | app, features | [ARCH-032](#decision-log) |
| Server state | TanStack Query hooks in `features/<feature>/api/` | own feature | [ARCH-032](#decision-log) |
| Validation | backend DTOs (class-validator); frontend form schemas inside the feature form (shadcn `Form`) | boundary only | [ARCH-017](#decision-log) |
| i18n / RTL | `frontend/src/shared/i18n/`; `dir`/`lang` on `<html>` | app, features | [ARCH-025](#decision-log) |
| Shared types | duplicated: `backend/.../dto/` and `frontend/.../types.ts`; OpenAPI is the reference | each app | [ARCH-019](#decision-log) |
| Uploaded photos | `backend/src/modules/storage/` (local disk storage abstraction); uploads dir outside `src`; JPEG/PNG/WebP ≤ 5 MiB under `assets/<asset-id>/`, old file removed on replace/delete | assets service | [ARCH-027](#decision-log), [ARCH-038](#arch-038), [DB-013](DATABASE.md#db-013) |
| `utils`/`helpers` | `shared/lib/` (frontend), `common/` (backend) — each file has a clear name; no generic `utils.ts` dumping ground | shared/app | [ARCH-035](#decision-log) |

## Where does X go?

| I am adding a … | Put it in … | It may import from … |
|---|---|---|
| New screen for an existing feature | `frontend/src/features/<feature>/pages/` | feature `api`/`components`, `shared/*` |
| New reusable UI block used by 2+ features | `frontend/src/shared/components/` | `shared/ui`, `shared/lib` |
| New design-system primitive | `frontend/src/shared/ui/` (via shadcn) | `shared/lib` only |
| New API call / query hook | `frontend/src/features/<feature>/api/` | `shared/lib/api` |
| New backend endpoint | `backend/src/modules/<module>/<module>.controller.ts` + DTO | own service |
| New business rule | `backend/src/modules/<module>/<module>.service.ts` | own data access, other exported services |
| New table/column | Migration in `backend/src/database/migrations/` + entity in the owning module | — |
| Seed data | `backend/src/database/seeds/` | entities, config |
| New shared guard/filter | `backend/src/common/` | config |
| New translation string | `frontend/src/shared/i18n/locales/{ar,en}/` | — |
| New cross-feature client state | `frontend/src/shared/stores/` | `shared/lib` |
| New Playwright test | `e2e/` | running app only |

## Enforcement

| Rule family | How it is checked |
|---|---|
| Import boundaries / layer direction | ESLint import-boundary rules (`eslint-plugin-boundaries` or `import/no-restricted-paths`) configured per the matrix; **[TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md)** supplies ESLint. [[ARCH-034](#arch-034)] |
| Naming / lint / format | ESLint + Prettier + `tsc --noEmit` ([TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md)). [[ARCH-026](#arch-026)] |
| Type duplication drift | OpenAPI spec diff + review (manual until CI). [[ARCH-019](#arch-019)] |
| Business rules | Automated tests at the layer that owns the rule (DATABASE.md); see `SDD/DATABASE.md`. [[ARCH-018](#arch-018)] |
| Schema / migrations | TypeORM migration run; migrations reviewed together with the entity. [[ARCH-014](#arch-014)] |
| Accessibility / RTL | Manual checklist from the design system during task review; axe smoke where available. [[ARCH-025](#arch-025)] |
| Cross-feature imports | ESLint boundary rule; PR review confirms public `index.ts` use. [[ARCH-006](#arch-006)] |
| Everything else | Manual review only (CI is deferred with hosting, [TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md)). [[ARCH-034](#arch-034)] |

## Decision log

| ID | Rule (one line) | Source | Status | Options offered (recommended ⭐, chosen ✅) | Related | Date |
|---|---|---|---|---|---|---|
| <a id="arch-001"></a>ARCH-001 | Code is organized feature-first | Open | Approved | A ⭐✅ Feature-first; B Layer-first; C Hybrid; D Not decided yet | [TDR-002](tdrs/TDR-002-react-vite-spa.md), [TDR-007](tdrs/TDR-007-nestjs-v12.md) | 2026-12-11 |
| <a id="arch-002"></a>ARCH-002 | Repo has `frontend/`, `backend/`, `e2e/`, `SDD/` | Derived | Approved | Derived from [TDR-010](tdrs/TDR-010-repo-layout-separate-folders.md), [TDR-011](tdrs/TDR-011-scaffolding-clis.md), [TDR-020](tdrs/TDR-020-testing-strategy.md); no options were offered | [TDR-010](tdrs/TDR-010-repo-layout-separate-folders.md), [TDR-011](tdrs/TDR-011-scaffolding-clis.md), [TDR-020](tdrs/TDR-020-testing-strategy.md) | 2026-12-11 |
| <a id="arch-003"></a>ARCH-003 | Domains map to modules and tables | Derived | Approved | Derived from the PRDs and `SDD/DATABASE.md`; no options were offered | [PRD-001](prds/PRD-001-user-roles-and-permissions.md)–[PRD-035](prds/PRD-035-forced-initial-password-change.md), DATABASE.md | 2026-12-11 |
| <a id="arch-004"></a>ARCH-004 | Frontend layers are app / features / shared / styles | Derived | Approved | Derived from [TDR-002](tdrs/TDR-002-react-vite-spa.md); no options were offered | [TDR-002](tdrs/TDR-002-react-vite-spa.md) | 2026-12-11 |
| <a id="arch-005"></a>ARCH-005 | Backend flows controller → service → data access | Derived | Approved | Derived from [TDR-007](tdrs/TDR-007-nestjs-v12.md) and [TDR-013](tdrs/TDR-013-typeorm-migrations.md); no options were offered | [TDR-007](tdrs/TDR-007-nestjs-v12.md), [TDR-013](tdrs/TDR-013-typeorm-migrations.md) | 2026-12-11 |
| <a id="arch-006"></a>ARCH-006 | Cross-feature/module use goes through a public entry point | Open | Approved | A ⭐✅ Public index only; B Direct imports allowed; C No cross-feature imports; D Not decided yet | [TDR-002](tdrs/TDR-002-react-vite-spa.md), [TDR-007](tdrs/TDR-007-nestjs-v12.md) | 2026-12-11 |
| <a id="arch-007"></a>ARCH-007 | The dependency graph has no cycles | Default | Approved | Assumed default, confirmed by the user | — | 2026-12-11 |
| <a id="arch-008"></a>ARCH-008 | Frontend features never import `app/`; `shared` never imports features | Default | Approved | Assumed default, confirmed by the user | [ARCH-004](#arch-004) | 2026-12-11 |
| <a id="arch-009"></a>ARCH-009 | Backend module anatomy is module/controller/service/dto/entities | Default | Approved | Assumed default, confirmed by the user | [TDR-007](tdrs/TDR-007-nestjs-v12.md) | 2026-12-11 |
| <a id="arch-010"></a>ARCH-010 | A frontend feature exposes only `index.ts` | Default | Approved | Assumed default, confirmed by the user | [ARCH-006](#arch-006) | 2026-12-11 |
| <a id="arch-011"></a>ARCH-011 | A backend module exposes only its service (and chosen DTOs) | Default | Approved | Assumed default, confirmed by the user | [ARCH-006](#arch-006) | 2026-12-11 |
| <a id="arch-012"></a>ARCH-012 | Entities live per owning module | Derived | Approved | Derived from [TDR-013](tdrs/TDR-013-typeorm-migrations.md) and [DB-001](DATABASE.md#db-001); no options were offered | [TDR-013](tdrs/TDR-013-typeorm-migrations.md), [DB-001](DATABASE.md#db-001) | 2026-12-11 |
| <a id="arch-013"></a>ARCH-013 | Data access uses injected TypeORM repositories in services | Open | Approved | A ⭐✅ TypeORM repositories in services; B Custom repositories per aggregate; C Not decided yet | [TDR-013](tdrs/TDR-013-typeorm-migrations.md) | 2026-12-11 |
| <a id="arch-014"></a>ARCH-014 | Migrations live in `backend/src/database/migrations/` | Derived | Approved | Derived from [TDR-013](tdrs/TDR-013-typeorm-migrations.md) and [DB-001](DATABASE.md#db-001)–[DB-011](DATABASE.md#db-011); no options were offered | [TDR-013](tdrs/TDR-013-typeorm-migrations.md), [DB-001](DATABASE.md#db-001) | 2026-12-11 |
| <a id="arch-015"></a>ARCH-015 | Seeds live in `backend/src/database/seeds/` | Derived | Approved | Derived from [DB-004](DATABASE.md#db-004) and [DB-012](DATABASE.md#db-012); no options were offered | [DB-004](DATABASE.md#db-004), [DB-012](DATABASE.md#db-012) | 2026-12-11 |
| <a id="arch-016"></a>ARCH-016 | PostGIS proximity SQL lives in assets `data-access/` | Derived | Approved | Derived from [TDR-008](tdrs/TDR-008-postgres-postgis.md), [TDR-013](tdrs/TDR-013-typeorm-migrations.md), [DB-006](DATABASE.md#db-006); no options were offered | [TDR-008](tdrs/TDR-008-postgres-postgis.md), [TDR-013](tdrs/TDR-013-typeorm-migrations.md), [DB-006](DATABASE.md#db-006) | 2026-12-11 |
| <a id="arch-017"></a>ARCH-017 | Requests are validated by class-validator DTOs at the boundary | Derived | Approved | Derived from [TDR-012](tdrs/TDR-012-rest-api-openapi.md); no options were offered | [TDR-012](tdrs/TDR-012-rest-api-openapi.md) | 2026-12-11 |
| <a id="arch-018"></a>ARCH-018 | Each DB rule is enforced where `SDD/DATABASE.md` says | Derived | Approved | Derived from `SDD/DATABASE.md`; no options were offered | DATABASE.md | 2026-12-11 |
| <a id="arch-019"></a>ARCH-019 | FE and BE types are duplicated; OpenAPI is the reference | Open | Approved | A ⭐ Generate from OpenAPI; B Hand-written shared types; C ✅ Duplicate per app; D Not decided yet | [TDR-012](tdrs/TDR-012-rest-api-openapi.md) | 2026-12-11 |
| <a id="arch-020"></a>ARCH-020 | Tokens/theme live in `frontend/src/styles/` | Derived | Approved | Derived from [TDR-003](tdrs/TDR-003-tailwind-v4.md) and [DS-019](design-system/README.md#ds-019); no options were offered | [TDR-003](tdrs/TDR-003-tailwind-v4.md), [DS-019](design-system/README.md#ds-019) | 2026-12-11 |
| <a id="arch-021"></a>ARCH-021 | shadcn primitives live in `frontend/src/shared/ui/` | Derived | Approved | Derived from [TDR-004](tdrs/TDR-004-shadcn-ui.md), [DS-016](design-system/README.md#ds-016), [DS-019](design-system/README.md#ds-019); no options were offered | [TDR-004](tdrs/TDR-004-shadcn-ui.md), [DS-016](design-system/README.md#ds-016) | 2026-12-11 |
| <a id="arch-022"></a>ARCH-022 | Composed shared components live in `shared/components/` | Default | Approved | Assumed default, confirmed by the user | [DS-016](design-system/README.md#ds-016) | 2026-12-11 |
| <a id="arch-023"></a>ARCH-023 | Feature components live inside their feature | Derived | Approved | Derived from [DS-016](design-system/README.md#ds-016); no options were offered | [DS-016](design-system/README.md#ds-016) | 2026-12-11 |
| <a id="arch-024"></a>ARCH-024 | Icons come from Lucide; fonts/assets have fixed folders | Derived | Approved | Derived from [DS-005](design-system/README.md#ds-005), [DS-010](design-system/README.md#ds-010), [DS-019](design-system/README.md#ds-019); no options were offered | [DS-005](design-system/README.md#ds-005), [DS-010](design-system/README.md#ds-010) | 2026-12-11 |
| <a id="arch-025"></a>ARCH-025 | i18n/RTL resources live in `frontend/src/shared/i18n/` | Derived | Approved | Derived from [TDR-019](tdrs/TDR-019-i18n-react-i18next.md) and [DS-018](design-system/README.md#ds-018); no options were offered | [TDR-019](tdrs/TDR-019-i18n-react-i18next.md), [DS-018](design-system/README.md#ds-018) | 2026-12-11 |
| <a id="arch-026"></a>ARCH-026 | Naming follows the conventions table | Default | Approved | Assumed default, confirmed by the user | [TDR-007](tdrs/TDR-007-nestjs-v12.md), [TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md) | 2026-12-11 |
| <a id="arch-027"></a>ARCH-027 | Config/env is read from one module per app | Default | Approved | Assumed default, confirmed by the user | [TDR-012](tdrs/TDR-012-rest-api-openapi.md) | 2026-12-11 |
| <a id="arch-028"></a>ARCH-028 | Errors use `{ error: { code, message, details? } }` via a global filter/interceptor | Open | Approved | A ⭐✅ Code + message envelope; B RFC 7807 problem+json; C Message only; D Not decided yet | [TDR-012](tdrs/TDR-012-rest-api-openapi.md) | 2026-12-11 |
| <a id="arch-029"></a>ARCH-029 | Auth is enforced by guards + a per-request user check; routes are guarded | Derived | Approved | Derived from [TDR-009](tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md), [PRD-008](prds/PRD-008-dashboard-visibility-admin-only.md); no options were offered | [TDR-009](tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md) | 2026-12-11 |
| <a id="arch-030"></a>ARCH-030 | HTTP uses Axios in `shared/lib/api` with per-feature query keys | Open | Approved | A ⭐ Fetch wrapper; B ✅ Axios (user-specified); C Not decided yet | [TDR-012](tdrs/TDR-012-rest-api-openapi.md), [TDR-006](tdrs/TDR-006-tanstack-query.md) | 2026-12-11 |
| <a id="arch-031"></a>ARCH-031 | Routing uses React Router in `app/router.tsx` | Open | Approved | A ⭐✅ React Router; B TanStack Router; C Not decided yet | [TDR-002](tdrs/TDR-002-react-vite-spa.md) | 2026-12-11 |
| <a id="arch-032"></a>ARCH-032 | Zustand is client/session/UI state only; server state is TanStack Query | Derived | Approved | Derived from [TDR-005](tdrs/TDR-005-zustand.md) and [TDR-006](tdrs/TDR-006-tanstack-query.md); no options were offered | [TDR-005](tdrs/TDR-005-zustand.md), [TDR-006](tdrs/TDR-006-tanstack-query.md) | 2026-12-11 |
| <a id="arch-033"></a>ARCH-033 | Unit tests are colocated; e2e lives in `backend/test/` and `e2e/` | Default | Approved | Assumed default, confirmed by the user | [TDR-020](tdrs/TDR-020-testing-strategy.md) | 2026-12-11 |
| <a id="arch-034"></a>ARCH-034 | Import boundaries are enforced by ESLint + review | Open | Approved | A ⭐✅ ESLint boundaries + review; B Manual review only; C TypeScript project references; D Not decided yet | [TDR-021](tdrs/TDR-021-lint-format-eslint-prettier.md) | 2026-12-11 |
| <a id="arch-035"></a>ARCH-035 | Code moves to `shared/` when 2+ features need it | Default | Approved | Assumed default, confirmed by the user | [ARCH-006](#arch-006) | 2026-12-11 |
| <a id="arch-036"></a>ARCH-036 | The account domain is named `users` in code | Open | Approved | A ⭐✅ users in code; B accounts FE / users BE; C Not decided yet | [PRD-012](prds/PRD-012-account-core-fields.md), DATABASE.md | 2026-12-11 |
| <a id="arch-037"></a>ARCH-037 | Mutating requests require a `SameSite=Lax` session cookie and an Origin/Referer allowlist check | Open | Approved | A ⭐✅ `SameSite=Lax` + Origin/Referer allowlist; B CSRF token per request; C Not decided yet | [TDR-009](tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md) | 2026-12-11 |
| <a id="arch-038"></a>ARCH-038 | Asset photos are JPEG/PNG/WebP up to 5 MiB, stored per asset, and cleaned up on replace/delete | Open | Approved | A ⭐✅ JPEG/PNG/WebP ≤ 5 MiB + cleanup; B any image type ≤ 10 MiB, keep old files; C Not decided yet | [PRD-020](prds/PRD-020-asset-photo.md), [TDR-016](tdrs/TDR-016-photo-storage-local-disk.md), [DB-013](DATABASE.md#db-013) | 2026-12-11 |
| <a id="arch-039"></a>ARCH-039 | `/` is the role landing route (System Admin dashboard home, Viewer redirect to `/assets`), `/dashboard` redirects System Admin to `/` under the admin guard, and navigation omits Home | Derived | Approved | Derived from [PRD-037](prds/PRD-037-role-based-landing-dashboard-home.md), [PRD-008](prds/PRD-008-dashboard-visibility-admin-only.md), [DS-032](design-system/README.md#ds-032); no options were offered | [PRD-037](prds/PRD-037-role-based-landing-dashboard-home.md), [DS-032](design-system/README.md#ds-032) | 2026-12-15 |

## Pending (Not approved / Blocked)

None. Every rule above is Approved. Revisit when a TDR, DB, or DS decision that a
rule references is superseded.
