# TASK-125: Filter dashboard aggregates within one consistent snapshot

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md), [TDR-048](../tdrs/TDR-048-extend-dashboard-summary-for-filters.md), [ARCH-088](../ARCHITECTURE.md#arch-088), [DB-008](../DATABASE.md#db-008), [DB-011](../DATABASE.md#db-011), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** backend/src/modules/dashboard, backend/src/modules/assets
- **Thread:** None
- **Issue:** [#239](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/239)

## What
Filter dashboard aggregates within one consistent snapshot.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust GET /api/v1/dashboard/summary without changing the response shape. See [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md) and the placement rules in Sources.

## How
Validate the four query fields and share one parameterized predicate across all read-only snapshot queries. Preserve the complete category and status domains. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-009.md) for the approved constraints.

## Acceptance criteria
- **Given** categoryId, status, from and to, **When** combining, **Then** total, byCategory and byStatus count only matching non-deleted assets.
- **Given** one inclusive Riyadh bound, **When** filtering created_at, **Then** the boundary day counts and empty groups retain zeros.
- **Given** a reversed range or malformed value, **When** submitting, **Then** validation returns 400.
- **Given** an unknown valid category UUID, **When** querying, **Then** counts are zero.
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
2026-12-27 - Reused asset DTO validation and parameterized search predicates for all three snapshot reads. Preserved unfiltered assistant calls. Corrected the initial DTO boundary violation and missing default argument. Backend yarn typecheck, yarn lint, yarn format:check and yarn build passed. Restarted the stale development watcher and verified port 3000.
Manual demo observations: OpenAPI listed all four query fields. Admin and viewer saw 10000 overall, 6000 good, 1000 good light poles within 2020-01-01 through 2026-12-27, all 11 category rows and zero other statuses, and 0 for an unknown valid category. Malformed UUID/status/date returned 400, reversed range returned DATE_RANGE_INVALID, anonymous access returned 401. The latest registration at 23:41 UTC November 30 was in the December 1 Riyadh day. From December 1 and December 1 alone each yielded 4, through November 30 yielded 9996. Shared deleted_at predicate reviewed in all queries.
