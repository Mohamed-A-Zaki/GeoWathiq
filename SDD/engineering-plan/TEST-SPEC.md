# Test Specification Overview (v2) — Derived Index

- **Type:** Derived overview and navigation index (Option A). This is not an SDD decision record and defines no new requirement, threshold, or gate.
- **Date:** 2026-12-16
- **Baseline:** v2; v1 archived at tag `v1-baseline`
- **Owner direction:** On 2026-12-16, the technical owner gave written direction in the OpenCode session choosing Option A for the test specification: keep the approved test sources unchanged and add one clear `TEST-SPEC.md` overview/index linking them ([recorded answer](../open-questions/ANSWERS-2026-12-16-test-spec.md)). This overview does not change any record status or task gate.
- **Authoritative sources:** [TEST-CONDITIONS.md](TEST-CONDITIONS.md) is the primary test-conditions document, together with [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md), [PROJECT-TECHNICAL-SPEC.md §7](PROJECT-TECHNICAL-SPEC.md#7-test-plan), the feature technical specifications, [accessibility.md](../design-system/accessibility.md), and the approved PRDs. **If this overview and an approved record differ, the approved record wins.**
- **Current verification state:** Application code and tests exist for the 26 `Done` tasks (each Done task's implementation record lists its passing checks); full cross-browser E2E, accessibility, and performance harness/evidence await [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md), which is `Ready`. All 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; 26 tasks are `Done`, [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) are `Ready`, and 7 tasks are `Blocked` ([TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) waits on [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md); six visual-parity tasks wait on their listed dependencies; the seven parity Q1s were answered option A on 2026-12-18 in [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)). No target is claimed as tested or met, and no numeric code-coverage percentage threshold exists in the approved records.

## 1. What this file is and is not

**It is:**

- One readable entry point that shows where every approved test rule, target, layer, condition, and acceptance expectation lives.
- A quick orientation to the approved quality matrix, tools, performance/browser/accessibility conditions, functional and security test conditions, feature-level test expectations, and task-level verification.
- A derived view: it is maintained only to follow changes in the approved sources.

**It is not:**

- A new or superseding specification; it adds no requirements, thresholds, environments, or exclusions.
- An approval record, decision record, or status change for any task, feature, or stage.
- A claim that tests, accessibility checks, browser runs, or performance measurements have been performed.
- A code-coverage policy. The approved records define no code-coverage percentage threshold; adding one would require a new recorded decision through the SDD steps.

## 2. Source map — where each part of the test specification lives

| Area | Authoritative record(s) | What it fixes |
|---|---|---|
| Master test conditions and evidence | [TEST-CONDITIONS.md](TEST-CONDITIONS.md) | Test layers and gates, quality matrix and timing, performance dataset/environment/method/targets/evidence format, functional/security/data conditions, browser/responsive matrix, accessibility and zoom checks, test roles, evidence checklist |
| Test strategy, tools, and layers | [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md) | Vitest + Testing Library (frontend), Jest + ts-jest + Supertest (backend/API), real local PostgreSQL/PostGIS database tests, Playwright cross-browser E2E, documented performance harness; ESLint, Prettier, type-check |
| Risk-based test execution matrix | [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TEST-CONDITIONS.md §2.1](TEST-CONDITIONS.md#21-quality-matrix-and-check-timing) | Narrowest relevant check while editing, required checks before `Done`, full cross-browser E2E + accessibility + performance only at checkpoints |
| Validation and input-limit boundaries | [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [PROJECT-TECHNICAL-SPEC.md §3](PROJECT-TECHNICAL-SPEC.md#3-api-conventions-and-contracts) | Exact limits, normalization, backend-authoritative validation, and frontend mirroring |
| Search normalization and relevance ordering tests | [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md), [TEST-CONDITIONS.md §4](TEST-CONDITIONS.md#4-functional-security-and-data-test-conditions), [TECH-SPEC-FEAT-002.md §6](TECH-SPEC-FEAT-002.md#6-tests-and-completion-criteria) | Match tiers, tie-break, stable paging, `sort=relevance` contract, `order` ignored, empty/whitespace-search fallback, explicit column-sort override, UI parameter behavior |
| Project-level test plan | [PROJECT-TECHNICAL-SPEC.md §7](PROJECT-TECHNICAL-SPEC.md#7-test-plan) | Concise plan for frontend, backend/API, E2E, task gate/checkpoints, and evidence pointer |
| Feature-level test expectations and completion criteria | [TECH-SPEC-FEAT-001.md §6](TECH-SPEC-FEAT-001.md#6-tests-and-completion-criteria), [TECH-SPEC-FEAT-002.md §6](TECH-SPEC-FEAT-002.md#6-tests-and-completion-criteria), [TECH-SPEC-FEAT-003.md §6](TECH-SPEC-FEAT-003.md#6-tests-and-completion-criteria), [TECH-SPEC-FEAT-004.md §6](TECH-SPEC-FEAT-004.md#6-tests-and-completion-criteria) and the approved PRD acceptance criteria | Feature-specific unit/API/E2E/performance tests and completion criteria |
| Performance and capacity targets | [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [TEST-CONDITIONS.md §3](TEST-CONDITIONS.md#3-performance-test-conditions) | Page-load and search/filter targets, initial dataset volume, environment record, cold/warm method, repetitions, median/p95, pass rule, evidence format |
| Supported browsers and responsive access | [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [TEST-CONDITIONS.md §5](TEST-CONDITIONS.md#5-browser-and-responsive-matrix) | Chrome, Edge, Firefox, Safari/WebKit, mobile widths, version recording, required evidence per browser |
| Date display and timezone tests | [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TEST-CONDITIONS.md §4](TEST-CONDITIONS.md#4-functional-security-and-data-test-conditions) | Riyadh Gregorian `DD/MM/YYYY`, Western digits, inclusive Riyadh date-range boundaries, UTC API values |
| Security baseline and safe evidence | [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TEST-CONDITIONS.md §4](TEST-CONDITIONS.md#4-functional-security-and-data-test-conditions), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md) | Auth/session/CSRF/role checks, Argon2id/no password leakage, no secrets in responses, logs, or evidence |
| Accessibility requirements and test approach | [accessibility.md](../design-system/accessibility.md), [DS-017](../design-system/README.md#ds-017), [TEST-CONDITIONS.md §6](TEST-CONDITIONS.md#6-accessibility-and-zoom-checks) | WCAG 2.2 AA baseline, automated and manual checks, keyboard/focus/RTL, 200% zoom and 320 px reflow, 44 px targets, no color-only status, evidence |
| Harness and evidence implementation | [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md), [TEST-CONDITIONS.md ?8](TEST-CONDITIONS.md#8-evidence-checklist-before-claiming-completion), [tasks/README.md](../tasks/README.md) | Playwright cross-browser E2E + axe accessibility + performance harness, checkpoint runs, sanitized evidence under `docs/testing/evidence/`; currently `Ready` (all listed dependencies Done; Q1 approved 2026-12-17, option A; [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)) |
| Task acceptance and execution records | The 35 tasks in [`SDD/tasks/`](../tasks/README.md) and [tasks/README.md](../tasks/README.md) | Each task has Given/When/Then acceptance criteria and records its quality-matrix row, changed scope, checks run, and pass/fail results |
| Stage approvals and recorded directions | [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md), [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md), [ANSWERS-2026-12-16-test-spec.md](../open-questions/ANSWERS-2026-12-16-test-spec.md) | Written technical-owner approvals for the engineering planning package and the 2026-12-16 quality-matrix/search-relevance additions, plus the Option A test-specification presentation direction |

## 3. Tools, layers, and gates

The approved tools and layers are fixed by [TDR-020](../tdrs/TDR-020-testing-strategy.md) and detailed with timing in [TEST-CONDITIONS.md §2](TEST-CONDITIONS.md#2-test-layers-and-gates):

| Layer | Tooling | Scope | Required when |
|---|---|---|---|
| Frontend unit/component | Vitest + Testing Library | Validation, i18n/RTL, date formatting, forms, lists, dialogs, map marker/legend logic, dashboard zero counts, loading/empty/error/read-only states | Narrowest affected component tests during editing; affected layer tests at task close; full frontend unit suite at checkpoints when required by the quality matrix |
| Backend unit/API | Jest + ts-jest + Supertest | DTO validation, auth/session/CSRF/roles, account protections, category uniqueness/in-use guard, asset CRUD, photo validation/replace, proximity, search/date filters, search relevance ordering, pagination clamp, dashboard aggregates, logging redaction | Narrowest affected tests during editing; affected backend unit/API tests at task close; real local PostgreSQL/PostGIS test database |
| Database integration | Jest against local PostgreSQL + PostGIS + `pg_trgm` | Migrations, UUID v7 defaults, sequence/asset number, enums, unique/functional indexes, GiST/GIN/partial indexes, FK RESTRICT, soft-delete queries, seed idempotence | Data-access, schema, migration, or seed changes, per the quality matrix |
| Browser E2E | Playwright | Black-box user flows per role in Chromium, Firefox, WebKit (Safari engine mapping), Edge where available | Relevant flows at task close; full cross-browser matrix only at checkpoints via [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) |
| Performance | Documented harness scripted against the seeded trial dataset | Page load and search/filter timings at 50 accounts / 10,000 non-deleted assets, including relevance-ordered asset search | Checkpoints via [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md); not on every edit or routine task |
| Accessibility | Automated checks (keyboard/axe where available) plus documented manual checks | WCAG 2.2 AA baseline per [accessibility.md](../design-system/accessibility.md) | Component-level checks in UI tasks; full automated and manual checks at checkpoints via [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) |

**Task-close rule:** before any task moves to `Done`, strict type-check, lint/format check, and the affected unit/API/E2E tests required by its quality-matrix row must pass and be recorded against its acceptance criteria. A failed or not-run required check blocks `Done` ([TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)).

## 4. Quality matrix and check timing (approved)

Source: [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) and [TEST-CONDITIONS.md §2.1](TEST-CONDITIONS.md#21-quality-matrix-and-check-timing).

| Change scope | During editing (narrowest check) | Before the task moves to `Done` | At a checkpoint (feature completion, wave boundary, pre-delivery) |
|---|---|---|---|
| Specs/docs only (`SDD/`, docs, README) | `sdd_check.py check` (link and structure check) and Markdown review; no application tests | Same | Same as task close; no application tests |
| Copy, translation, or styling only (no logic) | Affected component test where one exists, plus type-check and lint on touched files | Affected frontend unit/component tests, type-check, and lint | Cross-browser E2E and accessibility checks |
| Frontend behavior | Affected Vitest + Testing Library tests, type-check, and lint | Affected frontend unit/component tests (full frontend unit suite when shared code changed), type-check, and lint | Cross-browser E2E and accessibility checks |
| Backend/API behavior without schema change | Affected Jest/ts-jest/Supertest unit/API tests, type-check, and lint | Affected backend unit/API tests, plus PostgreSQL/PostGIS integration tests when data access changed; type-check and lint | Relevant E2E flows and performance measurement when the page-load, search, or filter path is touched |
| Schema, migration, or data-access change | Affected Jest database integration tests against local PostgreSQL/PostGIS, type-check, and lint | Affected backend unit/API and database integration tests, type-check, and lint | Cross-browser E2E and performance measurement |
| Cross-cutting change (auth, security, validation, shared contracts) | Affected tests in every touched layer, type-check, and lint | Relevant unit/API/integration suites for every touched layer, type-check, and lint | Cross-browser E2E, accessibility, and performance checks |

Rules that apply with the matrix:

- **Highest scope:** classify a change by the highest scope it touches; multi-scope changes use the strictest row.
- **During editing:** run only the narrowest relevant check for the touched scope; do not run the full application suite on every edit.
- **Task close:** type-check, lint/format, and the row's required tests must pass and be recorded in the task record against its acceptance criteria; a failed or not-run required check blocks `Done`. If a change turns out to require a spec change, stop and return to the owning SDD step.
- **Checkpoints only:** the full application suites — cross-browser E2E in Chromium, Firefox, WebKit (Safari mapping), and Edge where available — plus accessibility and performance checks run only at feature completion, a wave boundary, or before trial delivery/acceptance. They do not run on every edit or routine task.
- **Evidence:** each task record lists its matrix row, changed scope, checks run, and pass/fail results; checkpoint evidence follows the environment, dataset, cold/warm, and raw-measurement rules in [TEST-CONDITIONS.md](TEST-CONDITIONS.md).

## 5. Approved conditions and targets

All numeric values below are approved planning targets and conditions, not measured results. Until evidence exists, no target is verified.

### 5.1 Performance ([TEST-CONDITIONS.md §3](TEST-CONDITIONS.md#3-performance-test-conditions), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md))

- **Targets:** page load **≤ 3,000 ms** and search/filter **≤ 2,000 ms**, measured at the initial volume of **50 accounts**, **10 categories**, and **10,000 non-deleted assets** (with deterministic photo/soft-deleted subsets, reference 500 photo assets and 100 retained soft-deleted rows). The dataset is the initial acceptance volume, not a capacity cap, and no concurrency or throughput target is claimed.
- **Environment record:** each run records machine/CPU/RAM/disk/OS, Node and package-manager versions, PostgreSQL/PostGIS/`pg_trgm` versions, commit SHA, build mode, dataset seed/counts/hash, network condition, cache state, and browser/version.
- **Cold vs warm:** cold page load uses a new browser context (fresh cache) from navigation start to main content visible and interactive plus network completion, repeated at least 5 times; warm page load uses the same context after one completed navigation, repeated at least 5 times; search/filter timing runs from the triggering UI event to the updated result count/list or markers visible with no pending request, repeated at least 5 times per representative query. Cold and warm results are never averaged together.
- **Representative operations:** dashboard `/`, asset list `/assets`, and map `/map` load ≤ 3 s; asset search by name (including Arabic normalization variants and relevance order) or by asset number, category/status filters, registration-date ranges (both bounds and one-sided), combined search + filters + clear, map filter update, and categories/accounts list navigation ≤ 2 s when tested alongside search/filter.
- **Pass rule and evidence:** median and 95th percentile for each required cold/warm operation must be at or below target with no failed requests or console errors; raw runs, median/p95 (method labelled), environment/commit/dataset/browser, and pass/fail are recorded in a Markdown or JSON evidence file under `docs/testing/evidence/` (created by [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md)) and summarized in the task record. Fewer than the minimum repetitions is labelled `informational` and cannot satisfy acceptance evidence.

### 5.2 Browsers and responsive matrix ([TEST-CONDITIONS.md §5](TEST-CONDITIONS.md#5-browser-and-responsive-matrix), [PRD-041](../prds/PRD-041-supported-browsers.md))

- **Chrome** stable desktop (latest at test date; version recorded): Playwright Chromium + manual check; full flow suite, RTL/LTR, map.
- **Microsoft Edge** stable desktop: Playwright Chromium channel or manual check with recorded version; core flows, responsive shell.
- **Firefox** stable desktop: Playwright Firefox + manual check; full flow suite, RTL/LTR, map.
- **Safari:** Playwright WebKit automated proxy plus manual Safari on macOS/iOS where available; manual note with OS/Safari version and engine differences; core flows, RTL/LTR, map, upload input.
- **Mobile viewport:** Chromium/Firefox emulated widths 375 px and 390 px plus manual device where available; sign-in, shell, lists, forms, dialogs, map details sheet.
- Browser versions are captured at test time, never assumed. If a required browser is unavailable on the test machine, evidence marks it `not run` with the reason, and full browser acceptance cannot be claimed until it runs or the owner approves a documented substitute.

### 5.3 Accessibility and zoom ([accessibility.md](../design-system/accessibility.md), [TEST-CONDITIONS.md §6](TEST-CONDITIONS.md#6-accessibility-and-zoom-checks), [DS-017](../design-system/README.md#ds-017))

- **Baseline:** WCAG 2.2 AA, including visible focus, logical tab order, semantic landmarks/headings, labelled fields and error announcements, dialog focus trapping/return, keyboard-operable markers and controls, 44 px touch targets, and no color-only status encoding.
- **Automated checks:** axe or equivalent scan per primary screen in Arabic and English plus structural checks in component tests; results record tool/version and violations (zero critical/serious expected before `Done`).
- **Manual checklist (recorded per screen):** keyboard-only flow for sign-in, list filter/sort/pagination, asset create/edit/save, soft-delete confirm/cancel, category create/delete-blocked, account edit/reset/disable, map marker selection/details close, language switch; screen-reader smoke where available; RTL and LTR layout; focus visibility.
- **Zoom/reflow:** check at 100%, 200% browser zoom, and 400% / 320 CSS px reflow on primary screens; no loss of content or function and no two-dimensional scrolling except the intentional map canvas; map controls remain reachable; fixed header/sidebar do not obscure main content.
- **Evidence:** screen, locale, browser, tool/version, checks performed, actual results, issues and resolution/status; unperformed checks are marked `not run` with reason.

### 5.4 Functional, security, and data conditions ([TEST-CONDITIONS.md §4](TEST-CONDITIONS.md#4-functional-security-and-data-test-conditions))

- **Authentication/session:** tests with a controllable clock verify idle timeout, absolute expiry, sliding touch capped at absolute expiry, sign-out cookie clearing, disabled-account rejection on the next request, role-change effect on the next request, CSRF Origin/Referer rejection, and Argon2id hash verification without password leakage.
- **Boundary data:** min-1/min/max/max+1 code points; 3/50-character username boundaries with allowed/disallowed characters; case-insensitive duplicate username; Arabic/English category duplicates after trim/case rules; 5,242,880-byte photo accepted and +1 byte rejected; JPEG/PNG magic bytes versus wrong content/extension; multiple files rejected; path-traversal keys rejected; invalid coordinates outside KSA rejected; 9.99 m/10.0 m/10.01 m nearby boundaries; one-sided and inclusive Riyadh date ranges; pagination page beyond last clamps to last page; soft-deleted asset exclusion from list/search/map/dashboard and category in-use blocking.
- **Search normalization and relevance ordering:** fixture tests pair Arabic diacritics/alef/hamza/taa-marbuta/tatweel variants and assert they match without changing stored/displayed names, and that `%`/`_`/`\` are literal. Relevance tests assert exact full name/asset-number matches rank before prefix matches, which rank before partial matches; an asset takes its best tier across name and number; same-tier ties sort newest registration first with a stable order across pages; `order` is ignored with `sort=relevance`; explicit column sort overrides relevance; `sort=relevance` with missing/empty/whitespace-only search returns newest-first with no error; the UI sends `sort=relevance` only while an effective search is active and no column sort is chosen ([PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md)).
- **Database:** tests use a real local PostgreSQL/PostGIS test database created from migrations and assert indexes/FKs/enums/sequence/UUID v7 behavior, seed idempotence, and that a second seed run inserts nothing new.
- **Security/logging:** assert API errors include no SQL/stack/secret; log capture asserts no passwords, hashes, cookies, JWT, or full multipart body; role matrix verifies Viewer receives 403 on every System-Admin route and both roles receive identical read data where specified.
- **Timezone:** fixed UTC timestamps render as Gregorian `DD/MM/YYYY` in Asia/Riyadh (UTC+3) with Western digits; date filter boundaries use Riyadh day start/end inclusive; UTC ISO values remain in API payloads ([PRD-042](../prds/PRD-042-date-display-and-timezone.md)).
- **Roles and data used in evidence:** System Admin test account for mutation flows; Viewer read-only test account (admin-only routes show the localized not-authorized view while signed in, direct API mutations return 403); disabled account fails sign-in with the generic credential error and has its existing session rejected on the next protected request; test credentials/demo data stay outside git where secret and are never reused in real deployments ([TEST-CONDITIONS.md §7](TEST-CONDITIONS.md#7-roles-and-data-used-in-test-evidence)).

## 6. Feature-level test focus

Each feature technical specification's §6 defines the concrete unit/API/E2E/performance tests and completion criteria; the approved PRD acceptance criteria remain the source of expected behavior.

| Feature | Test specification | Focus |
|---|---|---|
| [FEAT-001](../features/FEAT-001-foundation-access.md) Foundation access | [TECH-SPEC-FEAT-001.md §6](TECH-SPEC-FEAT-001.md#6-tests-and-completion-criteria) | Sign-in, session idle/absolute expiry and sliding cap, CSRF, role/per-request checks, disabled account, account create/edit/reset separation and admin safety, Argon2id/no secret leakage, i18n/RTL and date formatter, route guards, responsive shell and accessibility checks |
| [FEAT-002](../features/FEAT-002-asset-registry.md) Asset registry | [TECH-SPEC-FEAT-002.md §6](TECH-SPEC-FEAT-002.md#6-tests-and-completion-criteria) | Category and asset API/validation boundaries, asset number/registration date, status rules, photo validation/replace/remove, 10 m same-category nearby boundary, soft delete/retention and category-in-use blocking, filters and one-sided/inclusive Riyadh dates, search normalization, relevance ordering and column-sort override, pagination clamping, frontend forms/list/search behavior and performance |
| [FEAT-003](../features/FEAT-003-geo-map.md) Interactive map | [TECH-SPEC-FEAT-003.md §6](TECH-SPEC-FEAT-003.md#6-tests-and-completion-criteria) | Map feed excludes soft-deleted assets and returns all matches without pagination, same filters as asset list, markers with three status color+glyph and legend, clustering, read-only details panel, shared filter updates, empty/error states, RTL/LTR unmirrored map, keyboard/focus, both roles, performance |
| [FEAT-004](../features/FEAT-004-dashboard.md) Dashboard | [TECH-SPEC-FEAT-004.md §6](TECH-SPEC-FEAT-004.md#6-tests-and-completion-criteria) | Dashboard endpoint auth/roles/identical counts, total = Good + Needs maintenance + Out of service, soft-deleted exclusion, zero-filled category and status counts, sum consistency, shared `/` landing for both roles, rendering/loading/empty/error states, no mutation controls, accessible table labels, RTL/LTR, performance |

Feature completion and completion criteria also include the task's quality-matrix row checks (strict type-check, lint/format, affected tests) and recorded checkpoint evidence where the matrix requires it. Full cross-browser E2E, accessibility, and performance evidence is collected at checkpoints per [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md).

## 7. Search relevance ordering — test contract summary

Approved by [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) and [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md); detailed test conditions are in [TEST-CONDITIONS.md §4](TEST-CONDITIONS.md#4-functional-security-and-data-test-conditions) and [TECH-SPEC-FEAT-002.md §6](TECH-SPEC-FEAT-002.md#6-tests-and-completion-criteria).

- When a search term is active and no column sort is chosen: exact full name or complete asset-number match ranks first, then prefix matches, then partial matches; an asset takes its best tier across name and number.
- Ties within a tier sort by newest registration first with a stable tie-breaker across pages.
- API contract: `sort=relevance` is part of the existing `sort` enum with default `created_at` kept; `order` is ignored with `sort=relevance`; missing, empty, or whitespace-only search falls back to `created_at desc` with HTTP 200 and no error.
- Explicit column sort overrides relevance; clearing search with no chosen column returns newest-first.
- UI sends `sort=relevance` only while an effective search term is active and no column sort is chosen; with no effective search and no chosen column it omits `sort` and `order`.

## 8. Task-level verification, harness, and current state

- **Task acceptance:** each task in [`SDD/tasks/`](../tasks/README.md) has Given/When/Then acceptance criteria. Before `Done`, the task record must show its [quality matrix](#4-quality-matrix-and-check-timing-approved) row, changed scope, and required checks with pass/fail results; a failed or not-run required check blocks `Done`.
- **Harness:** [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) implements the Playwright cross-browser E2E, axe accessibility, and performance harness and records sanitized evidence at checkpoints under `docs/testing/evidence/`. It is currently `Ready` (all listed dependencies Done); its Q1 planning decision was answered on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)).
- **No harness evidence yet:** application tests exist for the 26 `Done` tasks, but no cross-browser E2E, axe accessibility, or performance measurement files exist yet; all performance, browser, and accessibility targets are unverified until evidence is produced and recorded.
- **No coverage percentage threshold:** the approved records define no code-coverage percentage threshold. If a numeric threshold is wanted, it requires a new recorded decision through the SDD process, not an edit to this derived overview.
- **Gate status:** all 27 original tasks' Q1 planning decisions were answered on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; on 2026-12-18 the technical owner answered Q1 for the seven visual-parity tasks (option A, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)) and advanced all four features to `Building`; 26 tasks are `Done`, [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) are `Ready`, and 7 tasks are `Blocked` ([TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) waits on [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md); six visual-parity tasks wait on their listed dependencies). Stage approvals do not start implementation; a task starts only through the execution gate ([tasks/README.md](../tasks/README.md), [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## 9. Evidence checklist (summary)

From [TEST-CONDITIONS.md §8](TEST-CONDITIONS.md#8-evidence-checklist-before-claiming-completion):

- [ ] Environment recorded with actual CPU/RAM/OS/Node/PostgreSQL/PostGIS/browser versions and commit SHA.
- [ ] Dataset counts match the seeded 50 accounts / 10,000 non-deleted assets (or are labelled differently with the reason).
- [ ] Cold and warm runs recorded separately, at least 5 repetitions per required operation, raw values included.
- [ ] Median and p95 computed by the documented method and compared against ≤ 3 s page load and ≤ 2 s search/filter.
- [ ] Functional/API/E2E suites passed, or failures recorded with status; no failed/not-run required check in a `Done` task.
- [ ] Each task record lists its quality-matrix row, changed scope, and checks run with pass/fail results; full cross-browser E2E, accessibility, and performance evidence recorded at defined checkpoints.
- [ ] Browser matrix evidence recorded with versions and any `not run` reasons.
- [ ] Accessibility/zoom/keyboard/RTL checks recorded with actual results.
- [ ] No secrets, cookies, tokens, or passwords in evidence files or logs.

## 10. How to use and maintain this overview

1. Use this file to navigate the test specification; always follow the authoritative links for exact rules, values, and acceptance criteria.
2. Do not edit approved records through this file. Any change to testing rules, thresholds, matrix rows, environments, or coverage policy needs a new recorded decision through the SDD steps.
3. Keep this overview in sync only when an approved source changes; it remains a derived index with no independent approval status.
4. Related navigation: [Engineering plan package index](README.md), [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md), [TEST-CONDITIONS.md](TEST-CONDITIONS.md), [TDRs](../tdrs/README.md), [Tasks](../tasks/README.md), [PRDs](../prds/README.md), [Design system accessibility](../design-system/accessibility.md), [Stage approval record](../open-questions/APPROVALS-2026-12-16.md).
