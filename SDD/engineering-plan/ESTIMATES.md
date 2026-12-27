# Estimates and Parallel Execution Plan (Planning Estimates)

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Baseline:** v2; v1 archived at tag `v1-baseline`
- **Inputs:** [tasks/README.md](../tasks/README.md), [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md), [DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md), [IMPACT-ANALYSIS.md](IMPACT-ANALYSIS.md), [MEASUREMENT.md](MEASUREMENT.md), [stage approval record](../open-questions/APPROVALS-2026-12-16.md)
- **Important:** Every number here is a **planning estimate**, not a measured actual. Actual time, tokens, cost, and rework are captured separately in [MEASUREMENT.md](MEASUREMENT.md) as work happens.

## 1. Estimation basis and AI-leverage assumptions

- **Reuse first:** the frozen v1 prototype and healthy stack are reused where the impact analysis classifies them Reuse or Adjust; tasks only create what is New or Adjust requires ([IMPACT-ANALYSIS.md](IMPACT-ANALYSIS.md)). This assumes no rewrite of the React/Vite/NestJS/PostgreSQL foundation, no new framework, and no paid service setup.
- **No-testing policy (2026-12-27):** all automated testing and test tooling were removed ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)); verification uses production builds, type checks, ESLint, Prettier where configured, and concise manual/runtime checks. Ranges below are the historical approved planning estimates and are not silently re-baselined; future estimates exclude test authoring/execution.
- **AI-assisted delivery:** ranges assume an AI coding agent generates scaffolding, DTOs, TypeORM entities/migrations, React components/hooks, i18n keys, and documentation under human direction and review. Security-sensitive work (authentication/session/CSRF, admin-safety transactions, photo validation, SQL proximity/normalization, logging redaction) receives explicit human line review and manual adversarial checks; estimates include that review time.
- **Human time included:** each range is active engineer/agent-session hours including spec reading, implementation, build/type-check/lint/format runs, manual checks, self-review, and task record updates, but not waiting time or owner stage-approval turnaround. If AI assistance is unavailable, multiply ranges by roughly 2.5–4× (planning assumption, to be calibrated from actuals).
- **Knowledge cutoff assumptions:** local PostgreSQL/PostGIS is available; supported browsers (current stable Chrome, Edge, Firefox, Safari) are available for manual checks ([PRD-073](../prds/PRD-073-supported-browsers.md)); no paid external service is required (map tiles are checked against the configured tile URL). Environment setup/installation time on a fresh machine is included in [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md), not distributed across feature tasks.
- **Ranges are uncertainty bands**, not commitments. They should be re-baselined after the first 3–5 completed tasks using actuals in MEASUREMENT.md.

## 2. Task estimates

These planning estimates were approved with the Engineering Planning package on 2026-12-16. All 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; on 2026-12-18 the technical owner answered Q1 for the seven visual-parity tasks (option A) and advanced all four features to `Building` in writing ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)); 26 tasks are now `Done`, [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) are `Ready`, and 7 tasks are `Blocked`, so these ranges remain provisional until work completes.

