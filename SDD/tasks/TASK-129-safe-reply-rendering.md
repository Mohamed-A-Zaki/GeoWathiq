# TASK-129: Render structured assistant replies safely during streaming and replay

- **Status:** Done
- **Date:** 2026-12-28
- **Feature:** [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md), [TDR-050](../tdrs/TDR-050-render-assistant-replies-with-react-markdown.md), [DS-067](../design-system/README.md#ds-067), [ARCH-089](../ARCHITECTURE.md#arch-089), [ARCH-090](../ARCHITECTURE.md#arch-090), [ARCH-091](../ARCHITECTURE.md#arch-091), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md)
- **Touches:** frontend/src/features/assistant/components/thread, frontend/package.json, frontend/yarn.lock, frontend/src/styles/theme.css, backend/src/modules/assistant/agent/assistant-agent.instructions.ts
- **Thread:** None
- **Issue:** [#243](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/243)

## What
Render structured assistant replies safely during streaming and replay.

**Out of scope:** changes outside this slice, including new permissions, persistence contracts or visual identity.

## Why
New MarkdownReply alone imports react-markdown and remark-gfm. See [PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md) and the placement rules in Sources.

## How
Use react-markdown with GFM and explicit elements. Restrict URLs and headings, isolate wide content and guide model formatting. See the [feature design](../engineering-plan/TECH-SPEC-FEAT-010.md) for the approved constraints.

## Acceptance criteria
- **Given** a structured reply, **When** streaming then reopening, **Then** lists, bold, tables and code render consistently with headings restricted to h3 through h6.
- **Given** wide tables or code, **When** reading on mobile, **Then** overflow scrolls locally and user messages stay plain text.
- **Given** raw HTML or unsafe links, **When** displaying, **Then** markup stays inert and only HTTP or HTTPS links open with _blank and noopener noreferrer nofollow.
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
2026-12-28 - Added react-markdown 10.1.0 and remark-gfm 4.0.1 for assistant bubbles, progressive rendering, restricted web links, inert HTML, local overflow and model formatting guidance. Both workspaces passed yarn build, yarn typecheck, yarn lint and Prettier --check. Manual verification deferred to the integrated review per [TQ-032](../open-questions/TQ-032-assistant-review.md).
