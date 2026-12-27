# Owner answer - AI assistant chats page layout (header actions gap, page spacing, workspace height) - 2026-12-25

- **Status:** Recorded
- **Date:** 2026-12-25
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report from a live playback review of `/assistant`, followed by written choice answers in structured choice prompts in the OpenCode session
- **Related:** [Tasks](../tasks/README.md), [Design system](../design-system/README.md), [components.md](../design-system/components.md), [tokens.md](../design-system/tokens.md), [spacing-and-layout.md](../design-system/spacing-and-layout.md), [DS-047](../design-system/README.md#ds-047), [DS-055](../design-system/README.md#ds-055), [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md)
- **Baseline:** v2

> A recommendation is not a decision. The answers below are the owner's written choices for the reported layout problems: option A on Q1 routes a new design-system decision [DS-055](../design-system/README.md#ds-055) and one Fix task [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md), and option A on Q2 chooses the flex-fill workspace height. The other two problems are code defects against existing tokens.

## Reported problems

1. **Header actions touching:** the "New chat" and "Memory" page-header buttons have no gap (measured 0px instead of the `page-actions-gap` 8px token).
2. **Double spacing below the page header:** the gap from the header to the workspace is 42px instead of the 18px `page-head-margin-bottom` used by other pages, because the assistant page returns a fragment whose header and workspace become siblings in the shell's `gap-6` column.
3. **Workspace taller than the viewport:** the composer and hint are clipped below the fold and require page scrolling at common desktop heights. The fixed height `calc(100dvh - 116px)` (`--assistant-workspace-height`) does not account for the shell topbar, main padding, page header, and header margin (about 188px in total), so the workspace bottom extends past the viewport.
4. **Secondary observation:** on mobile (375×667) the composer autofocus scrolls `<main>` so the page header is initially hidden.

## Questions

1. **Routing:** how should the three reported problems (spacing and workspace height) be handled?
2. **Workspace height:** if the height is fixed, which approach should be used?

## Options offered and your choice

### Q1 - Routing

| # | Option | Your choice |
|---|---|---|
| A | Record a new design decision ([DS-055](../design-system/README.md#ds-055)) defining how the workspace gets its height, then one Fix task covering the action gap, the double spacing, and the workspace height, followed by implementation and verification (Recommended) | x |
| B | Plan a Fix task for the action gap and double spacing only, leaving the workspace height and composer scrolling unchanged | |
| C | Keep the review report only; do not create tasks or change code | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25. Recorded as [DS-055](../design-system/README.md#ds-055) and planned as [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md).

### Q2 - Workspace height approach

| # | Option | Your choice |
|---|---|---|
| A | Fill the remaining available height automatically (flex): the workspace grows to fill the space left in `<main>` below the page header with a 480px minimum height; the composer stays pinned and visible without page scrolling when the available height is at least 480px, and the page scrolls when it is shorter (Recommended) | x |
| B | Adjust the fixed `calc(100dvh - Npx)` constants to match the measured shell and header overhead | |
| C | Do not change the workspace height; fix only the spacing | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25. Recorded as [DS-055](../design-system/README.md#ds-055) and planned as [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md).

## Triage of the reported problems

- **Header actions gap** is a code defect against the existing `page-actions-gap` token (8px): the `PageHeader` action slot class is built as a template literal with `gap-[var(--page-actions-gap)]` adjacent to `${`, so Tailwind does not emit the utility. No spec change; fixed in [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md).
- **Double spacing below the page header** is a code defect against the existing page pattern (single 18px `page-head-margin-bottom`): the assistant page returns a fragment so the shell's `gap-6` adds another 24px. No spec change; fixed in [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md).
- **Workspace height** is a spec/token defect: the fixed `calc(100dvh - 116px)` / `calc(100dvh - 102px)` height tokens contradict the [DS-047](../design-system/README.md#ds-047) bounded workspace with pinned composer. Recorded as [DS-055](../design-system/README.md#ds-055) (flex fill with min-height 480px); [DS-047](../design-system/README.md#ds-047) stays Approved and [DS-055](../design-system/README.md#ds-055) revises only the workspace height sizing.

## Addendum - TASK-083 acceptance criterion 3 measurement deviation (2026-12-25)

During implementation and live verification of [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md), the criterion 3 text was found to list `1366×640` among the viewports where at least 480px remains below the page header, but the running app measures about 452px remaining at that size (below the 480px minimum in [DS-055](../design-system/README.md#ds-055)). The implemented behavior follows [DS-055](../design-system/README.md#ds-055): the workspace stays at its 480px minimum, `<main>` scrolls 28px in the new-chat state (37px in a conversation thread), and the composer, textarea, send button, and hint remain fully visible in the viewport.

**Q3:** How should this arithmetic mismatch between criterion 3 and [DS-055](../design-system/README.md#ds-055) be recorded?

| # | Option | Your choice |
|---|---|---|
| A | Keep [DS-055](../design-system/README.md#ds-055) as written (480px minimum, `<main>` scrolls slightly at `1366×640`) and record the deviation and corrected criterion wording in the [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md) Implementation record without rewriting the original acceptance-criteria text (Recommended) | x |
| B | Lower `--assistant-workspace-min-height` so `1366×640` fits without main scrolling (would require a new design-system decision revising [DS-055](../design-system/README.md#ds-055)) | |
| C | Leave [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md) unclosed until `1366×640` is resolved with the product owner | |

**Outcome:** Option A chosen in writing by the technical owner on 2026-12-25 in a structured choice prompt in the OpenCode session. Corrected criterion 3 wording recorded in the [TASK-083](../tasks/TASK-083-assistant-layout-spacing-and-workspace-fit.md) Implementation record: the viewports where at least 480px remains and no page scrolling is needed are 1920×935, 1920×1080, and 900×700; `1366×640` has about 452px remaining, so the workspace holds its 480px minimum and `<main>` scrolls vertically about 28px in the new-chat state while the composer and hint stay fully visible.