| Task | Title | Feature | AI-assisted active hours (low–high) | Main effort drivers / reuse |
|---|---|---|---|---|
| [TASK-001](../tasks/TASK-001-backend-app-foundation-and-security.md) | Backend app foundation and security middleware | [FEAT-001](../features/FEAT-001-foundation-access.md) | 4–6 | Config validation, global error/validation/logging, CSRF/security headers, health; reuse v1 patterns |
| [TASK-002](../tasks/TASK-002-auth-and-session-backend.md) | Auth and session backend | [FEAT-001](../features/FEAT-001-foundation-access.md) | 5–7 | Argon2id, stateless JWT cookie, idle/absolute/sliding expiry, per-request account check, CSRF, manual checks |
| [TASK-003](../tasks/TASK-003-frontend-platform-foundation.md) | Frontend platform foundation | [FEAT-001](../features/FEAT-001-foundation-access.md) | 4–6 | Vite/TS/Tailwind v4 tokens, shared lib/config, i18n ar/en, date formatters |
| [TASK-004](../tasks/TASK-004-postgis-typeorm-foundation.md) | Local PostGIS/TypeORM foundation | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2–3 | TypeORM datasource, env config, extension/migration commands |
| [TASK-005](../tasks/TASK-005-initial-schema-entities-and-constraints.md) | Initial schema, entities, and constraints | [FEAT-001](../features/FEAT-001-foundation-access.md) | 4–6 | Three tables, enums, UUID v7, functional/partial/GiST/GIN indexes, migrations |
| [TASK-006](../tasks/TASK-006-bilingual-app-shell-rtl.md) | Bilingual app shell and RTL | [FEAT-001](../features/FEAT-001-foundation-access.md) | 3–5 | Fixed header/sidebar, main-only scroll, language switch/persistence, logical properties |
| [TASK-007](../tasks/TASK-007-signin-and-route-guards-frontend.md) | Sign-in and route guards frontend | [FEAT-001](../features/FEAT-001-foundation-access.md) | 4–6 | Username/password form, session query, protected routes, not-authorized view, role nav |
| [TASK-008](../tasks/TASK-008-shared-validation-limits-and-error-contract.md) | Shared validation limits and error contract | [FEAT-001](../features/FEAT-001-foundation-access.md) | 4–6 | Shared constants/decorators, localized error codes, KSA boundary helper, paragraph/photo limits |
| [TASK-009](../tasks/TASK-009-accounts-administration-backend.md) | Accounts administration backend | [FEAT-001](../features/FEAT-001-foundation-access.md) | 5–7 | Users CRUD (no delete), edit/reset separation, self/last-admin transaction, pagination/sort, uniqueness mapping |
| [TASK-010](../tasks/TASK-010-bootstrap-and-demo-seeds.md) | Bootstrap and demo seeds | [FEAT-001](../features/FEAT-001-foundation-access.md) | 4–6 | Idempotent first admin + three categories, opt-in 50/10,000 demo seed, manual seed checks |
| [TASK-011](../tasks/TASK-011-categories-backend.md) | Categories backend | [FEAT-002](../features/FEAT-002-asset-registry.md) | 4–6 | Bilingual CRUD, uniqueness translation, in-use deletion guard incl. soft-deleted, options endpoint, pagination |
| [TASK-012](../tasks/TASK-012-photo-storage-backend.md) | Photo storage backend | [FEAT-002](../features/FEAT-002-asset-registry.md) | 4–6 | Storage abstraction + local adapter, magic-byte/size/type validation, private serving, atomic replace |
| [TASK-013](../tasks/TASK-013-assets-core-backend.md) | Assets core backend | [FEAT-002](../features/FEAT-002-asset-registry.md) | 6–8 | CRUD, auto number/date immutability, default status/free changes, KSA location, optional photo hooks, soft delete |
| [TASK-014](../tasks/TASK-014-nearby-warning-backend.md) | Nearby warning backend | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2–4 | PostGIS `ST_DWithin` 10 m query, same category, exclusions, parameterized data access, boundary checks |
| [TASK-015](../tasks/TASK-015-asset-search-filter-sort-pagination-backend.md) | Asset search/filter/sort/pagination backend | [FEAT-002](../features/FEAT-002-asset-registry.md) | 6–8 | Arabic normalization stored search, trigram/escape, date range Riyadh, shared list rules, map feed, pagination clamp |
| [TASK-016](../tasks/TASK-016-asset-form-frontend.md) | Asset form frontend | [FEAT-002](../features/FEAT-002-asset-registry.md) | 5–7 | Create/edit forms, read-only number/date, status default, notes counter, optional photo preview, validation integration |
| [TASK-017](../tasks/TASK-017-map-foundation-markers-clustering.md) | Map foundation, markers, clustering | [FEAT-003](../features/FEAT-003-geo-map.md) | 4–6 | Leaflet/react-leaflet configurable tiles, KSA bounds, status color+glyph markers, legend, clustering layer |
| [TASK-018](../tasks/TASK-018-asset-location-picker-frontend.md) | Asset location picker frontend | [FEAT-002](../features/FEAT-002-asset-registry.md) | 4–6 | Embedded pin picker, coordinate inputs, GPS shortcut, KSA boundary error, non-blocking nearby warning |
| [TASK-019](../tasks/TASK-019-map-page-filters-details.md) | Map page, shared filters, details | [FEAT-003](../features/FEAT-003-geo-map.md) | 5–7 | Shared filter bar, map feed query, marker selection, read-only details (photo/notes/date), empty/error/loading |
| [TASK-020](../tasks/TASK-020-accounts-administration-frontend.md) | Accounts administration frontend | [FEAT-001](../features/FEAT-001-foundation-access.md) | 4–6 | Accounts table, create/edit/reset dialogs (no password on edit), enable/disable, last-admin messages |
| [TASK-021](../tasks/TASK-021-categories-administration-frontend.md) | Categories administration frontend | [FEAT-002](../features/FEAT-002-asset-registry.md) | 4–6 | Bilingual form/list, per-language duplicate errors, in-use delete block message, pagination/sort |
| [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) | Backup/restore and log operations | None (project-wide) | 3–5 | Local backup/restore scripts/runbook, restore drill, log rotation/retention/access docs |
| [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) | Test harness and measurement (historical; removed by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md)) | None (project-wide) | 6–9 (historical) | Was Playwright cross-browser config, performance harness, accessibility/zoom checks, evidence records; removed on 2026-12-27 under the no-testing policy ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)) |
| [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) | Local trial delivery runbook | None (project-wide) | 3–5 | Fresh-machine setup/start/seed/smoke runbook, env/secret guidance, production gaps, verification |
| [TASK-025](../tasks/TASK-025-asset-list-search-ui.md) | Asset list, search UI, delete confirmation | [FEAT-002](../features/FEAT-002-asset-registry.md) | 6–8 | Shared list pagination/sort/filter components, asset table, filters, delete dialog, empty/loading/error, Viewer read-only |
| [TASK-026](../tasks/TASK-026-dashboard-aggregates-backend.md) | Dashboard aggregates backend | [FEAT-004](../features/FEAT-004-dashboard.md) | 3–5 | Single aggregate endpoint with zero-filled categories/statuses, soft-delete exclusion |
| [TASK-027](../tasks/TASK-027-dashboard-home-frontend.md) | Dashboard home frontend | [FEAT-004](../features/FEAT-004-dashboard.md) | 4–6 | Shared landing `/` for both roles, KPI tiles, category/status breakdown zero display, loading/empty/error |
| **Total sequential effort** | | | **112–166** | Sum of task ranges if executed one at a time |

