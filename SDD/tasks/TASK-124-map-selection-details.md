# TASK-124: Present selected map assets in responsive overlays

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-008](../features/FEAT-008-content-first-list-and-map-layouts.md)
- **Kind:** Build
- **Depends on:** [TASK-123](TASK-123-map-filter-overlay.md)
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-123](TASK-123-map-filter-overlay.md)
- **Sources:** [PRD-065](../prds/PRD-065-full-area-map-with-filter-panel-and-detail-drawers.md), [DS-061](../design-system/README.md#ds-061), [ARCH-086](../ARCHITECTURE.md#arch-086), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/map/components, frontend/src/features/map/pages, frontend/src/styles/theme.css
- **Thread:** None

## What
Present selected map assets in responsive overlays.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Reuse read-only details in MapDetailsDrawer and MapDetailsSheet. See [PRD-065](../prds/PRD-065-full-area-map-with-filter-panel-and-detail-drawers.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-008.md) for the approved constraints.

## Acceptance criteria
- **Given** a desktop marker, **When** selecting, **Then** a 360px inline-end drawer leaves the map visible.
- **Given** 980px width, **When** opening a valid ?asset=<id> link, **Then** the sheet shows that asset.
- **Given** active filters, **When** closing details, **Then** only asset selection clears and focus returns to the marker or control.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-123](TASK-123-map-filter-overlay.md).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
