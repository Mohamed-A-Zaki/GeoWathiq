# TDRs

Technical decision records for GeoWathiq. This is the v2 Engineering Planning package. Each TDR records one technical decision, its options, a recommendation, and the evidence. Product rules live in [../prds/README.md](../prds/README.md) and the coverage analysis in [../BUSINESS-ANALYSIS.md](../BUSINESS-ANALYSIS.md).

**Status at a glance:** 33 records — 33 Approved, 0 Not approved, 0 Blocked. [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md) to [TDR-033](TDR-033-assistant-live-model-testing.md) are the 2026-12-24 AI assistant additions for [FEAT-005](../features/FEAT-005-ai-assistant.md), approved by the technical owner's written answers in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md). The technical owner approved the 22 TDRs on 2026-12-16 as part of the Engineering Planning & Technical Specifications stage, using the v1-baseline technical designs adjusted only where the approved v2 PRDs require ([approval record](../open-questions/APPROVALS-2026-12-16.md)). [TDR-023](TDR-023-quality-matrix-test-execution.md) and [TDR-024](TDR-024-search-relevance-sort-contract.md) were added and approved the same day by the technical owner's written answers ([answers record](../open-questions/ANSWERS-2026-12-16-additions.md)). Product Design and the design-system records were approved separately on 2026-12-16 in the Product Design stage.

## Index

| ID | Title | Status | v1 traceability |
|---|---|---|---|
| [TDR-001](TDR-001-typescript.md) | TypeScript across frontend and backend | Approved | v1 [TDR-001](TDR-001-typescript.md) |
| [TDR-002](TDR-002-react-vite-spa.md) | React SPA built with Vite | Approved | v1 [TDR-002](TDR-002-react-vite-spa.md) |
| [TDR-003](TDR-003-tailwind-v4.md) | Tailwind CSS v4 driven by design-system tokens | Approved | v1 [TDR-003](TDR-003-tailwind-v4.md) |
| [TDR-004](TDR-004-shadcn-ui.md) | UI components from shadcn/ui with Radix primitives | Approved | v1 [TDR-004](TDR-004-shadcn-ui.md) |
| [TDR-005](TDR-005-zustand.md) | Client-side UI state with Zustand | Approved | v1 [TDR-005](TDR-005-zustand.md) |
| [TDR-006](TDR-006-tanstack-query.md) | Server state with TanStack Query | Approved | v1 [TDR-006](TDR-006-tanstack-query.md) |
| [TDR-007](TDR-007-nestjs-v12.md) | Backend on NestJS v12 | Approved | v1 [TDR-007](TDR-007-nestjs-v12.md) |
| [TDR-008](TDR-008-postgres-postgis.md) | PostgreSQL with PostGIS | Approved | v1 [TDR-008](TDR-008-postgres-postgis.md) |
| [TDR-009](TDR-009-http-only-cookie-auth.md) | Authentication carried in an HTTP-only cookie | Approved | v1 [TDR-009](TDR-009-http-only-cookie-auth.md) |
| [TDR-010](TDR-010-repo-layout-separate-folders.md) | Separate frontend and backend folders in one repository | Approved | v1 [TDR-010](TDR-010-repo-layout-separate-folders.md) |
| [TDR-011](TDR-011-scaffolding-clis.md) | Scaffolding with Vite and NestJS CLIs | Approved | v1 [TDR-011](TDR-011-scaffolding-clis.md) |
| [TDR-012](TDR-012-rest-api-openapi.md) | REST API with OpenAPI documentation | Approved | v1 [TDR-012](TDR-012-rest-api-openapi.md) |
| [TDR-013](TDR-013-typeorm-migrations.md) | Data modeling and migrations with TypeORM | Approved | v1 [TDR-013](TDR-013-typeorm-migrations.md) |
| [TDR-014](TDR-014-stateless-jwt-cookie.md) | Expiring stateless JWT session cookie with per-request account check | Approved | v1 [TDR-014](TDR-014-stateless-jwt-cookie.md) (Adjust) |
| [TDR-015](TDR-015-leaflet-openstreetmap.md) | Interactive map with Leaflet and OpenStreetMap | Approved | v1 [TDR-015](TDR-015-leaflet-openstreetmap.md) |
| [TDR-016](TDR-016-photo-storage-local-disk.md) | Optional asset photo storage on local disk behind a storage abstraction | Approved | v1 [TDR-016](TDR-016-photo-storage-local-disk.md) |
| [TDR-017](TDR-017-local-only-deferred-hosting.md) | Runnable trial delivery without a production environment; future KSA hosting compatible | Approved | v1 [TDR-017](TDR-017-local-only-deferred-hosting.md) |
| [TDR-018](TDR-018-password-hashing-argon2id.md) | Password hashing with Argon2id and password policy | Approved | v1 [TDR-018](TDR-018-password-hashing-argon2id.md) |
| [TDR-019](TDR-019-i18n-react-i18next.md) | Internationalization with react-i18next (Arabic-first, RTL/LTR) | Approved | v1 [TDR-019](TDR-019-i18n-react-i18next.md) |
| [TDR-020](TDR-020-testing-strategy.md) | Testing with Vitest, Jest/Supertest, Playwright, and documented performance conditions | Approved | v1 [TDR-020](TDR-020-testing-strategy.md) |
| [TDR-021](TDR-021-lint-format-eslint-prettier.md) | Linting and formatting with ESLint and Prettier | Approved | v1 [TDR-021](TDR-021-lint-format-eslint-prettier.md) |
| [TDR-022](TDR-022-validation-and-input-limits.md) | Validation rules and input limits for accounts and categories | Approved | New v2 TDR (N-02) |
| [TDR-023](TDR-023-quality-matrix-test-execution.md) | Quality matrix for risk-based test execution and checkpoints | Approved | New v2 TDR (addition) |
| [TDR-024](TDR-024-search-relevance-sort-contract.md) | Search relevance sort contract for the asset list API | Approved | New v2 TDR (addition) |
| [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md) | AI assistant runtime uses the embedded OpenCode SDK in-process | Approved | New v2 TDR ([FEAT-005](../features/FEAT-005-ai-assistant.md) addition) |
| [TDR-026](TDR-026-assistant-model-provider-configuration.md) | AI assistant model and provider configuration with a free configurable default | Approved | New v2 TDR ([FEAT-005](../features/FEAT-005-ai-assistant.md) addition) |
| [TDR-027](TDR-027-assistant-tools-in-process-handlers.md) | AI assistant tools are in-process NestJS handlers over existing services | Approved | New v2 TDR ([FEAT-005](../features/FEAT-005-ai-assistant.md) addition) |
| [TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md) | Write-action confirmation uses a server-side pending action bound to the conversation | Approved | New v2 TDR ([FEAT-005](../features/FEAT-005-ai-assistant.md) addition) |
| [TDR-029](TDR-029-assistant-postgres-source-of-truth.md) | Assistant conversations are stored in Postgres as the source of truth | Approved | New v2 TDR ([FEAT-005](../features/FEAT-005-ai-assistant.md) addition) |
| [TDR-030](TDR-030-assistant-shared-memory-summary.md) | Shared assistant memory is a model-maintained per-user summary in Postgres | Approved | New v2 TDR ([FEAT-005](../features/FEAT-005-ai-assistant.md) addition) |
| [TDR-031](TDR-031-assistant-sse-streaming-api.md) | Assistant replies stream over SSE on the existing REST API | Approved | New v2 TDR ([FEAT-005](../features/FEAT-005-ai-assistant.md) addition) |
| [TDR-032](TDR-032-assistant-locked-down-agent-configuration.md) | Assistant runs as a dedicated locked-down OpenCode agent with only GeoWathiq tools | Approved | New v2 TDR ([FEAT-005](../features/FEAT-005-ai-assistant.md) addition) |
| [TDR-033](TDR-033-assistant-live-model-testing.md) | Assistant behavior tests call the live free model | Approved | New v2 TDR ([FEAT-005](../features/FEAT-005-ai-assistant.md) addition) |

