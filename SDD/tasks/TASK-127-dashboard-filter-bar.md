# TASK-127: Apply one dashboard filter selection to every indicator

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md)
- **Kind:** Build
- **Depends on:** [TASK-125](TASK-125-filtered-summary.md), [TASK-126](TASK-126-dashboard-breakdowns.md)
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-125](TASK-125-filtered-summary.md), [TASK-126](TASK-126-dashboard-breakdowns.md)
- **Sources:** [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md), [TDR-048](../tdrs/TDR-048-extend-dashboard-summary-for-filters.md), [DS-062](../design-system/README.md#ds-062), [DS-064](../design-system/README.md#ds-064), [ARCH-088](../ARCHITECTURE.md#arch-088), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/dashboard, frontend/src/styles/theme.css
- **Thread:** None

## What
Apply one dashboard filter selection to every indicator.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust URL and query key together to prevent mixing filtered summaries. See [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-009.md) for the approved constraints.

## Acceptance criteria
- **Given** valid criteria below the welcome header, **When** applying, **Then** URL and query key reflect the same values and KPIs, charts and tables update together.
- **Given** a single date bound, **When** applying then resetting, **Then** results return to the unfiltered summary.
- **Given** from after to, **When** applying, **Then** inline error preserves prior valid results.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-125](TASK-125-filtered-summary.md), [TASK-126](TASK-126-dashboard-breakdowns.md).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
