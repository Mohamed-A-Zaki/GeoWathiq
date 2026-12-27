# TASK-130: Copy a completed assistant reply from the keyboard

- **Status:** Blocked
- **Date:** 2026-12-27
- **Feature:** [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md)
- **Kind:** Build
- **Depends on:** [TASK-129](TASK-129-safe-reply-rendering.md)
- **Blocked by:** Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-129](TASK-129-safe-reply-rendering.md) and completion of [FEAT-005](../features/FEAT-005-ai-assistant.md) ([TASK-107](TASK-107-assistant-pending-action-card-current-state.md) remains open)
- **Sources:** [PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md), [DS-067](../design-system/README.md#ds-067), [TDR-050](../tdrs/TDR-050-render-assistant-replies-with-react-markdown.md), [ARCH-089](../ARCHITECTURE.md#arch-089), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/assistant/components/thread
- **Thread:** None

## What
Copy a completed assistant reply from the keyboard.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
New CopyReplyButton preserves the stored Markdown without surrounding interface text. See [PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md) and the placement rules in Sources.

## How
Blocked: to be planned once the blockers below clear. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-010.md) for the approved constraints.

## Acceptance criteria
- **Given** a completed reply, **When** activating localized Copy by keyboard, **Then** clipboard contains just stored Markdown and success is visible.
- **Given** a partial reply, **When** streaming, **Then** no completed-reply Copy action is offered.
- **Given** clipboard denied, **When** copying, **Then** failure appears without success.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
Written technical owner approval of the [engineering package](../engineering-plan/EPIC-002.md) and completion of [TASK-129](TASK-129-safe-reply-rendering.md) and completion of [FEAT-005](../features/FEAT-005-ai-assistant.md) ([TASK-107](TASK-107-assistant-pending-action-card-current-state.md) remains open).

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The proposed execution sequence awaits package approval.

## Spec changes
None.
