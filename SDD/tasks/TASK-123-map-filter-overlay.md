# TASK-123: Give the map the full content area with temporary filters

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md)
- **Sources:** [PRD-065](../prds/PRD-065-full-area-map-with-filter-panel-and-detail-drawers.md), [TDR-046](../tdrs/TDR-046-reuse-existing-list-query-contracts-for-compact-filter-panels.md), [DS-060](../design-system/README.md#ds-060), [ARCH-086](../ARCHITECTURE.md#arch-086), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/map, frontend/src/styles/theme.css
- **Thread:** None

## What
Give the map the full content area with temporary filters.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust MapFilterPanel to preserve map space and existing URL filters. See [PRD-065](../prds/PRD-065-full-area-map-with-filter-panel-and-detail-drawers.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-008.md) for the approved constraints.

## Acceptance criteria
- **Given** a desktop map, **When** opening filters, **Then** an inline-start overlay exposes search, category, status and dates without resizing the map.
- **Given** 980px width, **When** closing the filter sheet, **Then** active count and removable non-search chips remain and pan and zoom work.
- **Given** no matches, **When** applying, **Then** empty state replaces all markers without page scrolling.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
