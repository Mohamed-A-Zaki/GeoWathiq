# TASK-121: Use compact filters on the account list

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md)
- **Kind:** Build
- **Depends on:** [TASK-120](TASK-120-asset-filter-panel.md)
- **Blocked by:** None
- **Sources:** [PRD-066](../prds/PRD-066-compact-list-filter-access.md), [TDR-046](../tdrs/TDR-046-reuse-existing-list-query-contracts-for-compact-filter-panels.md), [DS-058](../design-system/README.md#ds-058), [DS-059](../design-system/README.md#ds-059), [ARCH-085](../ARCHITECTURE.md#arch-085), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/shared/components/filters, frontend/src/features/users
- **Thread:** None
- **Issue:** [#236](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/236)

## What
Use compact filters on the account list.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Reuse the shared controls while keeping management search in page memory. See [PRD-066](../prds/PRD-066-compact-list-filter-access.md) and the placement rules in Sources.

## How
Adapt the shared management controls to ListToolbar with local draft validation, individual chip removal and a single non-text URL update on Apply. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-008.md) for the approved constraints.

## Acceptance criteria
- **Given** search and a non-text criterion, **When** applying, **Then** both count but only the non-text criterion enters the URL.
- **Given** a reload, **When** restoring criteria, **Then** text is absent and the URL filter remains.
- **Given** unapplied edits, **When** pressing Escape, **Then** applied values survive and focus returns to Filters.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
None.

## Open questions
None.

## Planning decisions
[TQ-028](../open-questions/TQ-028-feature-008-verification.md) defers manual verification to integrated feature review.
Fully determined by the Approved specs listed in Sources; no options were offered. The engineering package was approved on 2026-12-27.

## Spec changes
None.

## Implementation record
2026-12-27 - Account role, status and date drafts use the compact toolbar. Search remains in page memory. Removed stray JSX whitespace after the initial type check.

Frontend yarn prettier --check on changed files, yarn typecheck, yarn lint and yarn build passed. Vite warned about bundle size. All manual acceptance criteria, including browser coverage and performance, remain pending in the integrated [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md) review under [TQ-028](../open-questions/TQ-028-feature-008-verification.md).
