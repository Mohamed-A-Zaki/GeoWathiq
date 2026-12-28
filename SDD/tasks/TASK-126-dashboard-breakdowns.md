# TASK-126: Show accessible dashboard breakdowns with exact counts

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-067](../prds/PRD-067-dashboard-charts-and-exact-tables.md), [DS-062](../design-system/README.md#ds-062), [DS-063](../design-system/README.md#ds-063), [TDR-047](../tdrs/TDR-047-render-dashboard-charts-with-existing-recharts.md), [ARCH-087](../ARCHITECTURE.md#arch-087), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/dashboard, frontend/src/styles/theme.css, frontend/package.json, frontend/yarn.lock
- **Thread:** None
- **Issue:** [#240](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/240)

## What
Show accessible dashboard breakdowns with exact counts.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
New StatusDonutChart and CategoryBarChart expose proportions while tables preserve exact values. See [PRD-067](../prds/PRD-067-dashboard-charts-and-exact-tables.md) and the placement rules in Sources.

## How
Render Recharts inside isolated chart components, retain zero-inclusive exact tables, move quick access below both breakdowns. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-009.md) for the approved constraints.

## Acceptance criteria
- **Given** either role, **When** loading home, **Then** four KPIs precede the donut and horizontal bars with quick access last.
- **Given** zero groups, **When** reading tables, **Then** all categories and three ordered statuses remain without zero arcs or bar fills.
- **Given** no hover or color cues, **When** comparing, **Then** visible counts match the summary and donut center total.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
None

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. Engineering package approved 2026-12-27.

Recharts requires its React-compatible react-is peer at runtime. Include the frontend manifest and lockfile for this missing peer only.

## Spec changes
None.

## Implementation record
2026-12-27 - Added lazy Recharts donut and category bars with visible exact tables, moved quick access below the indicators and added the missing react-is peer matching React 19.3.1. Frontend yarn build, yarn typecheck, yarn lint and yarn prettier --check src/features/dashboard passed. Charts chunk 406.09 kB (116.56 kB gzip). Main chunk 1735.89 kB (523.69 kB gzip), large chunk warning. Integrated manual review per [TQ-030](../open-questions/TQ-030-dashboard-review.md).