## 3. Parallel execution waves and elapsed estimate

Waves are defined in [tasks/README.md §2](../tasks/README.md#2-execution-order). Tasks in the same wave have disjoint `Touches` and can run concurrently in separate git worktrees/threads once their dependencies are `Done` and the stage gate/`parallel` check allows it. Spec changes are never made in parallel; they stay serial in one thread. Wave elapsed assumption: at least two available worker threads when a wave has two or more tasks, and no dependency waiting inside a wave.

| Wave | Tasks (parallel where listed) | Wave active hours (max of tasks, low–high) | Notes |
|---|---|---|---|
| 1 | [TASK-001](../tasks/TASK-001-backend-app-foundation-and-security.md), [TASK-003](../tasks/TASK-003-frontend-platform-foundation.md) | 4–6 | Backend and frontend foundations are independent |
| 2 | [TASK-004](../tasks/TASK-004-postgis-typeorm-foundation.md), [TASK-006](../tasks/TASK-006-bilingual-app-shell-rtl.md), [TASK-008](../tasks/TASK-008-shared-validation-limits-and-error-contract.md) | 4–6 | DB foundation, shell, validation/error contract |
| 3 | [TASK-005](../tasks/TASK-005-initial-schema-entities-and-constraints.md), [TASK-017](../tasks/TASK-017-map-foundation-markers-clustering.md) | 4–6 | Schema+migrations in parallel with map foundation (frontend) |
| 4 | [TASK-002](../tasks/TASK-002-auth-and-session-backend.md) | 5–7 | Auth/session depends on schema and validation |
| 5 | [TASK-007](../tasks/TASK-007-signin-and-route-guards-frontend.md), [TASK-009](../tasks/TASK-009-accounts-administration-backend.md), [TASK-010](../tasks/TASK-010-bootstrap-and-demo-seeds.md) | 5–7 | Sign-in/guards UI, accounts backend, seeds (disjoint paths) |
| 6 | [TASK-011](../tasks/TASK-011-categories-backend.md), [TASK-012](../tasks/TASK-012-photo-storage-backend.md) | 4–6 | Categories backend and photo storage backend |
| 7 | [TASK-013](../tasks/TASK-013-assets-core-backend.md), [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) | 6–8 | Assets core backend in parallel with backup/log operations |
| 8 | [TASK-014](../tasks/TASK-014-nearby-warning-backend.md), [TASK-026](../tasks/TASK-026-dashboard-aggregates-backend.md) | 3–5 | Nearby query and dashboard aggregates are independent |
| 9 | [TASK-015](../tasks/TASK-015-asset-search-filter-sort-pagination-backend.md), [TASK-018](../tasks/TASK-018-asset-location-picker-frontend.md), [TASK-027](../tasks/TASK-027-dashboard-home-frontend.md) | 6–8 | Asset search backend, location picker UI, dashboard UI |
| 10 | [TASK-016](../tasks/TASK-016-asset-form-frontend.md), [TASK-025](../tasks/TASK-025-asset-list-search-ui.md) | 6–8 | Asset form and asset list/search UI have disjoint touches |
| 11 | [TASK-019](../tasks/TASK-019-map-page-filters-details.md), [TASK-020](../tasks/TASK-020-accounts-administration-frontend.md), [TASK-021](../tasks/TASK-021-categories-administration-frontend.md) | 5–7 | Map page, accounts UI, categories UI |
| 12 | [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) | 6–9 (historical) | Historical harness wave, removed on 2026-12-27; no harness remains |
| 13 | [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) | 3–5 | Delivery runbook after operations and manual verification |
| **Elapsed critical path** | | **61–88** | Sum of wave maxima; assumes parallel workers for multi-task waves |

**Planning interpretation:**

- Sequential effort total: **112–166** engineer-hours.
- Parallel elapsed active effort: **61–88** engineer-hours (roughly 45–53% of sequential), saving about **51–78** engineer-hours through parallel work. This is an arithmetic sum of wave maxima, not a calendar schedule.
- Wave-level parallelism is available in 11 of 13 waves; the main serial spine is foundations → schema → auth → categories/storage → assets → search → list/map → delivery (the historical test-harness wave was removed on 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)). Owner approval turnaround adds calendar time not included.
- After the recorded stage approval and task readiness gating, at most one task per thread may be claimed; startable parallel batch is computed by `python .agents/skills/spec-driven-development/scripts/sdd_check.py parallel`. The Engineering Planning, Product Design, and Design System stages are approved, all 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)), and [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; current task status is tracked in [tasks/README.md](../tasks/README.md). Verification is build/typecheck/lint/format and manual checks only.
- Actual elapsed hours may differ from the wave maxima when parallel threads share a single human reviewer; review bottlenecks are recorded as human time, not hidden in AI time.

## 4. Stage effort view (planning estimates)

| Stage / package | Status (updated 2026-12-18) |
|---|---|---|---|
| Business Analysis | Approved 2026-12-16 | Already completed; actuals not captured in MEASUREMENT | 38 answers and 47 PRD records (42 Approved, 5 Superseded) |
| Product Design visual package | Approved 2026-12-16; [DS-040](../design-system/README.md#ds-040) approved 2026-12-18 | Review effort owner-dependent; design-system/prototype work already produced | Visual approval recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md); [DS-001](../design-system/README.md#ds-001) to [DS-039](../design-system/README.md#ds-039) approved 2026-12-16; [DS-040](../design-system/README.md#ds-040) approved 2026-12-18 in [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md), superseding [DS-011](../design-system/README.md#ds-011) |
| Engineering Planning package | Approved 2026-12-16 | Already produced; technical owner approval recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md) | Includes TDRs, DB, ARCH, engineering plan; DS approved separately in the Product Design stage |
| Implementation (after approvals) | In progress: 26 of 35 tasks Done, [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) Ready, 7 Blocked; all four features Building | 61?88 active hours elapsed via waves; 112?166 sequential | Plus review/acceptance overhead and rework; see [tasks/README.md](../tasks/README.md) |
| Test/evidence campaign (historical [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md)) | Removed on 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md); performance and browser targets checked manually ([PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)) | No test-harness effort remains; manual checks are part of each task | No automated evidence folder exists |
| Delivery runbook/drill ([TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md)/[TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) within above) | [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) Done; [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) Blocked until [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) Done | Included 6?10 h in task totals | Restore drill on clean machine may include environment setup time |

