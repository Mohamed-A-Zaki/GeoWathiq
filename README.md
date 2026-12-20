# GeoWathiq (جيو واثق)

> **v2 baseline.** The product specification was re-confirmed with the client/business owner under a written-answer gate, and the v2 baseline is complete: all 59 tasks are done and released as `v2.0.0`. The v1 specification set and prototype are archived at tag [`v1-baseline`](https://github.com/Mohamed-A-Zaki/GeoWathiq/tree/v1-baseline). See [SDD/PROCESS.md](SDD/PROCESS.md), and [DEMO-LOGIN.md](DEMO-LOGIN.md) for the local demo accounts.

A web application for a government entity to register and manage **field assets**
(light poles, trees, guide signs, …), view them on an interactive map, and track
inventory indicators from a dashboard.

The interface is **Arabic-first with right-to-left layout** and supports switching
to English, on desktop and mobile browsers.

## Features

| Feature | Summary |
|---|---|
| **Foundation & access** | Two roles (System Admin, Viewer), admin-managed accounts, email/password sign-in with a persistent session, Arabic/English switching, forced initial password change, and access enforcement. |
| **Asset registry** | Asset CRUD (asset number, name, category, status, location, photo, notes, registration date), category management, pin-based location capture with a 50 m nearby-asset warning, and search/filter. |
| **Interactive map** | Every asset plotted by status (Leaflet + OpenStreetMap), read-only details on selection, and map search/filter. |
| **Dashboard** | Indicators for total assets and counts by category and status (System Admin only). |

## Roles and permissions

| Capability | System Admin | Viewer |
|---|---|---|
| View assets, search, map | Yes | Yes |
| Create / edit / delete assets and categories | Yes | No |
| Manage user accounts | Yes | No |
| View the dashboard | Yes | No |

Exactly one role per account. Unauthorized actions are blocked with a clear
denial (see [PRD-007](SDD/prds/PRD-007-unauthorized-access-handling.md)).

## Tech stack

- **Frontend:** React 19 + Vite SPA, TypeScript, Tailwind CSS v4, shadcn/ui,
  Zustand, TanStack Query, React Router, react-i18next, Leaflet/OpenStreetMap,
  Recharts.
- **Backend:** NestJS v12, TypeORM, PostgreSQL + PostGIS, Argon2id password
  hashing, stateless JWT in an HTTP-only cookie.
- **API:** REST under `/api/v1`, OpenAPI/Swagger at `/api/docs`, error envelope
  `{ "error": { "code", "message", "details?" } }`.
- **Testing:** Vitest (frontend unit), Jest/Supertest (backend unit + e2e),
  Playwright (black-box browser e2e).
- **Tooling:** ESLint, Prettier, TypeScript project checks.

All technical decisions are recorded as TDRs in [`SDD/tdrs/`](SDD/tdrs/README.md).

## Repository structure

```text
GeoWathiq/
├── frontend/     React SPA (Vite + TypeScript)
├── backend/      NestJS API
├── e2e/          Playwright black-box tests
├── SDD/          Approved specs and the task plan (no code)
└── README.md
```

The full folder map, domain map, and dependency rules live in
[`SDD/ARCHITECTURE.md`](SDD/ARCHITECTURE.md).

## Prerequisites

- **Node.js** 22+ and **Yarn** (classic or berry; lockfiles are `yarn.lock`).
- **PostgreSQL 19** with the **PostGIS** extension installed natively (not Docker).
  See [TDR-008](SDD/tdrs/TDR-008-postgres-postgis.md).
- A Chromium browser for Playwright (installed on demand).

## Getting started

### 1. Install dependencies

Dependencies are installed per package (the root only holds Playwright):

```bash
yarn install
yarn --cwd backend install
yarn --cwd frontend install
```

### 2. Create the database

With PostgreSQL and PostGIS installed, connect as the `postgres` superuser and
create the role, database, and extensions:

```sql
CREATE ROLE geowathiq WITH LOGIN PASSWORD '<your-local-password>';
CREATE DATABASE geowathiq OWNER geowathiq;
\c geowathiq
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
SELECT postgis_version();
```

### 3. Configure the backend environment

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your local values:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection URL, e.g. `postgres://geowathiq:<password>@localhost:5432/geowathiq` |
| `JWT_SECRET` | Long random string used to sign the session cookie |
| `COOKIE_SECURE` | `true` only when served over HTTPS (`false` locally) |
| `APP_ORIGINS` | Comma-separated origins allowed by CORS and the CSRF origin check (default `http://localhost:5173`) |
| `UPLOADS_DIR` | Local directory for uploaded asset photos (default `./uploads`) |
| `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Initial System Admin used by `yarn seed` |
| `PORT` | API port (default `3000`) |

The frontend reads `VITE_API_URL` (defaults to `http://localhost:3000/api/v1`
in development; **required** at production build time).

