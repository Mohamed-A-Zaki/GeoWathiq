# Owner answer - AI assistant chats page long-list scroll Fix - 2026-12-25

- **Status:** Recorded
- **Date:** 2026-12-25
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report that with more conversations the chats page shows a page scroll instead of a scroll inside the conversation list pane, followed by a written choice answer in a structured choice prompt in the OpenCode session after code inspection and a live layout measurement
- **Related:** [Tasks](../tasks/README.md), [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md), [TASK-085](../tasks/TASK-085-assistant-long-conversation-list-scroll-fix.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [DS-047](../design-system/README.md#ds-047), [DS-055](../design-system/README.md#ds-055)
- **Baseline:** v2

> A recommendation is not a decision. The answer below is the owner's written choice for routing the confirmed assistant chats page scroll defect. Option A on Q1 creates one Fix task, [TASK-085](../tasks/TASK-085-assistant-long-conversation-list-scroll-fix.md), owning the shell/assistant flex-height containment fix and its regression tests.

## Reported problem

On the running app, after the number of conversations grew, the AI assistant chats page developed a vertical page scroll on `<main>` instead of scrolling the conversation list pane internally.

## Confirmed cause

[TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md) changed the shell and assistant page to flex sizing but left the shell's inner content wrapper and the assistant page wrapper with default `min-height: auto`. A long conversation list's min-content height therefore grew the whole flex chain: at 1920x935 with 11 conversations, measured `<main>` `scrollHeight` 980 vs `clientHeight` 879, `.main-inner` and the assistant page both 920px tall, the workspace 848px tall, and the list scroll container 800px `scrollHeight` vs 800px `clientHeight` (no internal scroll). Adding `min-h-0` to both wrappers in the live page produced `<main>` 879 vs 879, workspace 747px, and list scroll container 800 vs 699 (internal scroll active). This is a code defect against [DS-047](../design-system/README.md#ds-047) and [DS-055](../design-system/README.md#ds-055), which require the conversation list and thread to scroll independently inside the workspace filling the remaining main height, with `<main>` scrolling only when less than the 480px minimum remains. [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md) verified only the empty chat list and a single short thread, so the long-list case was missed.

## Questions

1. **Routing:** how should the confirmed long-list scroll defect be handled?

## Options offered and your choice

### Q1 - Routing

| # | Option | Your choice |
|---|---|---|
| A | Create one Fix task ([TASK-085](../tasks/TASK-085-assistant-long-conversation-list-scroll-fix.md)) to restore internal conversation-list scrolling by constraining the flex-height chain and add regression coverage for a long list (Recommended) | x |
| B | Record the defect only without changing code now | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25 in a structured choice prompt in the OpenCode session. Recorded as [TASK-085](../tasks/TASK-085-assistant-long-conversation-list-scroll-fix.md) in [FEAT-005](../features/FEAT-005-ai-assistant.md).

## Triage

- The observed behavior is an implementation defect (Defect) against already-approved [DS-047](../design-system/README.md#ds-047) and [DS-055](../design-system/README.md#ds-055); no PRD, TDR, architecture, database, or design-system change is needed. The fix is routed as the Fix task [TASK-085](../tasks/TASK-085-assistant-long-conversation-list-scroll-fix.md).
