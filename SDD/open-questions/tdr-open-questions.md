# GeoWathiq — TDR Open Questions (Options, Recommendations, and Choices)

This document collects every decision question from the **"Options offered and your choice"**
section of the TDRs in this folder. For each question it lists:

- the question asked,
- the options offered (A, B, C, ...),
- the option recommended by the assistant,
- the option you chose,
- the recorded outcome.

Legend: ✅ = marked in the source TDR in that column, — = not marked.

Source generated on 2026-12-15 from the TDRs in [`SDD/tdrs/`](../tdrs/README.md).

---

## Summary

| TDR | Topic | Recommended | Your choice |
|---|---|---|---|
| [TDR-012](../tdrs/TDR-012-rest-api-openapi.md) | API style between frontend and backend | A | **A** |
| [TDR-013](../tdrs/TDR-013-typeorm-migrations.md) | Data modeling and migrations | A | **A** |
| [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) Q1 | Where session state is kept | A | **B** |
| [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) Q2 | Reconciling persistent session with stateless JWT | A | **A** |
| [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) | Mapping library and tiles | A | **A** |
| [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md) | Where asset photos are stored | A | **A** |
| [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md) | Hosting/deployment target | A | **C** (local only for now) |

Totals: **21 TDRs**, **6 TDRs with option-based questions**, **7 questions** in total.

---

## Technical decisions

### [TDR-012](../tdrs/TDR-012-rest-api-openapi.md) — REST API with OpenAPI documentation

**Status:** Approved · **Date:** 2026-12-11

**Question:** What API style will the frontend use to talk to the NestJS backend?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | REST + OpenAPI | ✅ | ✅ |
| B | GraphQL | — | — |
| C | RPC / tRPC | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [TDR-013](../tdrs/TDR-013-typeorm-migrations.md) — Data modeling and migrations with TypeORM

**Status:** Approved · **Date:** 2026-12-11

**Question:** How will the backend model data and run schema migrations against Postgres/PostGIS?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | TypeORM + migrations | ✅ | ✅ |
| B | Prisma + migrations | — | — |
| C | Drizzle + migrations | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) — Stateless JWT in an HTTP-only cookie with a user-existence check

**Status:** Approved · **Date:** 2026-12-11

#### Q1. Where is the session state kept?
**Question:** With HTTP-only cookie auth, where is the session state kept?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Server-side sessions in Postgres | ✅ | — |
| B | Stateless JWT cookie | — | ✅ |
| C | Server-side sessions in Redis | — | — |
| D | Not decided yet | — | — |

#### Q2. Reconciling lifetime with a stateless JWT
**Question:** How do we reconcile [PRD-010](../prds/PRD-010-session-persistence-until-logout.md)/[PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) with a stateless JWT?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | JWT + user-existence check on each request | ✅ | ✅ |
| B | Fully stateless JWT with finite lifetime (would change [PRD-010](../prds/PRD-010-session-persistence-until-logout.md)) | — | — |
| C | JWT + server-side revocation list | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: Q1 option B (Stateless JWT cookie) and Q2 option A (user-existence check).

### [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) — Interactive map with Leaflet and OpenStreetMap

**Status:** Approved · **Date:** 2026-12-11

**Question:** Which mapping library/tiles will power the interactive map?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Leaflet + OpenStreetMap | ✅ | ✅ |
| B | Mapbox GL | — | — |
| C | Google Maps | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md) — Asset photo storage on local disk with a storage abstraction

**Status:** Approved · **Date:** 2026-12-11

**Question:** Where are the required asset photos stored?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Local disk + storage abstraction | ✅ | ✅ |
| B | S3-compatible object storage | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md) — Local-only runtime for now (production hosting deferred)

**Status:** Approved · **Date:** 2026-12-11

**Question:** Where will GeoWathiq be hosted/deployed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | On-prem / Docker Compose | ✅ | — |
| B | Managed cloud | — | — |
| C | Not decided yet | — | ✅ (user chose "local only for now") |

**Outcome:** Approved: local-only for now (option C interpreted as "defer production hosting; run locally").

---

## TDRs with no options offered

These TDRs did not present an option table; the choice came from the user's
business/technical description or was an assumed default confirmed by you.

| TDR | Title | Notes |
|---|---|---|
| [TDR-001](../tdrs/TDR-001-typescript.md) | Use TypeScript across frontend and backend | Provided by the user; no options were offered. |
| [TDR-002](../tdrs/TDR-002-react-vite-spa.md) | Frontend is a React SPA built with Vite | Provided by the user; no options were offered. |
| [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | Styling with Tailwind CSS v4 | Provided by the user; no options were offered. |
| [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | UI components from shadcn/ui | Provided by the user; no options were offered. |
| [TDR-005](../tdrs/TDR-005-zustand.md) | Client state with Zustand | Provided by the user; no options were offered. |
| [TDR-006](../tdrs/TDR-006-tanstack-query.md) | Server state and data fetching with TanStack Query | Provided by the user; no options were offered. |
| [TDR-007](../tdrs/TDR-007-nestjs-v12.md) | Backend on NestJS v12 | Provided by the user; no options were offered. |
| [TDR-008](../tdrs/TDR-008-postgres-postgis.md) | PostgreSQL with PostGIS | Provided by the user; no options were offered. |
| [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md) | Authentication carried in an HTTP-only cookie | Provided by the user; no options were offered. |
| [TDR-010](../tdrs/TDR-010-repo-layout-separate-folders.md) | Separate frontend and backend folders in one repository | Provided by the user; no options were offered. |
| [TDR-011](../tdrs/TDR-011-scaffolding-clis.md) | Scaffold projects with the official Vite and NestJS CLIs | Provided by the user; no options were offered. |
| [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md) | Password hashing with Argon2id | Assumed default, confirmed by the user in the summary. |
| [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md) | Internationalization with react-i18next (Arabic-first, RTL/LTR) | Assumed default, confirmed by the user in the summary. |
| [TDR-020](../tdrs/TDR-020-testing-strategy.md) | Testing with Vitest, Jest/Supertest, and Playwright | Assumed default, confirmed by the user in the summary. |
| [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md) | Linting and formatting with ESLint and Prettier | Assumed default, confirmed by the user in the summary. |