### 4. Run migrations and seed

```bash
yarn --cwd backend migration:run
yarn --cwd backend seed
```

`seed` creates the initial System Admin (only if none exists), the three example
categories, and a local demo dataset: 50 accounts (10 System Admins with password
`admin` and 40 Viewers with password `user`), 10 Arabic asset categories, and 300
assets spread across Riyadh with placeholder photos under `UPLOADS_DIR`. It is
safe to run repeatedly. The seeded initial admin must change its password at
first sign-in; the demo accounts do not. The demo credentials are intentionally
weak and are for local development only.

### 5. Start the apps

Run each in its own terminal:

```bash
# API — http://localhost:3000/api/v1   (Swagger: http://localhost:3000/api/docs)
yarn --cwd backend start:dev

# Web — http://localhost:5173
yarn --cwd frontend dev
```

Sign in with the `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `backend/.env`,
then set a new password when prompted. For the demo dataset, sign in with any
`@geowathiq.sa` admin email (password `admin`) or viewer email (password `user`).

## Common commands

### Backend (`backend/`)

| Command | Description |
|---|---|
| `yarn start:dev` | Run the API in watch mode |
| `yarn build` / `yarn start:prod` | Build and run for production |
| `yarn migration:run` / `migration:revert` | Apply / revert migrations |
| `yarn migration:generate src/database/migrations/<Name>` | Generate a migration from entity changes |
| `yarn seed` | Seed the initial admin, example categories, and the demo dataset |
| `yarn test` / `yarn test:cov` | Unit tests / coverage |
| `yarn test:e2e` | Supertest e2e suite |
| `yarn lint` / `yarn typecheck` / `yarn format` | Lint, type-check, format |

### Frontend (`frontend/`)

| Command | Description |
|---|---|
| `yarn dev` | Start the Vite dev server |
| `yarn build` / `yarn preview` | Build / preview the production bundle |
| `yarn test` / `yarn test:watch` | Unit tests |
| `yarn lint` / `yarn typecheck` / `yarn format` | Lint, type-check, format |

### End-to-end (repository root)

```bash
yarn playwright install chromium   # once per machine
yarn test:e2e                       # or: yarn test:e2e:ui
```

Playwright starts the backend and frontend automatically (or reuses running
instances) and signs in against the real apps. Credentials come from
`backend/.env` and an optional `e2e/.env` (see [`e2e/.env.example`](e2e/.env.example)).
See [`e2e/README.md`](e2e/README.md) for details.

## API documentation

- Base URL: `http://localhost:3000/api/v1`
- OpenAPI UI: `http://localhost:3000/api/docs`
- Health check: `GET /api/v1/health`
- Authentication is a stateless JWT in an HTTP-only cookie. Mutating requests are
  protected by a `SameSite=Lax` cookie plus an Origin/Referer allowlist check
  (see [ARCH-037](SDD/ARCHITECTURE.md#arch-037)).

## Project specifications

The v2 baseline was built from the business under a written-confirmation gate:

- [Process record (baseline reset)](SDD/PROCESS.md)
- [Business brief](SDD/BUSINESS-BRIEF.md)
- [SDD index](SDD/README.md)
- [Demo login accounts](DEMO-LOGIN.md)

The v1 specification set and task plan are archived at tag
[`v1-baseline`](https://github.com/Mohamed-A-Zaki/GeoWathiq/tree/v1-baseline).
`SDD/` holds specifications and the plan only; application code lives at the
project root.

## License

Released under the [MIT License](LICENSE).
