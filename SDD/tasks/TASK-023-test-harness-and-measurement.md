# TASK-023: Create the cross-browser E2E, accessibility, and performance measurement harness and record sanitized evidence at the documented trial dataset

- **Status:** Ready
- **Date:** 2026-12-17
- **Feature:** None (project-wide)
- **Kind:** Build
- **Depends on:** [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-009](TASK-009-accounts-administration-backend.md), [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-011](TASK-011-categories-backend.md), [TASK-012](TASK-012-photo-storage-backend.md), [TASK-013](TASK-013-assets-core-backend.md), [TASK-014](TASK-014-nearby-warning-backend.md), [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md), [TASK-016](TASK-016-asset-form-frontend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md), [TASK-019](TASK-019-map-page-filters-details.md), [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-022](TASK-022-backup-restore-and-log-operations.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-026](TASK-026-dashboard-aggregates-backend.md), [TASK-027](TASK-027-dashboard-home-frontend.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-033](../ARCHITECTURE.md#arch-033), [ARCH-042](../ARCHITECTURE.md#arch-042), [DB-011](../DATABASE.md#db-011), [DS-017](../design-system/README.md#ds-017), [DS-031](../design-system/README.md#ds-031), [DS-035](../design-system/README.md#ds-035), [DS-036](../design-system/README.md#ds-036), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039), [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md), TEST-CONDITIONS
- **Touches:** e2e, backend/test/performance, docs/testing/evidence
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
