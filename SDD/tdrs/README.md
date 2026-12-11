# TDRs

Technical decision records for GeoWathiq (جيو واثق). Each TDR records one decision. Product rules live in [../prds/README.md](../prds/README.md).

## Index

| ID | Title | Status | Summary |
|---|---|---|---|
| [TDR-001](TDR-001-typescript.md) | Use TypeScript across frontend and backend | Approved | TypeScript strict in both apps, pinned via lockfile. |
| [TDR-002](TDR-002-react-vite-spa.md) | Frontend is a React SPA built with Vite | Approved | React + Vite SPA, client-side routing. |
| [TDR-003](TDR-003-tailwind-v4.md) | Styling with Tailwind CSS v4 | Approved | Tailwind v4 utilities driven by design-system tokens. |
| [TDR-004](TDR-004-shadcn-ui.md) | UI components from shadcn/ui | Approved | shadcn/ui (Radix + Tailwind), themed to project tokens. |
| [TDR-005](TDR-005-zustand.md) | Client state with Zustand | Approved | Small focused stores for client/UI state only. |
| [TDR-006](TDR-006-tanstack-query.md) | Server state and data fetching with TanStack Query | Approved | Queries/mutations with cache invalidation for list, map, dashboard. |
| [TDR-007](TDR-007-nestjs-v12.md) | Backend on NestJS v12 | Approved | NestJS v12 modules/controllers/services, guards, pipes. |
| [TDR-008](TDR-008-postgres-postgis.md) | PostgreSQL with PostGIS | Approved | Postgres for data, PostGIS for location/proximity (50 m). |
| [TDR-009](TDR-009-http-only-cookie-auth.md) | Authentication carried in an HTTP-only cookie | Approved | Session credential in HttpOnly/Secure/SameSite cookie. |
| [TDR-010](TDR-010-repo-layout-separate-folders.md) | Separate frontend and backend folders in one repository | Approved | One repo with `frontend/`, `backend/`, `SDD/`. |
| [TDR-011](TDR-011-scaffolding-clis.md) | Scaffold projects with the official Vite and NestJS CLIs | Approved | `vite` (React+TS) and `nest new` generators. |
| [TDR-012](TDR-012-rest-api-openapi.md) | REST API with OpenAPI documentation | Approved | REST/JSON under `/api/v1`, OpenAPI/Swagger, validation. |
| [TDR-013](TDR-013-typeorm-migrations.md) | Data modeling and migrations with TypeORM | Approved | TypeORM entities + migrations; raw SQL for PostGIS where needed. |
| [TDR-014](TDR-014-stateless-jwt-cookie.md) | Stateless JWT in an HTTP-only cookie with a user-existence check | Approved | Long-lived JWT (no auto-expiry) + per-request user-exists check. |
| [TDR-015](TDR-015-leaflet-openstreetmap.md) | Interactive map with Leaflet and OpenStreetMap | Approved | Leaflet/react-leaflet + OSM tiles, markers and pin capture. |
| [TDR-016](TDR-016-photo-storage-local-disk.md) | Asset photo storage on local disk with a storage abstraction | Approved | Local uploads dir behind an interface; DB stores reference. |
| [TDR-017](TDR-017-local-only-deferred-hosting.md) | Local-only runtime for now (production hosting deferred) | Approved | Run locally for now; production hosting deferred. |
| [TDR-018](TDR-018-password-hashing-argon2id.md) | Password hashing with Argon2id | Approved | Argon2id hashes; passwords never stored/shown plain. |
| [TDR-019](TDR-019-i18n-react-i18next.md) | Internationalization with react-i18next (Arabic-first, RTL/LTR) | Approved | react-i18next, default `ar`, `en` switch, persisted, RTL/LTR. |
| [TDR-020](TDR-020-testing-strategy.md) | Testing with Vitest, Jest/Supertest, and Playwright | Approved | Vitest+RTL (FE), Jest+Supertest (BE), Playwright e2e. |
| [TDR-021](TDR-021-lint-format-eslint-prettier.md) | Linting and formatting with ESLint and Prettier | Approved | ESLint + Prettier + tsc check in both apps. |

## Stack at a glance

| Layer | Choice |
|---|---|
| Language | TypeScript (FE+BE) — [TDR-001](TDR-001-typescript.md) |
| Frontend | React + Vite SPA — [TDR-002](TDR-002-react-vite-spa.md) |
| Styling | Tailwind CSS v4 — [TDR-003](TDR-003-tailwind-v4.md) |
| UI components | shadcn/ui — [TDR-004](TDR-004-shadcn-ui.md) |
| Client state | Zustand — [TDR-005](TDR-005-zustand.md) |
| Server state | TanStack Query — [TDR-006](TDR-006-tanstack-query.md) |
| Backend | NestJS v12 — [TDR-007](TDR-007-nestjs-v12.md) |
| Database | PostgreSQL + PostGIS — [TDR-008](TDR-008-postgres-postgis.md) |
| API | REST + OpenAPI (`/api/v1`) — [TDR-012](TDR-012-rest-api-openapi.md) |
| ORM / migrations | TypeORM — [TDR-013](TDR-013-typeorm-migrations.md) |
| Auth transport | HTTP-only cookie — [TDR-009](TDR-009-http-only-cookie-auth.md) |
| Session | Stateless JWT + user-existence check — [TDR-014](TDR-014-stateless-jwt-cookie.md) |
| Map | Leaflet + OpenStreetMap — [TDR-015](TDR-015-leaflet-openstreetmap.md) |
| Photo storage | Local disk + storage abstraction — [TDR-016](TDR-016-photo-storage-local-disk.md) |
| i18n | react-i18next (ar default, en) — [TDR-019](TDR-019-i18n-react-i18next.md) |
| Password hashing | Argon2id — [TDR-018](TDR-018-password-hashing-argon2id.md) |
| Testing | Vitest/RTL, Jest/Supertest, Playwright — [TDR-020](TDR-020-testing-strategy.md) |
| Lint/format | ESLint + Prettier — [TDR-021](TDR-021-lint-format-eslint-prettier.md) |
| Repo layout | `frontend/` + `backend/` — [TDR-010](TDR-010-repo-layout-separate-folders.md) |
| Scaffolding | Vite CLI + NestJS CLI — [TDR-011](TDR-011-scaffolding-clis.md) |
| Hosting | Local only for now — [TDR-017](TDR-017-local-only-deferred-hosting.md) |

## Not approved (pending)

None.

## Unconfirmed defaults

None (assumptions confirmed in the summary).

## Deferred decisions

- Production hosting/deployment target (on-prem Docker Compose vs managed cloud), TLS, domain, backups, monitoring — deferred per [TDR-017](TDR-017-local-only-deferred-hosting.md). Revisit before pilot/production.
- CI/CD pipeline and branching strategy — deferred until a hosting/repo workflow is chosen.
- Email/notification delivery — no notification PRDs exist yet.

## Glossary

- **SPA:** Single-page application.
- **JWT:** JSON Web Token.
- **PostGIS:** PostgreSQL extension for geographic data.
- **RTL/LTR:** Right-to-left / left-to-right text direction.
