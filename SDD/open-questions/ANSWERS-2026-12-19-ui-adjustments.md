# Owner answer - UI adjustments (date picker, blocked-delete dialog, row-action tooltips, account status confirmation) - 2026-12-19

- **Status:** Recorded
- **Date:** 2026-12-19
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written choice answers in the OpenCode session (structured choice prompts) and written plan confirmation
- **Related:** [Tasks](../tasks/README.md), [Design system](../design-system/README.md), [components.md](../design-system/components.md), [PRD-003](../prds/PRD-003-account-management.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [DS-041](../design-system/README.md#ds-041), [DS-042](../design-system/README.md#ds-042), [TASK-046](../tasks/TASK-046-custom-date-picker.md), [TASK-047](../tasks/TASK-047-fix-dialog-footer-clipping.md), [TASK-048](../tasks/TASK-048-table-action-tooltips.md), [TASK-049](../tasks/TASK-049-account-status-confirm-dialog.md)
- **Baseline:** v2

> A recommendation is not a decision. The answers below are the owner's written choices for the four requested UI adjustments; the recorded plan confirmation covers writing the Design System decisions, the answer record, and the four task files only. Application code changes happen task by task after each task is `Ready` and claimed.

## Questions

1. **Date-picker style (registration-date From/To fields in the shared asset filter bar of the Asset registry and the Map):** The two fields currently use the browser's native `<input type="date">`, whose popup is English/LTR and formats as `mm/dd/yyyy` on some machines (for example the Map screenshot). What style is required?
2. **Modal design problem:** Which modal has the design problem to fix?
3. **Account enable/disable confirmation modal:** In the Accounts page, what confirm-button styling is required for the account activate/deactivate confirmation dialog?

## Options offered and your choice

### Q1 - Date picker

| # | Option | Your choice |
|---|---|---|
| A | Custom designed picker: build a calendar popover using the design tokens, Arabic/English and RTL, displaying `DD/MM/YYYY` per [PRD-042](../prds/PRD-042-date-display-and-timezone.md) and [DS-020](../design-system/README.md#ds-020), shared by the Asset registry list and the Map filters (Recommended) | x |
| B | Style the field only: improve the input icon/placeholder but keep the browser popup (English and device format) | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-19. Recorded as [DS-041](../design-system/README.md#ds-041) and planned as [TASK-046](../tasks/TASK-046-custom-date-picker.md).

### Q2 - Modal with the design problem

| # | Option | Your choice |
|---|---|---|
| A | Blocked category delete dialog (screenshot 1: the lone "Cancel" button sits far at the footer edge and the alert layout looks unbalanced in RTL); fix the dialog layout, footer, and alert per the design system (Recommended) | x |
| B | The native date-picker popup covering the Map (screenshot 2), solved by the custom date picker | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-19. The same footer clipping defect exists in the shared `AlertDialogFooter` when a dialog uses `p-0` on its content; planned as [TASK-047](../tasks/TASK-047-fix-dialog-footer-clipping.md) covering the blocked category delete dialog and the asset delete dialog that shares the defect.

### Q3 - Account enable/disable confirmation confirm-button style

| # | Option | Your choice |
|---|---|---|
| A | Confirmation dialog in the style of the other dialogs: shows the account name and consequence (disable: blocks sign-in immediately and revokes current sessions; enable: allows sign-in again), red destructive confirm button for disable and primary confirm button for enable, plus cancel (Recommended) | x |
| B | Same dialog but a primary (non-destructive) confirm button for both enable and disable | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-19. Recorded as [DS-042](../design-system/README.md#ds-042) and planned as [TASK-049](../tasks/TASK-049-account-status-confirm-dialog.md).

## Additional owner request recorded in the same batch

- **Row-action tooltips:** every action in every table (Assets, Accounts, Categories) must show a styled, localized tooltip on hover/focus; the status confirmation in Q3 also applies before toggling status. [iconography.md](../design-system/iconography.md) and [components.md](../design-system/components.md) already require a tooltip on icon-only buttons, so this is a spec-alignment Fix with no new decision; planned as [TASK-048](../tasks/TASK-048-table-action-tooltips.md).

## Plan confirmation

On 2026-12-19 the technical owner confirmed in writing the proposed plan: record this answer file, add [DS-041](../design-system/README.md#ds-041) and [DS-042](../design-system/README.md#ds-042), update [components.md](../design-system/components.md) and [tasks/README.md](../tasks/README.md), create [TASK-046](../tasks/TASK-046-custom-date-picker.md) to [TASK-049](../tasks/TASK-049-account-status-confirm-dialog.md), then implement one task at a time starting with [TASK-046](../tasks/TASK-046-custom-date-picker.md). No PRD, TDR, or database change is part of this batch; product behavior, permissions, endpoints, and API contracts are unchanged.