## Stack at a glance (approved)

| Layer | Chosen technology | v1 reuse |
|---|---|---|
| Language | TypeScript strict in both apps — [TDR-001](TDR-001-typescript.md) | Reuse |
| Frontend | React + Vite SPA — [TDR-002](TDR-002-react-vite-spa.md) | Reuse |
| Styling | Tailwind CSS v4 + design tokens — [TDR-003](TDR-003-tailwind-v4.md) | Reuse/Adjust |
| UI components | shadcn/ui (Radix) — [TDR-004](TDR-004-shadcn-ui.md) | Reuse |
| Client state | Zustand — [TDR-005](TDR-005-zustand.md) | Reuse |
| Server state | TanStack Query — [TDR-006](TDR-006-tanstack-query.md) | Reuse |
| Backend | NestJS v12 — [TDR-007](TDR-007-nestjs-v12.md) | Reuse |
| Database | PostgreSQL + PostGIS — [TDR-008](TDR-008-postgres-postgis.md) | Reuse/Adjust |
| API | REST `/api/v1` + OpenAPI — [TDR-012](TDR-012-rest-api-openapi.md) | Reuse/Adjust |
| Asset list relevance sort | `sort=relevance` on `GET /api/v1/assets` while searching with no chosen column; default `created_at desc`; map feed unchanged — [TDR-024](TDR-024-search-relevance-sort-contract.md) | New |
| ORM/migrations | TypeORM — [TDR-013](TDR-013-typeorm-migrations.md) | Reuse/Adjust |
| Auth transport | HTTP-only cookie — [TDR-009](TDR-009-http-only-cookie-auth.md) | Reuse |
| Session | Expiring stateless JWT + per-request account check, 30-minute idle timeout and 8-hour absolute lifetime — [TDR-014](TDR-014-stateless-jwt-cookie.md) | Adjust |
| Map | Leaflet + configurable OSM tiles, no geocoding — [TDR-015](TDR-015-leaflet-openstreetmap.md) | Reuse/Adjust |
| Photo storage | Local disk behind storage abstraction — [TDR-016](TDR-016-photo-storage-local-disk.md) | Adjust |
| Hashing | Argon2id — [TDR-018](TDR-018-password-hashing-argon2id.md) | Reuse/Adjust |
| i18n | react-i18next, Arabic default, RTL/LTR, Riyadh dates — [TDR-019](TDR-019-i18n-react-i18next.md) | Reuse/Adjust |
| Testing | Vitest/RTL, Jest/Supertest, Playwright + performance conditions — [TDR-020](TDR-020-testing-strategy.md); risk-based quality matrix — [TDR-023](TDR-023-quality-matrix-test-execution.md) | Reuse/Adjust/New |
| Lint/format | ESLint + Prettier — [TDR-021](TDR-021-lint-format-eslint-prettier.md) | Reuse |
| Layout | `frontend/` + `backend/` + `e2e/` + `SDD/` — [TDR-010](TDR-010-repo-layout-separate-folders.md) | Reuse |
| Scaffolding | Vite/Nest CLIs — [TDR-011](TDR-011-scaffolding-clis.md) | Reuse |
| Delivery | Local trial, future KSA hosting compatible — [TDR-017](TDR-017-local-only-deferred-hosting.md) | Adjust |
| Validation limits | Username/full-name/password/category/asset limits + shared validation rules — [TDR-022](TDR-022-validation-and-input-limits.md) | New/Adjust |
| AI assistant runtime | Embedded `@opencode/sdk` (V2, 2.6.x) in-process in NestJS — [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md) | New |
| AI assistant model | Free `opencode/deepseek-v4.1-flash-free` default, provider/model configurable by env — [TDR-026](TDR-026-assistant-model-provider-configuration.md) | New |
| AI assistant tools | In-process NestJS tool handlers over existing services with server-injected user context — [TDR-027](TDR-027-assistant-tools-in-process-handlers.md) | New |
| AI write confirmation | Server-side pending action bound to the conversation; confirm/cancel endpoints execute via existing services — [TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md) | New |
| AI chat persistence | Postgres/TypeORM source of truth; conversation mapped 1:1 to an OpenCode session — [TDR-029](TDR-029-assistant-postgres-source-of-truth.md) | New |
| AI memory | Model-maintained per-user summary in Postgres + explicit remember/forget, viewable/clearable — [TDR-030](TDR-030-assistant-shared-memory-summary.md) | New |
| AI chat transport | SSE streaming on `/api/v1/assistant` REST endpoints with existing cookie auth — [TDR-031](TDR-031-assistant-sse-streaming-api.md) | New |
| AI agent guardrails | Dedicated locked-down `assistant` OpenCode agent; built-in tools disabled, only GeoWathiq tools — [TDR-032](TDR-032-assistant-locked-down-agent-configuration.md) | New |
| AI assistant testing | Live free-model behavior tests + deterministic tests for state machine, ownership, and security — [TDR-033](TDR-033-assistant-live-model-testing.md) | New |

