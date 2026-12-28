# TASK-123: Give the map the full content area with temporary filters

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-065](../prds/PRD-065-full-area-map-with-filter-panel-and-detail-drawers.md), [TDR-046](../tdrs/TDR-046-reuse-existing-list-query-contracts-for-compact-filter-panels.md), [DS-060](../design-system/README.md#ds-060), [ARCH-086](../ARCHITECTURE.md#arch-086), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/map, frontend/src/styles/theme.css
- **Thread:** None
- **Issue:** [#235](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/235)

## What
Give the map the full content area with temporary filters.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust MapFilterPanel to preserve map space and existing URL filters. See [PRD-065](../prds/PRD-065-full-area-map-with-filter-panel-and-detail-drawers.md) and the placement rules in Sources.

## How
Use a full-area map and temporary inline-start panel or modal sheet at 980px. Stage search and filter values locally, commit via URL handlers, and retain removable criteria over the canvas. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-008.md) for the approved constraints.

## Acceptance criteria
- **Given** a desktop map, **When** opening filters, **Then** an inline-start overlay exposes search, category, status and dates without resizing the map.
- **Given** 980px width, **When** closing the filter sheet, **Then** active count and removable non-search chips remain and pan and zoom work.
- **Given** no matches, **When** applying, **Then** empty state replaces all markers without page scrolling.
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
2026-12-27
Replaced the persistent map header and filter row with an isolated full-area canvas, temporary desktop filter panel and modal sheet through 980px. Draft edits apply via URL handlers. Active chips clear individual criteria. Existing details remain conditional pending the separate selection task.

Frontend yarn typecheck, yarn lint and yarn build passed. Vite reported a large chunk warning. Prettier formatted the three map files. Manual review remains pending for RTL/LTR, both roles, empty results, responsive layout, keyboard focus, pan/zoom, timings and supported browsers. See [TQ-028](../open-questions/TQ-028-feature-008-verification.md).
