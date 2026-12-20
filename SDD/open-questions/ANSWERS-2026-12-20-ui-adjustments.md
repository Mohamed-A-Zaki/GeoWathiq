# Owner answer - UI fixes (table alignment, toast close button, role badges) - 2026-12-20

- **Status:** Recorded
- **Date:** 2026-12-20
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report with `/accounts` and `/categories` screenshots in English, followed by written choice answers in structured choice prompts in the OpenCode session
- **Related:** [Tasks](../tasks/README.md), [Design system](../design-system/README.md), [components.md](../design-system/components.md), [tokens.md](../design-system/tokens.md), [DS-043](../design-system/README.md#ds-043), [DS-044](../design-system/README.md#ds-044), [TASK-051](../tasks/TASK-051-table-cell-alignment.md), [TASK-052](../tasks/TASK-052-toast-close-button.md), [TASK-053](../tasks/TASK-053-account-role-badge-styles.md)
- **Baseline:** v2

> A recommendation is not a decision. The answers below are the owner's written choices for the three reported UI problems; the routing answer covers planning the three Fix tasks, and the design answers are recorded as [DS-043](../design-system/README.md#ds-043) and [DS-044](../design-system/README.md#ds-044). Application code changes happen one task at a time after each task is `Ready` and claimed.

## Reported problems

1. **Table text alignment:** in English (LTR) table text and headers must align left; in Arabic (RTL) they must align right. The `/accounts` screenshot showed the Username column right-aligned under a left-aligned header, and the `/categories` screenshot showed the Arabic-name and English-name columns mixing alignments (Arabic names right-aligned and English names right-aligned under left-aligned headers).
2. **Toast close button:** the toast close `X` button rendered as a grey circle overlapping the toast's top corner, and its hover state looked detached from the green toast.
3. **Role badges in the Accounts table:** System Admin and Viewer currently render the same light badge; the owner asked for System Admin to have a distinct style.

## Questions

1. **Accounts table role badge style:** how should the role badge style distinguish System Admin from Viewer?
2. **Toast close button:** how should the toast close (`X`) control appear and behave?
3. **Routing:** how should the three reported problems be split into tasks?

## Options offered and your choice

### Q1 - Accounts table role badge style

| # | Option | Your choice |
|---|---|---|
| A | System Admin uses a dark solid badge (`secondary-700` background, white text) and Viewer keeps the light badge (`secondary-50` background, `secondary-700` text), so the two roles are clearly distinct without clashing with the green status badges (Recommended) | x |
| B | System Admin uses a green badge and Viewer stays neutral grey, close to the green Active status badge in the same table | |
| C | System Admin uses an amber badge and Viewer stays neutral grey | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20. Recorded in [DS-043](../design-system/README.md#ds-043) and planned as [TASK-053](../tasks/TASK-053-account-role-badge-styles.md). The existing light `role` style stays for Viewer and the self ("You") badge.

### Q2 - Toast close button

| # | Option | Your choice |
|---|---|---|
| A | Always visible and fitted inside the toast bounds as a small transparent circle with a white translucent icon, becoming a stronger white icon on a translucent white background on hover/focus, with no grey circle outside the toast edge (Recommended) | x |
| B | Visible only while hovering or focusing the toast, using the same new style | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20. Recorded in [DS-044](../design-system/README.md#ds-044) and planned as [TASK-052](../tasks/TASK-052-toast-close-button.md).

### Q3 - Routing the three reports

| # | Option | Your choice |
|---|---|---|
| A | Three sequential Fix tasks in one round: [TASK-051](../tasks/TASK-051-table-cell-alignment.md) table alignment, [TASK-052](../tasks/TASK-052-toast-close-button.md) toast close button, [TASK-053](../tasks/TASK-053-account-role-badge-styles.md) role badges, each implemented and verified before the next, with the review at the end of the round (Recommended) | x |
| B | The same three tasks but stop for owner review after each task | |
| C | One combined Fix task covering all three problems | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20.

## Triage of the three reports

- **Table text alignment** is a spec-alignment defect: [components.md](../design-system/components.md) Table already requires start alignment and "no cell forces direction", while the Accounts Username and Categories name cells force `text-end` or align `dir="auto"` `<bdi>` blocks by content direction. No new design-system decision is needed; planned as the Fix task [TASK-051](../tasks/TASK-051-table-cell-alignment.md).
- **Toast close button** needs a component-style decision; recorded as [DS-044](../design-system/README.md#ds-044) and planned as the Fix task [TASK-052](../tasks/TASK-052-toast-close-button.md).
- **Accounts role badges** need a component-style decision; recorded as [DS-043](../design-system/README.md#ds-043) and planned as the Fix task [TASK-053](../tasks/TASK-053-account-role-badge-styles.md).
