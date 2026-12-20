# Test Conditions and Evidence

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Baseline:** v2; v1 archived at tag `v1-baseline`
- **Inputs:** [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [design-system/accessibility.md](../design-system/accessibility.md)
- **Implementing task:** [TASK-023-test-harness-and-measurement.md](../tasks/TASK-023-test-harness-and-measurement.md) (currently `Ready`: all listed dependencies Done; Q1 approved 2026-12-17, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md))
- **Stage gate:** Approved with the Engineering Planning stage (technical owner, 2026-12-16; [approval record](../open-questions/APPROVALS-2026-12-16.md)). This document defines the approved test conditions. It does not claim any target has been tested or met; implementation exists for the 26 `Done` tasks, while the full cross-browser E2E, accessibility, and performance harness awaits [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md).
- **Approved additions (2026-12-16):** updated to incorporate [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) (risk-based quality matrix and checkpoint execution), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md) (asset list relevance sort contract), and [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), approved in the technical owner's written answers recorded in [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md).

## 1. Purpose

This document fixes the **conditions** under which tests, performance targets, accessibility checks, and browser-support evidence are evaluated. It makes the approved targets measurable and repeatable: page load at most 3 seconds and search/filter at most 2 seconds at the initial data volume, without turning 50 accounts and 10,000 assets into a hard cap or inventing a concurrency target ([PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#8-delivery-operations-and-performance-conditions)).

This document and its target values are approved with the Engineering Planning stage ([approval record](../open-questions/APPROVALS-2026-12-16.md)). All numeric environment values below are planning reference values, not measured results; each run records its actual environment. A test result is only valid when its environment, commit, dataset, method, and raw measurements are recorded with it.

## 2. Test layers and gates

| Layer | Tooling | Scope | Required when |
|---|---|---|---|
| Frontend unit/component | Vitest + Testing Library | validation, i18n/RTL, date formatting, forms, lists, dialogs, map marker/legend/color logic, dashboard zero counts, empty/loading/error states | Narrowest affected component tests during editing, affected layer tests at task close, full frontend unit suite at checkpoints when required by the [quality matrix](#21-quality-matrix-and-check-timing) ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)); harness implemented by [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) |
| Backend unit/API | Jest + ts-jest + Supertest | DTO validation, auth/session/CSRF/roles, account protections, category uniqueness/in-use guard, asset CRUD, photo validation/replace, proximity, search/date filters, search relevance ordering, pagination clamp, dashboard aggregates, logging redaction | Narrowest affected tests during editing, affected backend unit/API tests at task close per the [quality matrix](#21-quality-matrix-and-check-timing) ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)); real local PostgreSQL/PostGIS test database |
| Database integration | Jest against local PostgreSQL + PostGIS + `pg_trgm` | migrations, UUID v7 defaults, sequence/asset number, enums, unique/functional indexes, GiST/GIN/partial indexes, FK RESTRICT, soft-delete queries, seed idempotence | [TASK-005](../tasks/TASK-005-initial-schema-entities-and-constraints.md), [TASK-010](../tasks/TASK-010-bootstrap-and-demo-seeds.md), [TASK-011](../tasks/TASK-011-categories-backend.md) to [TASK-015](../tasks/TASK-015-asset-search-filter-sort-pagination-backend.md), [TASK-026](../tasks/TASK-026-dashboard-aggregates-backend.md) when data access changes, per the [quality matrix](#21-quality-matrix-and-check-timing) |
| Browser E2E | Playwright | black-box user flows per role in Chromium, Firefox, WebKit (Safari engine mapping), Edge where available | Relevant flows at task close per the [quality matrix](#21-quality-matrix-and-check-timing); full cross-browser matrix only at checkpoints (feature completion, wave boundary, pre-delivery) via [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)) |
| Performance | Documented harness scripted against seeded trial dataset | page load and search/filter timings at 50 accounts / 10,000 non-deleted assets, including relevance-ordered asset search | [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) at checkpoints (feature completion, wave boundary, pre-delivery); not on every edit or routine task ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)); re-run per evidence rule |
| Accessibility | Automated checks (keyboard/axe where available) plus documented manual checks | WCAG 2.2 AA baseline per [accessibility.md](../design-system/accessibility.md) | Component-level checks in UI tasks per the [quality matrix](#21-quality-matrix-and-check-timing); full automated and manual checks at checkpoints via [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)) |

Every task must pass, before it can move to `Done`, strict type-check, lint/format check, and the affected unit/API/E2E tests required by its [quality matrix](#21-quality-matrix-and-check-timing) row ([TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)). A failed or not-run required check blocks `Done`.

### 2.1 Quality matrix and check timing

[PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) and [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md) add relevance-ordered asset list search to the tests below; [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) fixes which checks run at each moment. The minimum checks by change scope are:

| Change scope | During editing (narrowest check) | Before the task moves to `Done` | At a checkpoint (feature completion, wave boundary, pre-delivery) |
|---|---|---|---|
| Specs/docs only (`SDD/`, docs, README) | `sdd_check.py check` (link and structure check) and Markdown review; no application tests | Same | Same as task close; no application tests |
| Copy, translation, or styling only (no logic) | Affected component test where one exists, plus type-check and lint on touched files | Affected frontend unit/component tests, type-check, and lint | Cross-browser E2E and accessibility checks |
| Frontend behavior | Affected Vitest + Testing Library tests, type-check, and lint | Affected frontend unit/component tests (full frontend unit suite when shared code changed), type-check, and lint | Cross-browser E2E and accessibility checks |
| Backend/API behavior without schema change | Affected Jest/ts-jest/Supertest unit/API tests, type-check, and lint | Affected backend unit/API tests, plus PostgreSQL/PostGIS integration tests when data access changed; type-check and lint | Relevant E2E flows and performance measurement when the page-load, search, or filter path is touched |
| Schema, migration, or data-access change | Affected Jest database integration tests against local PostgreSQL/PostGIS, type-check, and lint | Affected backend unit/API and database integration tests, type-check, and lint | Cross-browser E2E and performance measurement |
| Cross-cutting change (auth, security, validation, shared contracts) | Affected tests in every touched layer, type-check, and lint | Relevant unit/API/integration suites for every touched layer, type-check, and lint | Cross-browser E2E, accessibility, and performance checks |

Rules that apply with the matrix:

- **Highest scope:** a change is classified by the highest scope it touches; multi-scope changes use the strictest row.
- **During editing:** run only the narrowest relevant check for the touched scope; do not run the full application suite on every edit.
- **Task close:** type-check, lint/format, and the row's required tests must pass and be recorded in the task record against its acceptance criteria; a failed or not-run required check blocks `Done`.
- **Checkpoints only:** the full application suites — cross-browser E2E in Chromium, Firefox, WebKit (Safari mapping), and Edge where available — plus accessibility and performance checks run only at feature completion, a wave boundary, or before trial delivery/acceptance. They do not run on every edit or routine task.
- **Evidence:** each task record lists its matrix row, changed scope, checks run, and pass/fail results; checkpoint evidence follows the environment, dataset, cold/warm, and raw-measurement rules in this document.

## 3. Performance test conditions

### 3.1 Dataset (initial volume, not a cap)

The performance harness uses the opt-in demo/performance seed ([DB-014](../DATABASE.md#db-014)) loaded into a fresh local database on the same run machine:

| Dimension | Seeded value | Notes |
|---|---|---|
| Accounts | 50 active/inactive accounts across both roles | At least one active System Admin and one Viewer; credentials are test-only and never production |
| Asset categories | 10 categories | Includes the three seeded initial categories plus seven seeded test categories; bilingual names and descriptions |
| Assets | 10,000 non-deleted assets | Distributed across all categories and all three statuses; coordinates spread across Saudi Arabia with a dense cluster for map/search stress; registration dates spread across multiple months |
| Photos | A deterministic subset (reference 500 assets) with small valid JPG/PNG files; rest without photo | Keeps dataset generation bounded while exercising optional photo |
| Soft-deleted rows | Reference 100 rows retained | Verifies exclusion from list/search/map/dashboard and inclusion in category-in-use |
| User deletion/cleanup | Database dropped and re-seeded for every full run | Makes runs reproducible from the migration + seed commands |

The dataset is **initial volume** for acceptance evidence. It is not a capacity cap, and this plan does not claim any concurrency or throughput target beyond what [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) requires ([PRD-040](../prds/PRD-040-performance-and-capacity-targets.md)).

### 3.2 Environment record (captured per run)

Each performance evidence record includes the actual values:

| Item | How recorded | Reference value (planning baseline; actual run environment recorded) |
|---|---|---|
| Machine | Hostname and CPU model | 4-core x64 laptop/desktop, 8 GB RAM or better |
| CPU / RAM / disk | `lscpu`/`Get-CimInstance` and free-space output | Actual values, never invented |
| OS | Version/build | Actual values |
| Node.js and package manager versions | command output | Pinned project versions |
| PostgreSQL / PostGIS / `pg_trgm` versions | SQL query output | Local PostgreSQL 16+/PostGIS 3+ (actual recorded) |
| Commit SHA | `git rev-parse HEAD` of tested build | Actual SHA |
| Build mode | Development or production build | Production build (`vite build` + compiled API) unless labelled otherwise; local trial serves the built frontend |
| Dataset seed | Seed command, counts per table, dataset hash or seed revision | 50 accounts, 10 categories, 10,000 non-deleted assets |
| Network condition | Browser and app on same machine via loopback, or documented throttled profile | Local loopback for the primary target; throttled profile optional and labelled separately |
| Cache state | Cold or warm definition below | Both recorded separately |
| Browser | Browser + version | Chromium, Firefox, WebKit (Safari mapping) and Edge where available |

### 3.3 Cold vs warm definitions

- **Cold page load:** new browser context (fresh cache and no HTTP cache), first navigation to the route after the built app and API are running; the run records time from navigation start until the main content is visible and interactive (no loading skeleton for the primary content) plus the network completion time. Repeat each route at least 5 times in fresh contexts and report every run.
- **Warm page load:** same browser context after one completed navigation/cache fill; client-side route navigation or reload with cached static assets. Repeat at least 5 times and report every run.
- **Search/filter timing:** from the triggering UI event (typing paused at debounce settle, selecting a filter, clearing filters) to the updated result count/list or map markers being visible with no pending request; API response duration is recorded separately. Repeat the representative query set at least 5 times each.
- **Cold/warm labels** must appear in every table; results must not be averaged across cache states.

### 3.4 Representative operations and targets

| Operation | Target | Measurement endpoint |
|---|---|---|
| Dashboard home load (`/`) | ≤ 3,000 ms cold and warm, including summary API | Navigation start → KPI tiles/categories/statuses rendered |
| Asset list load (`/assets`) | ≤ 3,000 ms, 10-row first page | Navigation start → rows rendered |
| Map load (`/map`) | ≤ 3,000 ms including markers/clustering rendered | Navigation start → map markers/legend visible |
| Asset search by name (partial + Arabic normalization variants, relevance order: exact → prefix → partial) | ≤ 2,000 ms | Typing/settle → filtered list/map rendered; list preserves relevance order while no column sort is chosen |
| Asset search by asset number | ≤ 2,000 ms | Input → result rendered |
| Category/status filters | ≤ 2,000 ms | Selection → results rendered |
| Registration-date range (both bounds and one-sided `from`-only / `to`-only) | ≤ 2,000 ms | Apply → results rendered |
| Combined search + filters + clear filters | ≤ 2,000 ms | Action → results rendered, empty state when none |
| Map filter update | ≤ 2,000 ms | Filter action → matching markers rendered, no pagination cap |
| Categories/accounts list page navigation | ≤ 2,000 ms (target when tested alongside search/filter) | Page action → rows rendered |

All timings are recorded in milliseconds with raw run values, median, and 95th percentile. Percentile computation uses a documented method (nearest-rank or linear interpolation, labelled with the data). A run below the minimum repetition count is labelled `informational` and cannot satisfy acceptance evidence.

### 3.5 Pass rule and raw evidence

- **Pass rule:** median and 95th percentile for each required cold/warm operation are at or below its target under the recorded conditions, with no failed requests and no console errors.
- **Evidence record format:** Markdown or JSON file per run containing commit SHA, date/time, operator, environment table, dataset counts, method, repetition count, cold/warm label, browser/version, all raw measurements in ms, computed median/p95, pass/fail per operation, and links to any supporting screenshots or HTTP request timings.
- **Where recorded:** evidence files are committed under the approved `docs/testing/evidence/` location (created by [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md)) and summarized in the task implementation record. Until such evidence exists, the performance target is **not verified**.

## 4. Functional, security, and data test conditions

- **Authentication/session:** tests with a controllable clock verify idle timeout, absolute expiry, sliding touch capped at absolute expiry, sign-out cookie clearing, disabled-account rejection on the next request, role-change effect on next request, CSRF Origin/Referer rejection, and Argon2id hash verification without password leakage.
- **Accounts/categories/assets boundary data:** validation tests cover min-1, min, max, and max+1 code points; 3/50-character username boundaries with allowed/disallowed characters; case-insensitive duplicate username; Arabic/English category duplicates after trim/case rules; 5,242,880-byte photo accepted and +1 byte rejected; JPEG/PNG magic bytes versus wrong content/extension; multiple files rejected; path-traversal keys rejected; invalid coordinates outside KSA rejected; 9.99 m/10.0 m/10.01 m nearby boundaries; one-sided and inclusive Riyadh date ranges; pagination page beyond last clamps to last page; soft-deleted asset exclusion from list/search/map/dashboard and category in-use blocking.
- **Search normalization and relevance ordering:** fixture tests pair Arabic diacritics/alef/hamza/taa-marbuta/tatweel variants and assert they match without changing stored/displayed names, and `%`/`_`/`\` are literal; relevance tests assert exact full name/asset-number match ranks before prefix matches, which rank before partial matches, same-tier ties sort newest registration first with a stable order across pages, `order` is ignored with `sort=relevance`, explicit column sort overrides relevance, and `sort=relevance` with missing/empty/whitespace-only search returns newest-first with no error ([PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md)).
- **Database tests:** use a real local PostgreSQL/PostGIS test database created from migrations; assert indexes/FKs/enums/sequence/UUID v7 behavior, seed idempotence, and that a second seed run inserts nothing new.
- **Security/logging tests:** assert API errors include no SQL/stack/secret; log capture asserts no passwords, hashes, cookies, JWT, or full multipart body; role matrix verifies Viewer receives 403 on every System-Admin route and both roles receive identical read data where specified.
- **Timezone tests:** fixed UTC timestamps render as Gregorian `DD/MM/YYYY` in Asia/Riyadh (UTC+3) with Western digits; date filter boundaries use Riyadh day start/end inclusive; UTC ISO values remain in API payloads.
- **Asset details page and demo photos (2026-12-20):** tests assert `/assets/:id` is authorized for both roles, shows all read-only fields with the photo/no-photo and notes/no-notes states, a read-only location map, and a "View on map" link to `/map?asset=<id>` with no filters/search/edit controls, and returns a localized not-found state for missing or soft-deleted ids; a freshly seeded demo database stores flat `<64 lowercase hex>.<png|jpg>` photo keys at the uploads root and `GET /api/v1/photos/<key>` returns 200 with image bytes (401 unauthenticated); `/map?asset=<id>` selects the asset and reveals/highlights its plotted marker without repeated re-focus ([PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [DS-045](../design-system/README.md#ds-045)).

## 5. Browser and responsive matrix

| Browser | Engine/channel | Evidence type | Scope |
|---|---|---|---|
| Chrome | Stable desktop (latest at test date, version recorded) | Playwright Chromium automated + manual check | Full flow suite, RTL/LTR, map |
| Microsoft Edge | Stable desktop (Chromium) | Playwright Chromium channel or manual check with version recorded | Core flows, responsive shell |
| Firefox | Stable desktop | Playwright Firefox automated + manual check | Full flow suite, RTL/LTR, map |
| Safari | Playwright WebKit automated proxy plus manual Safari on macOS/iOS where available at test time | Automated WebKit suite + manual note with OS/Safari version and any engine differences | Core flows, RTL/LTR, map, upload input |
| Mobile viewport | Chromium/Firefox emulated widths 375 px and 390 px; manual device where available | Automated responsive checks + screenshots | Sign-in, shell, lists, forms, dialogs, map details sheet |

Browser versions are captured at test time, never assumed. If a required browser is unavailable on the test machine, the evidence marks it `not run` with the reason and the task cannot claim full browser acceptance until it is run or the owner approves a documented substitute ([PRD-041](../prds/PRD-041-supported-browsers.md)).

## 6. Accessibility and zoom checks

- **Baseline:** WCAG 2.2 AA per [accessibility.md](../design-system/accessibility.md) and [DS-017](../design-system/README.md#ds-017), with visible focus, logical tab order, semantic landmarks/headings, labelled form fields and error announcements, dialog focus trapping/return, keyboard-operable markers and controls, 44 px touch targets, and no color-only status encoding.
- **Automated checks:** axe or equivalent scan per primary screen in Arabic and English, plus structural checks in component tests; results recorded with tool/version and violations (zero critical/serious expected before Done).
- **Manual checklist (recorded per screen):** keyboard-only flow for sign-in, list filter/sort/pagination, asset create/edit/save, soft-delete confirm/cancel, category create/delete-blocked, account edit/reset/disable, map marker selection/details close, language switch; screen-reader smoke check where available; RTL and LTR layout; focus visibility.
- **Zoom/reflow:** check at 100%, 200% browser zoom, and 400% / 320 CSS px reflow on primary screens; no loss of content or function, no two-dimensional scrolling except the intentional map canvas; map controls remain reachable; fixed header/sidebar do not obscure main content.
- **Evidence:** accessibility record includes screen, locale, browser, tool/version, checks performed, actual results, issues found and resolution/status; unperformed checks are marked `not run` with reason.

## 7. Roles and data used in test evidence

- **System Admin test account:** can view dashboard/assets/map and manage categories/accounts/assets; used for mutation flows.
- **Viewer test account:** can view dashboard/assets/map identity and read-only details; `/categories` and `/accounts` show the localized not-authorized view while remaining signed in; direct API mutations return 403.
- **Disabled account:** sign-in fails with the generic credential error; an existing session is rejected on the next protected request.
- **Test fixtures:** credentials and demo data are test-only, stored/generated outside git where secret, and never reused in real deployments.

## 8. Evidence checklist before claiming completion

- [ ] Environment recorded with actual CPU/RAM/OS/Node/PostgreSQL/PostGIS/browser versions and commit SHA.
- [ ] Dataset counts match the seeded 50 accounts / 10,000 non-deleted assets (or labelled differently with reason).
- [ ] Cold and warm runs recorded separately, at least 5 repetitions per required operation, raw values included.
- [ ] Median and p95 computed by the documented method and compared against ≤3 s page load and ≤2 s search/filter.
- [ ] Functional/API/E2E suites passed, or failures recorded with status; no failed/not-run required check in a `Done` task.
- [ ] Each task record lists its quality-matrix row, changed scope, and checks run with pass/fail results; full cross-browser E2E, accessibility, and performance evidence is recorded at the defined checkpoints ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)).
- [ ] Browser matrix evidence recorded with versions and any `not run` reasons.
- [ ] Accessibility/zoom/keyboard/RTL checks recorded with actual results.
- [ ] No secrets, cookies, tokens, or passwords in evidence files or logs.

## 9. Open items

- This test-conditions plan and its reference values are Approved with the Engineering Planning stage (technical owner, 2026-12-16; [approval record](../open-questions/APPROVALS-2026-12-16.md)). The reference machine profile, dataset photo/soft-delete subset counts, repetition counts, and evidence folder location are approved planning reference values, not measured results.
- This plan does not yet contain measured evidence; no performance or accessibility pass is claimed until [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) runs and records evidence. [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) are `Ready` (all listed dependencies Done, Q1 approved), 26 tasks are `Done`, and 7 tasks are `Blocked` ([TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) and the six visual-parity tasks [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md)). All 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; the seven visual-parity tasks' own Q1 questions were answered on 2026-12-18 (option A, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)), and all four features are `Building`. Product Design and [DS-001](../design-system/README.md#ds-001) to [DS-039](../design-system/README.md#ds-039) were approved separately on 2026-12-16, and [DS-040](../design-system/README.md#ds-040) on 2026-12-18 (superseding [DS-011](../design-system/README.md#ds-011)).
- Approved 2026-12-16 additions: [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) fixes change-scope-based check timing and checkpoints; [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md) fixes the `sort=relevance` API contract tested by the search scenarios; both were approved in the written answers recorded in [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md).