Owner stage-approval review time is human time and is recorded in MEASUREMENT.md when provided; it is not estimated here as AI or tool time.

## 5. Cost and token assumptions

- The local trial requires no paid service, license, domain, or cloud spend ([PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md)). Direct out-of-pocket tool cost is therefore assumed 0 for the local trial, excluding the developer machine and existing internet access.
- AI token usage and any API fees are **not estimated** in this plan; they are captured as actuals where the tooling exposes them, else recorded as `not available` ([MEASUREMENT.md](MEASUREMENT.md)). No invented token or cost figures are included.

## 6. Calibration rules

- After each completed task, update [MEASUREMENT.md](MEASUREMENT.md) with actual time by human/AI/tool, total, tokens/cost where available, and rework; compare actual to the task range and record variance.
- When accumulated actuals (at least 3 tasks spanning backend, frontend, and tooling/docs work) exist, re-baseline remaining task ranges and wave estimates in a new planning revision after approval; never silently alter approved estimates.
- If a task exceeds its range by more than 50% or reveals a spec gap, stop, record the finding, and route it through the process (fix, refactor, or spec decision) rather than expanding scope silently.

## 7. Open items

- These planning estimates and wave assumptions are approved with the Engineering Planning stage (technical owner, 2026-12-16); they remain planning estimates, not measured actuals.
- Environment speed, owner review turnaround, and actual performance-run duration are unknown until implementation; ranges will be calibrated with measured actuals.
