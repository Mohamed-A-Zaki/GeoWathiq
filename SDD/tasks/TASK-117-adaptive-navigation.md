# TASK-117: Make shell navigation collapsible and keyboard accessible

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Kind:** Build
- **Depends on:** [TASK-116](TASK-116-collapse-preferences.md)
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-116](TASK-116-collapse-preferences.md)
- **Sources:** [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md), [DS-056](../design-system/README.md#ds-056), [ARCH-084](../ARCHITECTURE.md#arch-084), [TDR-049](../tdrs/TDR-049-store-collapse-preferences-in-browser-localstorage.md), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/app/layouts, frontend/src/styles/theme.css, frontend/src/shared
- **Thread:** None

## What
Make shell navigation collapsible and keyboard accessible.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust AppShellNavigation so a narrow viewport keeps the full content area. See [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-007.md) for the approved constraints.

## Acceptance criteria
- **Given** a 981px viewport, **When** collapsing, **Then** the 228px sidebar becomes a 64px rail with localized labels, tooltips and active cues.
- **Given** 980px width, **When** opening navigation, **Then** a temporary drawer replaces the rail.
- **Given** a saved desktop choice, **When** dismissing with Escape, **Then** focus returns to the opener and desktop state survives.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-116](TASK-116-collapse-preferences.md).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
