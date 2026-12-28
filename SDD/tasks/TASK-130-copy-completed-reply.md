# TASK-130: Copy a completed assistant reply from the keyboard

- **Status:** Done
- **Date:** 2026-12-28
- **Feature:** [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md)
- **Kind:** Build
- **Depends on:** [TASK-129](TASK-129-safe-reply-rendering.md)
- **Blocked by:** None
- **Sources:** [PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md), [DS-067](../design-system/README.md#ds-067), [TDR-050](../tdrs/TDR-050-render-assistant-replies-with-react-markdown.md), [ARCH-089](../ARCHITECTURE.md#arch-089), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/assistant/components/thread
- **Thread:** None
- **Issue:** [#244](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/244)

## What
Copy a completed assistant reply from the keyboard.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
New CopyReplyButton preserves the stored Markdown without surrounding interface text. See [PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md) and the placement rules in Sources.

## How
Expose a keyboard copy button on persisted assistant text. Announce localized success or failure. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-010.md) for the approved constraints.

## Acceptance criteria
- **Given** a completed reply, **When** activating localized Copy by keyboard, **Then** clipboard contains just stored Markdown and success is visible.
- **Given** a partial reply, **When** streaming, **Then** no completed-reply Copy action is offered.
- **Given** clipboard denied, **When** copying, **Then** failure appears without success.
- **Given** the affected production workspace, **When** verifying this change, **Then** yarn build, type checks, ESLint and configured Prettier pass. Record commands, results and manual observations in the Implementation record per [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and the [review checklist](../engineering-plan/EPIC-002.md).

## Blockers
None

## Open questions
None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. [TQ-032](../open-questions/TQ-032-assistant-review.md) releases dependent implementation after static checks.

## Spec changes
None.

## Implementation record
2026-12-28 - Added completed assistant reply copy, localized feedback and an explicit accessible name. Frontend yarn build, yarn typecheck, yarn lint and Prettier --check passed. T3 preview exposed named Copy buttons on two saved assistant replies. Manual verification deferred to the integrated review per [TQ-032](../open-questions/TQ-032-assistant-review.md).

2026-12-28 - In the saved demo chat the Arabic Copy control displayed and announced success on click and again on Enter after resetting. Clipboard contents were not inspected. Desktop list and language preferences restored.
