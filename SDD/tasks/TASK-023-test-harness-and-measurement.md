# TASK-023: Create the cross-browser E2E, accessibility, and performance measurement harness and record sanitized evidence at the documented trial dataset

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** None (project-wide)
- **Kind:** Build
- **Depends on:** [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-009](TASK-009-accounts-administration-backend.md), [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-011](TASK-011-categories-backend.md), [TASK-012](TASK-012-photo-storage-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-014](TASK-014-nearby-warning-backend.md), [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md), [TASK-016](TASK-016-asset-form-frontend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md), [TASK-019](TASK-019-map-page-filters-details.md), [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-022](TASK-022-backup-restore-and-log-operations.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-026](TASK-026-dashboard-aggregates-backend.md), [TASK-027](TASK-027-dashboard-home-frontend.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-033](../ARCHITECTURE.md#arch-033), [ARCH-042](../ARCHITECTURE.md#arch-042), [DB-011](../DATABASE.md#db-011), [DS-017](../design-system/README.md#ds-017), [DS-031](../design-system/README.md#ds-031), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039), [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md), TEST-CONDITIONS
- **Touches:** e2e, backend/test/performance, docs/testing/evidence, playwright.config.ts, package.json, yarn.lock
- **Thread:** None
- **Issue:** [#129](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/129)

## What

Build the Playwright cross-browser end-to-end and accessibility harness plus performance measurement scripts against the documented 50-account, 10,000-asset dataset, and record sanitized, environment-tagged evidence for both targets and the browser/accessibility matrix. The full harness runs at checkpoints — feature completion, wave boundary, and before trial delivery/acceptance — not on every edit or routine task ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)); the E2E suite covers relevance-ordered asset search and its column-sort override per [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) and [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md).

**Out of scope:** Feature implementation or bug fixes (failures are triaged and routed as Fix tasks), paid load-testing services, production-scale concurrency/soak testing, and any fabricated or estimated values in evidence files.

## Why

[PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) requires measured page load at most 3 seconds and search/filter at most 2 seconds under documented test conditions at the initial volume; [PRD-041](../prds/PRD-041-supported-browsers.md) requires Chrome, Edge, Firefox, and Safari support; [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), and the design system accessibility baseline require bilingual RTL/LTR and WCAG 2.2 AA checks; [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) requires relevance ordering of asset list searches. [TDR-020](../tdrs/TDR-020-testing-strategy.md) and TEST-CONDITIONS fix the harness layers, cold/warm definitions, repetition, and evidence format, and [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) fixes that the full cross-browser E2E, accessibility, and performance suites run at defined checkpoints rather than on every edit or routine task; [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md) fixes the relevance API contract the E2E and performance scenarios exercise.

## How

1. Create an `e2e/` Playwright workspace with configs for Chromium (Chrome channel when available), Edge, Firefox, and WebKit (Safari engine mapping), desktop and a 375 px mobile viewport; configure base URL and startup assumptions through environment variables, and document how the local trial stack and demo seed are started without committed real credentials.
2. Write black-box E2E specs covering both roles and both languages: sign-in/sign-out and route guards, Viewer read-only navigation/dashboard/assets/map, admin not-authorized view, account create/edit/reset/disable and last-admin/self errors, category create/edit/duplicate/in-use delete block, asset create/edit/photo replace-remove/soft-delete confirmation, list search Arabic normalization/filter/sort/pagination including relevance ordering (exact → prefix → partial match order while searching with no column sort chosen, explicit column sort overriding relevance, clearing search returning to newest-first), map shared filters/marker selection/details close, nearby warning, dashboard zero-count updates, and language switch RTL/LTR persistence.
3. Add automated accessibility scans using axe-core with Playwright on each primary screen in Arabic and English (login, dashboard, assets list, asset form, map, categories, accounts, not-authorized), failing on serious or critical violations, plus a documented manual checklist for keyboard-only flows, visible focus, dialog focus return, error announcements, 200% zoom, 320 px reflow, contrast, and RTL logical order per TEST-CONDITIONS.
4. Create a performance harness that consumes the documented demo dataset (50 accounts, 10 categories, 10,000 non-deleted assets, 500 photos, 100 soft-deleted rows) and records the actual machine/OS/Node/PostgreSQL/browser versions, commit, dataset counts, build mode, loopback network, and tile-mocking configuration; measure cold page loads with new browser contexts and warm page loads in a reused context for the primary screens, plus search/filter events on list and map, at least 5 repetitions each, saving raw JSON/CSV and computing median and p95.
5. Evaluate each measured run against the approved thresholds (page load median and p95 ≤3 s; search/filter median and p95 ≤2 s) under the documented cold/warm labels and list or map target, without averaging cold and warm results together; write raw results, environment metadata, and pass/fail comparison to a dated evidence folder under `docs/testing/evidence/`.
6. Record the browser matrix with actual browser and OS versions and mark any unavailable browser `not run` with the reason instead of assuming results; record accessibility and manual checklist results; ensure evidence files contain no credentials, cookies, tokens, or passwords, and that rerunning the harness regenerates the evidence deterministically enough to compare runs.
7. Classify any failed test, threshold miss, or accessibility violation in the evidence summary with a triage note for a follow-up Fix task; do not hide failures, edit thresholds, or hand-tune measurements inside this task, and include the exact rerun commands in the evidence README.
8. Run the full harness at the defined checkpoints — feature completion, wave boundary, and before trial delivery/acceptance — and record each checkpoint run's date, commit, scope, and result; do not schedule the full cross-browser E2E, accessibility, and performance suites on every edit or routine task, and record task-level checks using the changed-scope row of [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md).

