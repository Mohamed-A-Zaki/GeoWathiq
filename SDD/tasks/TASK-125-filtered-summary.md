# TASK-125: Filter dashboard aggregates within one consistent snapshot

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md)
- **Sources:** [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md), [TDR-048](../tdrs/TDR-048-extend-dashboard-summary-for-filters.md), [ARCH-088](../ARCHITECTURE.md#arch-088), [DB-008](../DATABASE.md#db-008), [DB-011](../DATABASE.md#db-011), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** backend/src/modules/dashboard, backend/src/modules/assets
- **Thread:** None

## What
Filter dashboard aggregates within one consistent snapshot.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust GET /api/v1/dashboard/summary without changing the response shape. See [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-009.md) for the approved constraints.

## Acceptance criteria
- **Given** categoryId, status, from and to, **When** combining, **Then** total, byCategory and byStatus count only matching non-deleted assets.
- **Given** one inclusive Riyadh bound, **When** filtering created_at, **Then** the boundary day counts and empty groups retain zeros.
- **Given** a reversed range or malformed value, **When** submitting, **Then** validation returns 400.
- **Given** an unknown valid category UUID, **When** querying, **Then** counts are zero.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