## Technical items addressed in this package

| Item from Business Analysis §7 | Where addressed | Status |
|---|---|---|
| Stack keep/evolve (TQ-001) | [TDR-001](TDR-001-typescript.md) to [TDR-007](TDR-007-nestjs-v12.md), [TDR-010](TDR-010-repo-layout-separate-folders.md) to [TDR-021](TDR-021-lint-format-eslint-prettier.md) | Approved 2026-12-16 |
| Hosting/operations incl. future KSA government hosting (TQ-002, BQ-018) | [TDR-017](TDR-017-local-only-deferred-hosting.md), PROJECT-TECHNICAL-SPEC delivery and operations | Approved 2026-12-16 |
| Map provider, tiles, coordinate system, GPS, geocoding (TQ-003, BQ-028) | [TDR-015](TDR-015-leaflet-openstreetmap.md), PROJECT-TECHNICAL-SPEC map section | Approved 2026-12-16 |
| Authentication mechanism (TQ-004) | [TDR-009](TDR-009-http-only-cookie-auth.md), [TDR-014](TDR-014-stateless-jwt-cookie.md) | Approved 2026-12-16 |
| Photo storage, limits, malware, file naming (TQ-005) | [TDR-016](TDR-016-photo-storage-local-disk.md), [TDR-022](TDR-022-validation-and-input-limits.md) | Approved 2026-12-16 |
| Backup, restore, data protection (TQ-006, BQ-033) | [TDR-017](TDR-017-local-only-deferred-hosting.md), PROJECT-TECHNICAL-SPEC backup/restore | Approved 2026-12-16 |
| API shape (TQ-007) | [TDR-012](TDR-012-rest-api-openapi.md) | Approved 2026-12-16 |
| Testing and documented performance conditions (TQ-008, D-01) | [TDR-020](TDR-020-testing-strategy.md), PROJECT-TECHNICAL-SPEC test conditions | Approved 2026-12-16 |
| Monitoring, logging content/levels/retention/access, alerts (TQ-009, BQ-019) | [TDR-017](TDR-017-local-only-deferred-hosting.md), PROJECT-TECHNICAL-SPEC observability | Approved 2026-12-16 |
| Clustering and indexes at 10,000 assets (TQ-010, D-02) | [TDR-008](TDR-008-postgres-postgis.md), [TDR-013](TDR-013-typeorm-migrations.md), [TDR-015](TDR-015-leaflet-openstreetmap.md), DATABASE.md indexes | Approved 2026-12-16 |
| Import approach if approved later (TQ-011) | Out of current scope ([PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md)) | Not in scope |
| Accessibility target and exact browsers at test time (TQ-012, D-03) | [TDR-020](TDR-020-testing-strategy.md), design system accessibility; stable Chrome/Edge/Firefox/Safari recorded in test evidence | Approved 2026-12-16 |
| Session lifetime and idle timeout ([PRD-010](../prds/PRD-010-session-duration.md), BQ-007) | [TDR-014](TDR-014-stateless-jwt-cookie.md) (30 minutes idle / 8 hours absolute, configurable) | Approved 2026-12-16 |
| First administrator bootstrap, credential protection, recovery (BQ-022) | [TDR-017](TDR-017-local-only-deferred-hosting.md), [TDR-022](TDR-022-validation-and-input-limits.md), ARCH, PROJECT-TECHNICAL-SPEC | Approved 2026-12-16 |
| Username format and password policy, hashing, transport (BQ-005) | [TDR-009](TDR-009-http-only-cookie-auth.md), [TDR-014](TDR-014-stateless-jwt-cookie.md), [TDR-018](TDR-018-password-hashing-argon2id.md), [TDR-022](TDR-022-validation-and-input-limits.md) | Approved 2026-12-16 |
| Asset number format/mechanism (BQ-009) | DATABASE.md [DB-002](../DATABASE.md#db-002), [TDR-013](TDR-013-typeorm-migrations.md) | Approved 2026-12-16 |
| Registration date precision ([PRD-023](../prds/PRD-023-asset-registration-date.md)) | DATABASE.md [DB-008](../DATABASE.md#db-008) (`timestamptz` UTC; display Riyadh) | Approved 2026-12-16 |

## Approval status

The 22 TDR decisions of the Engineering Planning package are `Approved` by the technical owner on 2026-12-16, recorded with date, channel, and written answer in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md). The approval uses the v1-baseline technical designs and the selected options, adjusted only where the approved v2 PRDs require. [TDR-023](TDR-023-quality-matrix-test-execution.md) and [TDR-024](TDR-024-search-relevance-sort-contract.md) are `Approved` by the technical owner's written answers recorded in [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md). The Product Design visual stage and its design-system decisions were approved separately on 2026-12-16.

The AI assistant TDRs ([TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md) to [TDR-033](TDR-033-assistant-live-model-testing.md)) are `Approved` by the technical owner's written choice answers on 2026-12-24 recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md).

## Approved defaults

The technical approval covers the session defaults in [TDR-014](TDR-014-stateless-jwt-cookie.md) (30 minutes idle timeout and 8 hours absolute lifetime, configurable by environment) and the validation limits in [TDR-022](TDR-022-validation-and-input-limits.md) (username 3–50 ASCII `A-Z a-z 0-9 . _ -`, full name 1–100, password 8–128, category names 1–100, description ≤500, photo threshold 5,242,880 bytes). The design values referenced by [TDR-003](TDR-003-tailwind-v4.md), [TDR-004](TDR-004-shadcn-ui.md), and [TDR-019](TDR-019-i18n-react-i18next.md) were approved with the Product Design / Design System stage on 2026-12-16.

## Glossary

- **SPA:** Single-page application.
- **JWT:** JSON Web Token.
- **PostGIS:** PostgreSQL spatial extension.
- **RTL/LTR:** Right-to-left / left-to-right.
- **OSM:** OpenStreetMap.
- **CSRF:** Cross-Site Request Forgery.
- **Argon2id:** memory-hard password hashing function.
