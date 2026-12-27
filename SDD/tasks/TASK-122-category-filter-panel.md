# TASK-122: Use compact filters on the category list

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md)
- **Kind:** Build
- **Depends on:** [TASK-120](TASK-120-asset-filter-panel.md)
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-120](TASK-120-asset-filter-panel.md)
- **Sources:** [PRD-066](../prds/PRD-066-compact-list-filter-access.md), [TDR-046](../tdrs/TDR-046-reuse-existing-list-query-contracts-for-compact-filter-panels.md), [DS-058](../design-system/README.md#ds-058), [DS-059](../design-system/README.md#ds-059), [ARCH-085](../ARCHITECTURE.md#arch-085), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/categories
- **Thread:** None

## What
Use compact filters on the category list.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Reuse the shared controls while keeping management search in page memory. See [PRD-066](../prds/PRD-066-compact-list-filter-access.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-008.md) for the approved constraints.

## Acceptance criteria
- **Given** search and a non-text criterion, **When** applying, **Then** both count but only the non-text criterion enters the URL.
- **Given** a reload, **When** restoring criteria, **Then** text is absent and the URL filter remains.
- **Given** unapplied edits, **When** pressing Escape, **Then** applied values survive and focus returns to Filters.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-120](TASK-120-asset-filter-panel.md).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
