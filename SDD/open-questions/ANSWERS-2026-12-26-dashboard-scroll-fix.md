# Owner answer - Dashboard page scroll and bottom padding Fix - 2026-12-26

- **Status:** Recorded
- **Date:** 2026-12-26
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report with a dashboard screenshot showing no visible page scrollbar and cut-off content, followed by a written choice answer in a structured choice prompt in the OpenCode session after code inspection and live layout measurements
- **Related:** [Tasks](../tasks/README.md), [TASK-027](../tasks/TASK-027-dashboard-home-frontend.md), [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md), [TASK-085](../tasks/TASK-085-assistant-long-conversation-list-scroll-fix.md), [TASK-097](../tasks/TASK-097-shell-main-scroll-range-fix.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), [DS-040](../design-system/README.md#ds-040), [spacing-and-layout.md](../design-system/spacing-and-layout.md)
- **Baseline:** v2

> A recommendation is not a decision. The answer below is the owner's written choice for routing the confirmed shell/dashboard scroll defect. Option A on Q1 creates one Fix task, [TASK-097](../tasks/TASK-097-shell-main-scroll-range-fix.md), owning the shell main scroll-range fix and its regression coverage. The task is numbered [TASK-097](../tasks/TASK-097-shell-main-scroll-range-fix.md) because [TASK-096](../tasks/TASK-096-assistant-duplicate-turn-and-loading-flicker.md) was assigned to the separate assistant duplicate-turn and loading-flicker Fix task on 2026-12-26.

## Reported problem

The owner reported on 2026-12-26, with a screenshot of the dashboard home in the running app (Arabic original): "في مشكلة دلوقتي في الديزاين محتاجين نصلحها، مفيش سكرول ظاهر في الصفحة، في جزء من الصفحة مش موجود، يعني مختفي بسبب إن مفيش سكرول". The screenshot showed no visible page scrollbar and bottom dashboard content cut off at the viewport/taskbar edge.

## Confirmed cause

The reported viewport maps to about 1536x696 CSS pixels (1920x1080 at 125% Windows display scaling), where the dashboard content is slightly taller than `<main>`'s client height. [DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), and the shell layout table in [spacing-and-layout.md](../design-system/spacing-and-layout.md) require `<main>` to be the only scroll container with `20px 24px 40px` padding desktop and `14px 12px 32px` mobile, its thin neutral scrollbar, and its content inside the 1240px inner wrapper.

[TASK-085](../tasks/TASK-085-assistant-long-conversation-list-scroll-fix.md) added `min-h-0` to the shell's `.main-inner` wrapper (`flex-1` with flex basis `0%`) so long assistant conversation lists would not grow the flex chain. On every non-assistant page that caps the inner wrapper to `<main>`'s content-box height while its children overflow the wrapper. In the running app at 1536x696, `<main>` had `clientHeight` 640 and `scrollHeight` 641 (1px scroll range) while the bottom card reached 696.7px against `<main>`'s bottom at 696px; the main bottom padding was excluded from the scrollable overflow. At 1536x680 the scroll range was 17px, and at 1536x600 it was 97px, but scrolling to the maximum left the bottom card flush against `<main>`'s bottom (0.3px gap instead of the 40px bottom padding), so the bottom padding and a visible scrollbar thumb were effectively lost. This is an implementation defect against approved [DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), and [DS-040](../design-system/README.md#ds-040).

A live CSS experiment showed that making `.main-inner` content-sized (`min-height: fit-content`) includes the content height and bottom padding in `<main>`'s scroll range: at 1536x696 `scrollHeight` 681 vs `clientHeight` 640 (41px range), and at maximum scroll the bottom card leaves a 40.3px gap above `<main>`'s bottom; at 1536x680 range 57px and at 1536x600 range 137px, each leaving the 40.3px gap. The same adjustment fixed a long `/assets` page at 1366x640. Applying content sizing globally broke [TASK-085](../tasks/TASK-085-assistant-long-conversation-list-scroll-fix.md)'s assistant containment (with a long injected conversation list, the inner wrapper and assistant page grew to 10216px and `<main>` gained a 9397px scroll range), while scoping the original `min-h-0` behavior to the assistant page via `:has([data-slot="assistant-page"])` restored the assistant baseline (1920x935: inner 819px, workspace 747px, list scroller 699px client height with 10096px scroll height, `<main>` 879 = 879; 1920x600: workspace 480px, `<main>` 28px scroll range; no horizontal overflow).

## Questions

1. **Routing:** how should the confirmed dashboard/shell scroll defect be handled?

## Options offered and your choice

### Q1 - Routing

**Question (Arabic original):** في مشكلة في الديزاين في الداشبورد (مفيش سكرول ظاهر وجزء من الصفحة مخفي). نعمل إيه؟

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create a new Fix task to restore the shell main scroll range and bottom padding for non-assistant pages while preserving assistant containment, with regression tests and viewport checks (أيوة، Fix task جديدة) | ✅ | ✅ |
| B | Record the defect only without changing code now | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-26 in a structured choice prompt in the OpenCode session ("أيوة، Fix task جديدة (Recommended)"). Recorded as [TASK-097](../tasks/TASK-097-shell-main-scroll-range-fix.md).

## Triage

- The observed behavior is an implementation defect (Defect) against already-approved [DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), and [DS-040](../design-system/README.md#ds-040); no PRD, TDR, architecture, database, or design-system change is needed.
- Route: Fix task [TASK-097](../tasks/TASK-097-shell-main-scroll-range-fix.md), project-wide because the shared shell wrapper affects all non-assistant pages; it keeps [TASK-085](../tasks/TASK-085-assistant-long-conversation-list-scroll-fix.md)'s assistant containment exception intact.
