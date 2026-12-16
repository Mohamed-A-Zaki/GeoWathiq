# Engineering Planning & Technical Specifications (v2)

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Baseline:** v2; v1 implementation and specs archived at tag `v1-baseline`
- **Stage approval:** recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md) (Engineering Planning & Technical Specifications, technical owner, 2026-12-16). The approval covers [TDR-001](../tdrs/TDR-001-typescript.md) to [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), DATABASE.md ([DB-001](../DATABASE.md#db-001) to [DB-018](../DATABASE.md#db-018)), ARCHITECTURE.md ([ARCH-001](../ARCHITECTURE.md#arch-001) to [ARCH-044](../ARCHITECTURE.md#arch-044)), and this engineering-plan package. It does not approve Product Design or any DS decision and does not make any task `Ready`.
- **Business inputs:** the 42 approved PRDs listed in [prds/README.md](../prds/README.md) and the approved [Business Analysis](../BUSINESS-ANALYSIS.md) (business owner approval recorded 2026-12-16).
- **Parallel Product Design:** [product-design/README.md](../product-design/README.md) is an independent stage submitted for visual review; it remains **Not approved** pending client visual approval. Engineering studies ran in parallel with visual review; neither approval is bypassed before any application code change.

## Purpose

This folder is the complete Engineering Planning & Technical Specifications package for the GeoWathiq v2 correction cycle. It covers the implementation approach, affected components, data and API contracts, validation rules and input limits, security outcomes, dependencies, tests, delivery and non-production-trial constraints, documented performance test conditions, estimates, and measurement. It reuses the healthy parts of the frozen v1 stack and changes only what the approved v2 corrections require.

Nothing in this folder is implemented yet. The technical decisions it relies on are `Approved`; Product Design and task execution are separate gates:

- [TDR-001 to TDR-022](../tdrs/README.md) — approved stack, architecture-relevant choices, session (Option A stateless JWT cookie with 30-minute idle / 8-hour absolute defaults), storage, hosting, testing, and validation limits.
- [DATABASE.md](../DATABASE.md) — approved schema, constraints, indexes, seed/bootstrap, and `DB-001` to `DB-018`.
- [Design system](../design-system/README.md) — visual language and `DS-001` to `DS-039`; remains **Not approved** pending client visual approval, separate from this technical approval.
- [ARCHITECTURE.md](../ARCHITECTURE.md) — approved feature-first structure, layers, naming, and `ARCH-001` to `ARCH-044`.
- [Tasks](../tasks/README.md) — planned atomic tasks; all remain `Not approved` pending their own written planning decisions, Product Design/DS approval where linked, and Done dependencies.

## Package index

| File | Purpose | Status |
|---|---|---|
| [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md) | Project-level technical specification: stack, configuration, validation and input limits, API contracts, security outcomes, logging, map, backup/restore, trial delivery, test plan and performance conditions, AI leverage and parallel execution | Approved |
| [TECH-SPEC-FEAT-001.md](TECH-SPEC-FEAT-001.md) | Feature technical specification for [FEAT-001](../features/FEAT-001-foundation-access.md) Foundation access: roles, account management, username sign-in, sessions, i18n, shell, security | Approved |
| [TECH-SPEC-FEAT-002.md](TECH-SPEC-FEAT-002.md) | Feature technical specification for [FEAT-002](../features/FEAT-002-asset-registry.md) Asset registry: categories, assets, fields and limits, statuses, number and registration date, optional photo, location capture, 10 m nearby warning, soft delete, search/filter, shared list behavior | Approved |
| [TECH-SPEC-FEAT-003.md](TECH-SPEC-FEAT-003.md) | Feature technical specification for [FEAT-003](../features/FEAT-003-geo-map.md) Interactive map: Leaflet, status markers, clustering, details, shared search/filter | Approved |
| [TECH-SPEC-FEAT-004.md](TECH-SPEC-FEAT-004.md) | Feature technical specification for [FEAT-004](../features/FEAT-004-dashboard.md) Dashboard: aggregate contract, zero counts, total scope, shared landing page | Approved |
| [IMPACT-ANALYSIS.md](IMPACT-ANALYSIS.md) | Reuse / Adjust / Remove / New classification against v1 specs and the frozen v1 prototype, affected components, dependencies and work packages | Approved |
| [TEST-CONDITIONS.md](TEST-CONDITIONS.md) | Documented environments, datasets, browser matrix, performance test method, accessibility/zoom checks, and evidence format | Approved |
| [DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md) | Local runnable trial delivery without a production environment, environment configuration, setup, seed/bootstrap, backup/restore, log handling, future KSA hosting compatibility | Approved |
| [ESTIMATES.md](ESTIMATES.md) | Task estimate ranges, AI-leverage assumptions, parallel execution plan, stage effort, and calibration notes | Approved |
| [MEASUREMENT.md](MEASUREMENT.md) | How actual time, tokens, cost, and rework are recorded separately for human, AI, tool, and total where possible | Approved |

## Approved engineering summary

| Area | Approved approach | Source decision | State |
|---|---|---|---|
| Stack | Keep v1 TypeScript, React + Vite, Tailwind v4 + shadcn/ui, Zustand, TanStack Query, NestJS, PostgreSQL + PostGIS, TypeORM, REST `/api/v1` + OpenAPI, Leaflet/OSM, local disk behind a storage abstraction, Vitest/Jest/Playwright, ESLint + Prettier | [TDR-001](../tdrs/TDR-001-typescript.md) to [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md) | Approved |
| Authentication | Local username (case-insensitive unique lookup) + case-sensitive password; Argon2id hash; signed stateless JWT in an HttpOnly cookie; approved 30-minute idle timeout and 8-hour absolute lifetime; per-request account status/role check; SameSite=Lax + Origin/Referer check on mutations | [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [ARCH-029](../ARCHITECTURE.md#arch-029), [ARCH-037](../ARCHITECTURE.md#arch-037), [ARCH-041](../ARCHITECTURE.md#arch-041) | Approved |
| Validation and input limits | Username 3–50 ASCII `A-Z a-z 0-9 . _ -`; full name 1–100; password 8–128; category Arabic/English names 1–100; category description ≤500; asset name ≤100; notes ≤1,000; photo optional JPG/PNG ≤5 MB (5,242,880 bytes as the test threshold); backend authoritative, frontend mirrors | [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-042](../ARCHITECTURE.md#arch-042), [DB-009](../DATABASE.md#db-009), [DB-018](../DATABASE.md#db-018) | Approved |
| Data model | `users`, `asset_categories`, `assets`; UUID v7 keys; native enums; soft delete via `deleted_at`; accounts never deleted; no email or forced-change columns; no business audit table | [DB-001](../DATABASE.md#db-001) to [DB-018](../DATABASE.md#db-018) | Approved |
| API | REST `/api/v1` under NestJS modules auth, users, categories, assets, dashboard, storage; shared error envelope; fixed 10-row pages with clamping to last page; configured page size; no import/export endpoints | [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) | Approved |
| Map | Leaflet with configurable OSM-compatible tile URL; no geocoding; Saudi Arabia bounds validation; location pin capture with optional GPS shortcut; 10 m same-category non-blocking nearby warning via PostGIS `ST_DWithin` | [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [ARCH-016](../ARCHITECTURE.md#arch-016), [ARCH-043](../ARCHITECTURE.md#arch-043), [DB-006](../DATABASE.md#db-006) | Approved |
| Photo storage | Optional single JPG/PNG ≤5 MB; magic-byte and extension validation; non-guessable stored filename; private authenticated serving; atomic replace; retained with soft-deleted asset | [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](../ARCHITECTURE.md#arch-038), [DB-013](../DATABASE.md#db-013) | Approved |
| Testing and performance | Vitest + Testing Library, Jest/Supertest, Playwright; documented local trial conditions with seeded 50 accounts / 10,000 assets; page load ≤3 s and search/filter ≤2 s measured with median and 95th percentile; stable Chrome/Edge/Firefox/Safari evidence | [TDR-020](../tdrs/TDR-020-testing-strategy.md), TEST-CONDITIONS.md | Approved |
| Delivery and operations | Runnable local trial stack with environment configuration and documented setup, backup/restore, uploads handling, and logging; no paid service, domain, or production environment commitment; future KSA government hosting kept possible | [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), DELIVERY-AND-OPERATIONS.md | Approved |
| AI leverage and parallel work | Reuse v1 patterns; generate repetitive CRUD/DTO/test scaffolding with AI review; split independent tasks across worktrees with disjoint `Touches`; serial spec changes | ESTIMATES.md, tasks/README.md | Approved |
| Measurement | Separate human, AI, tool, and total time/tokens/cost/rework entries per stage and task; token/cost where tooling exposes them | MEASUREMENT.md | Approved |

## Stage approval gate and remaining gates

The Engineering Planning & Technical Specifications stage is **Approved** (technical owner, 2026-12-16) as recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md). The record covers who approved, date, channel, written directions, and the [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) answer `"الخيار A — جلسة منتهية (موصى به)"`.

- Visual approval of [Product Design](../product-design/README.md) is a separate written record and does not substitute for technical approval; it remains pending client visual review, and all [DS-001](../design-system/README.md#ds-001) to [DS-039](../design-system/README.md#ds-039) decisions remain `Not approved`.
- Technical approval does not substitute for visual approval, and neither approval is bypassed before implementation. DS-bearing tasks also wait for Product Design/DS visual approval.
- All tasks remain `Not approved` until each task's own written planning decision is answered and its gates (dependencies Done, no blockers, checker 0 errors) pass; no task is `Ready` yet.
- Approved engineering defaults (30-minute idle / 8-hour absolute session lifetime, validation limits, 5,242,880-byte photo threshold, Argon2id starting parameters, 90-day log retention and rotation defaults) are listed under "Approved defaults and remaining task-level choices".

## Approved defaults and remaining task-level choices

The following values are approved engineering defaults (technical owner, 2026-12-16): 30-minute idle timeout and 8-hour absolute session lifetime ([TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md)); validation limits listed above ([TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)); photo threshold 5,242,880 bytes ([TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md)/[TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)); Argon2id starting parameters ([TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)); 90-day technical log retention and local log rotation ([PROJECT-TECHNICAL-SPEC.md §5](PROJECT-TECHNICAL-SPEC.md#5-technical-and-security-logging)); and local trial port and directory defaults ([DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md)). These are technical approvals, not Product Design approval.

Remaining task-level planning choices (not approved): backup/restore script placement recorded on [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) (Q2), optional container definitions on [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md), and every task's own execution decision (Q1). Product Design and all DS decisions remain pending client visual approval.

## Related records

- [Business Analysis](../BUSINESS-ANALYSIS.md), [PRDs](../prds/README.md), [Features](../features/README.md)
- [TDRs](../tdrs/README.md), [DATABASE.md](../DATABASE.md), [Design System](../design-system/README.md), [ARCHITECTURE.md](../ARCHITECTURE.md)
- [Tasks](../tasks/README.md), [Product Design visual review](../product-design/README.md), [PROCESS.md](../PROCESS.md)
- [Stage approval record 2026-12-16](../open-questions/APPROVALS-2026-12-16.md)
