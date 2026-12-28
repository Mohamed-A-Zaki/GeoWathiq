# TASK-127: Apply one dashboard filter selection to every indicator

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md)
- **Kind:** Build
- **Depends on:** [TASK-125](TASK-125-filtered-summary.md), [TASK-126](TASK-126-dashboard-breakdowns.md)
- **Blocked by:** None
- **Sources:** [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md), [TDR-048](../tdrs/TDR-048-extend-dashboard-summary-for-filters.md), [DS-062](../design-system/README.md#ds-062), [DS-064](../design-system/README.md#ds-064), [ARCH-088](../ARCHITECTURE.md#arch-088), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/dashboard, frontend/src/styles/theme.css, frontend/src/shared/i18n/locales/ar/dashboard.json, frontend/src/shared/i18n/locales/en/dashboard.json
- **Thread:** None
- **Issue:** [#241](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/241)

## What
Apply one dashboard filter selection to every indicator.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust URL and query key together to prevent mixing filtered summaries. See [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md) and the placement rules in Sources.

## How
Keep draft fields separate from the applied URL. Pass validated parameters to both the summary key and API request; reset and validate before navigation. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-009.md) for the approved constraints.

## Acceptance criteria
- **Given** valid criteria below the welcome header, **When** applying, **Then** URL and query key reflect the same values and KPIs, charts and tables update together.
- **Given** a single date bound, **When** applying then resetting, **Then** results return to the unfiltered summary.
- **Given** from after to, **When** applying, **Then** inline error preserves prior valid results.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
None

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. Engineering package approved 2026-12-27.

## Spec changes
None.

## Implementation record
2026-12-27 - Dashboard URL parameters feed both the query key and request. Draft validation keeps prior results on invalid ranges. Localized filter controls, live totals and reset cover both languages. Frontend yarn build, yarn typecheck, yarn lint and yarn prettier --check src/features/dashboard plus both dashboard locale files passed. Lazy chart chunk 406.09 kB (116.55 kB gzip). Main bundle 1740.92 kB (525.53 kB gzip), large chunk warning.
Manual T3 preview on the local demo: Arabic administrator saw 10000 total and 6000/2500/1500 by status. Applying good updated the URL and yielded 6000/0/0 including the exact table and donut total. English shared URL from December 1 2026 yielded 4 with counts 2/1/1. Reset cleared the query and restored 10000. At 390px fields stacked with both buttons visible. Remaining review is tracked at feature level per [TQ-030](../open-questions/TQ-030-dashboard-review.md).