## Acceptance criteria

- **Given** a checkpoint (feature completion, wave boundary, or pre-delivery) and the local trial stack with the documented dataset is running, **When** the E2E suite runs across configured projects, **Then** both-role flows pass in Chromium, Firefox, WebKit, and Edge where installed, including relevance-ordered list search and column-sort override, and the evidence records each browser version or a `not run` reason; the full harness is scheduled only at checkpoints, not on every edit or routine task ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)).
- **Given** a searchable asset set with exact, prefix, and partial name/number matches, **When** the user searches on `/assets` with no column sort chosen, **Then** the E2E run observes exact-result before prefix-result before partial-result ordering; **When** the user chooses a column sort, **Then** that column order appears; **When** the user clears the search, **Then** the newest-first default list returns ([PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md)).
- **Given** the performance harness runs the cold and warm page-load and search/filter scenarios with at least 5 repetitions each, **When** results are written, **Then** the evidence includes actual environment metadata, commit, dataset counts, every raw timing, median, p95, and pass/fail against ≤3 s page load and ≤2 s search/filter under the documented conditions.
- **Given** any timing exceeds its target or any E2E/a11y check fails, **When** the task closes its evidence, **Then** the failure is reported honestly with reproduction details and triage note rather than omitted, averaged across cold/warm, or marked passed.
- **Given** automated accessibility scans on primary screens in Arabic and English, **When** axe-core runs, **Then** zero serious or critical violations are recorded; manual keyboard, focus, 200% zoom, 320 px reflow, contrast, and RTL checks are recorded with actual results and any exception.
- **Given** the browser matrix, **When** evidence is reviewed, **Then** each required browser (Chrome, Edge, Firefox, Safari/WebKit) shows a version and result or an explicit `not run` reason with the limitation stated.
- **Given** any file under `docs/testing/evidence/`, **When** scanned, **Then** it contains no passwords, cookies, session tokens, JWTs, or secret env values.
- **Given** the harness code and evidence, **When** its lint/type checks, harness unit checks, and the quality-matrix required checks for the harness's change scope run, **Then** they pass and exact rerun commands are documented; task records list their [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) matrix row, changed scope, and checks run with pass/fail results.

## Blockers

None.

## Open questions

None

## Planning decisions

