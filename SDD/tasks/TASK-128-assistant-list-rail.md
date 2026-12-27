# TASK-128: Expand the assistant thread with a collapsible conversation list

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md)
- **Kind:** Build
- **Depends on:** [TASK-116](TASK-116-collapse-preferences.md)
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-116](TASK-116-collapse-preferences.md) and completion of [FEAT-005](../features/FEAT-005-ai-assistant.md) ([TASK-107](TASK-107-assistant-pending-action-card-current-state.md) remains open)
- **Sources:** [PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md), [TDR-049](../tdrs/TDR-049-store-collapse-preferences-in-browser-localstorage.md), [DS-055](../design-system/README.md#ds-055), [DS-065](../design-system/README.md#ds-065), [DS-066](../design-system/README.md#ds-066), [ARCH-083](../ARCHITECTURE.md#arch-083), [ARCH-084](../ARCHITECTURE.md#arch-084), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/assistant, frontend/src/styles/theme.css
- **Thread:** None

## What
Expand the assistant thread with a collapsible conversation list.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
Adjust the workspace using the independent assistant preference. See [PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-010.md) for the approved constraints.

## Acceptance criteria
- **Given** a desktop draft, **When** folding 280px to 44px, **Then** focus moves to reopen and thread fills freed width without losing history, dialogs or draft.
- **Given** 980px width, **When** opening chats, **Then** sheet starts closed irrespective of desktop state.
- **Given** 480px available height, **When** scrolling history, **Then** composer stays pinned and list scrolls separately.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-116](TASK-116-collapse-preferences.md) and completion of [FEAT-005](../features/FEAT-005-ai-assistant.md) ([TASK-107](TASK-107-assistant-pending-action-card-current-state.md) remains open).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