**Q1:** Should TASK-023 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-19
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| playwright.config.ts | Created | Playwright projects `chromium`, `chrome`, `edge`, `firefox`, `webkit`, `mobile-chromium-375`; `E2E_PROJECTS` selection (`all` = full matrix), `E2E_NO_WEBSERVER`, app/API URL envs (How step 1) |
| package.json, yarn.lock | Modified | Added `@playwright/test`, `@axe-core/playwright`, and `test:e2e` / `test:perf` / `test:perf:selftest` scripts (How steps 1, 3, 4) |
| e2e/serve-dist.mjs | Created | Production static server with `/api` proxy and `E2E_DIST_DIR` support for checkpoint runs (How step 1) |
| e2e/README.md, e2e/.env.example | Created/Modified | Startup assumptions, production-stack instructions, browser projects, axe reports, performance harness, support helpers, and rerun commands (How steps 1, 3, 6) |
| e2e/support/{index,auth,api,cleanup,data,env,locale,select,a11y}.ts | Created/Modified | Shared sign-in/role helpers, API client with `Origin` header, unique data, cleanup, locale pinning, combobox selection, axe wrapper (How steps 2, 3) |
| e2e/{auth,assets,assets-search,categories,users,dashboard,map,responsive}.spec.ts | Created/Modified | Black-box E2E coverage for both roles, both languages, relevance ordering and sort override, CRUD, map, and 375 px mobile (How step 2) |
| e2e/accessibility.spec.ts, e2e/a11y-manual.spec.ts | Created | axe-core scans on 8 screens in en/ar failing on serious/critical, and automated manual checklist (How step 3) |
| backend/test/performance/{run.ts,stats.ts,selftest.ts} | Created/Modified | Production-stack performance harness: environment/dataset capture, 21 scenarios × 5 reps, cold/warm separation, raw JSON/CSV, median/p95, pass rule; allowed external host list emptied after [TASK-041](TASK-041-self-host-ibm-plex-fonts.md) (How steps 4–6) |
| docs/testing/evidence/2026-12-19/README.md | Created | Checkpoint evidence summary, browser matrix, axe and manual a11y results, method, attempts/triage, exact rerun commands |
| docs/testing/evidence/2026-12-19/accessibility/axe-*.json | Created | Per-project axe reports (5 projects × 16 scans) |
| docs/testing/evidence/2026-12-19/performance/{environment.json,raw.json,raw.csv,summary.md} | Created | Final performance evidence: 21/21 PASS, raw timings, environment, dataset counts |
| docs/testing/evidence/2026-12-19/performance-attempt-{1,2,3}/ | Created | Preserved earlier failing/intermediate attempts with triage notes (not hidden) |
| docs/testing/evidence/2026-12-18/performance/ | Created | Earlier passing 21/21 run on `geowathiq_demo` kept for comparison |
| e2e/a11y-manual.spec.ts, frontend/src/shared/ui/dialog.tsx, frontend/src/app/guards/NotAuthorizedPage.tsx, frontend/src/styles/theme.css | Modified via [TASK-039](TASK-039-restore-dialog-focus-to-trigger.md)/[TASK-040](TASK-040-fix-not-authorized-contrast.md) | Fixes routed from the initial checkpoint failures (dialog focus return; 403 contrast) |
| frontend/index.html, frontend/src/main.tsx, frontend/src/styles/fonts.*, frontend/public/fonts/*, frontend/src/shared/components/filters/asset-filter-bar.* | Modified via [TASK-041](TASK-041-self-host-ibm-plex-fonts.md)/[TASK-042](TASK-042-reduce-search-debounce-latency.md) | Fixes routed from the performance failures (self-hosted fonts; 150 ms search debounce) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a checkpoint and the running trial stack, When the E2E suite runs across configured projects, Then both-role flows pass in Chromium, Firefox, WebKit, Edge where installed, including relevance ordering and column-sort override, and evidence records each browser version or `not run` reason; full harness runs only at checkpoints | Final matrix `E2E_PROJECTS=all` on production stack: `86 passed (4.8m)`, exit 0, 17 tests each for chromium/chrome/edge/firefox/webkit + 1 mobile responsive test; versions recorded in `docs/testing/evidence/2026-12-19/README.md` (Chromium 160.0.8195.19, Chrome 159.0.8154.60, Edge 159.0.4402.72, Firefox 162.0, WebKit 27.2); no browser `not run` | Pass |
| 2 | Given exact/prefix/partial matches, When searching on `/assets`, Then exact before prefix before partial, column sort overrides, clearing returns newest-first | `e2e/assets-search.spec.ts` passed in all 5 desktop projects in the final matrix (relevance request `sort=relevance` with no `order`, exact/prefix/partial ordering assertions, column-sort override, clear search) | Pass |
| 3 | Given the performance harness runs cold/warm page loads and search/filter with ≥5 reps, Then evidence includes environment, commit, dataset counts, raw timings, median, p95, pass/fail against ≤3 s / ≤2 s | `yarn test:perf` final run: 21/21 scenarios PASS, 5 reps each, `environment.json`/`raw.json`/`raw.csv`/`summary.md` written under `docs/testing/evidence/2026-12-19/performance/`; dataset counts 50/10/10000/100/500 verified from DB | Pass |
| 4 | Given any timing exceeds target or any E2E/a11y check fails, When evidence closes, Then failure reported honestly with triage note, not omitted/averaged/marked passed | Attempts 1 (7/21 failed), 2 (2/21 failed), 3 (21/21 but external font hosts still allowed), and the intermediate 85/86 matrix Firefox stall are preserved and explained in the evidence README; fixes routed to [TASK-039](TASK-039-restore-dialog-focus-to-trigger.md)–[TASK-042](TASK-042-reduce-search-debounce-latency.md) with owner answers; final run is clean | Pass |
| 5 | Given axe-core scans on primary screens in en/ar, Then zero serious/critical; manual keyboard, focus, 200% zoom, 320 px reflow, contrast, RTL checks recorded with actual results | 5 projects × 16 scans = 80 scans, axe-core 4.14.1, 0 violations, 0 serious/critical; `e2e/a11y-manual.spec.ts` 5 tests × 5 projects passed (keyboard/skip link, alert announcement, dialog focus return, 640×360 and 320×640 no horizontal overflow, RTL/LTR shell order); contrast covered by axe color-contrast 0 violations | Pass |
| 6 | Given the browser matrix, Then each required browser (Chrome, Edge, Firefox, Safari/WebKit) shows version and result or explicit `not run` reason | All required browsers installed and executed; versions and results recorded in evidence README and run log summary | Pass |
| 7 | Given any file under `docs/testing/evidence/`, When scanned, Then it contains no passwords, cookies, session tokens, JWTs, or secret env values | Regex scan of `docs/testing/evidence` for password/secret/token/authorization/cookie/JWT/`eyJ...`/known dev values: no matches; only environment metadata, counts, and measured values stored | Pass |
| 8 | Given the harness code and evidence, When lint/type checks, harness unit checks, and quality-matrix required checks run, Then they pass and rerun commands are documented; task records list matrix row, scope, checks | Frontend unit 74 files/599 tests, backend unit 8 suites/128 tests, `test:perf:selftest` passed, frontend and backend typecheck/lint/format passed, frontend/backend builds passed, `sdd_check.py check` 0 errors; rerun commands in evidence README and `e2e/README.md`; matrix row: Cross-cutting change / checkpoint (full cross-browser E2E, accessibility, performance), changed scope: E2E/a11y/performance harness + evidence docs | Pass |

Commands run: `yarn test:perf` : 21/21 scenarios PASS (final evidence); `yarn test:perf:selftest` : passed; full matrix `E2E_PROJECTS=all` : 86 passed (4.8m), exit 0; targeted Firefox `e2e/auth.spec.ts` : 3 passed (29.9s) after an intermediate 85/86 transient timeout; `yarn --cwd frontend test` : 74 files, 599 tests passed; `yarn --cwd frontend typecheck` / `lint` / `format:check` / `build` : passed; `yarn --cwd backend test --runInBand` : 8 suites, 128 tests passed; `yarn --cwd backend typecheck` / `lint` / `format:check` : passed; `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` / `check` : 0 errors.

### Deviations
- The initial checkpoint failed on app defects and performance misses; following the owner's written answers they were routed to Fix tasks instead of being fixed inside TASK-023: [TASK-039](TASK-039-restore-dialog-focus-to-trigger.md) (dialog focus return), [TASK-040](TASK-040-fix-not-authorized-contrast.md) (403 contrast), [TASK-041](TASK-041-self-host-ibm-plex-fonts.md) (self-hosted fonts), and [TASK-042](TASK-042-reduce-search-debounce-latency.md) (150 ms search debounce). Their records and the owner answers are in `SDD/open-questions/ANSWERS-2026-12-19-task-039-040.md` and `ANSWERS-2026-12-19-perf-fixes.md`.
- The final performance run uses the `geowathiq` database (the `geowathiq_demo` database no longer exists and the local postgres superuser password is unavailable); the earlier 2026-12-18 evidence used `geowathiq_demo`. Same seed revision and documented dataset counts.
- After [TASK-041](TASK-041-self-host-ibm-plex-fonts.md) self-hosted fonts, the performance harness allowed-external-host list was emptied in `backend/test/performance/run.ts`; attempt 3 was preserved and the run repeated so final evidence shows zero external requests.
- Root harness files (`playwright.config.ts`, `package.json`, `yarn.lock`) were added to Touches for accuracy.

### Follow-ups
- `SDD/design-system/typography.md` still mentions loading fonts from the Google Fonts CDN; `task-planner` should update it to reflect the self-hosted implementation allowed by [DS-021](../design-system/README.md#ds-021).
- One intermediate Firefox matrix run hit a non-reproducible actionability timeout in `e2e/auth.spec.ts` (85/86); targeted rerun and the final full matrix passed. If it recurs, investigate Playwright Firefox stability around the invalid-sign-in alert transition.
- `TASK-024` is now unblocked (depends on TASK-023 Done); `TASK-033` and `TASK-035` remain for the visual-parity workstream.
