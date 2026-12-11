# TASK-043: The language dropdown focus ring renders fully instead of as a clipped border

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-009](TASK-009-shadcn-primitives-and-status-badge.md)
- **Blocked by:** None
- **Sources:** [DS-013](../design-system/README.md#ds-013), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017)
- **Touches:** `frontend/src/shared/ui/dropdown-menu.tsx`
- **Thread:** None
- **Issue:** [#47](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/47)

## What
The focused option in the language dropdown shows its full [DS-017](../design-system/README.md#ds-017) focus ring inside the menu instead of a clipped box that reads as an item border.

**Out of scope:** changing the focus-ring tokens or the global `:focus-visible` rule, and restyling menu items or separators.

## Why
[DS-017](../design-system/README.md#ds-017) requires a visible focus indicator of `focus.width` in `color.focus.ring` with `focus.offset` offset, and [DS-013](../design-system/README.md#ds-013) keeps elevation border-first. The global rule in `frontend/src/styles/globals.css` draws a 2px ring at a 4px offset, while `DropdownMenuContent` uses `p-1` (4px) and clips overflow, so the ring on the checked option is cut into a straight box border. Found in the bug triage of the `/login` screen built by [TASK-010](TASK-010-i18n-rtl-and-language-switch.md).

## How
1. In `frontend/src/shared/ui/dropdown-menu.tsx`, raise the `DropdownMenuContent` inner padding from `p-1` to `p-2` (8px) so the 2px ring at the 4px offset (6px total) fits inside the menu's padding box and is not clipped by `overflow-x-hidden overflow-y-auto`.
2. Keep the existing item classes, including the `focus:bg-accent` state, and do not suppress the focus ring.
3. Leave the menu's border, radius, shadow, and the separator as they are; no token, copy, or behavior changes.

## Acceptance criteria
- **Given** the language menu open in Arabic, **When** the checked option receives keyboard focus, **Then** the full 2px focus ring with its 4px offset is visible on all four sides inside the menu and no clipped straight border hugs the item.
- **Given** the language menu open with the pointer, **When** the user selects an option, **Then** the selection, persistence, and `lang`/`dir` change still work as in [TASK-010](TASK-010-i18n-rtl-and-language-switch.md).
- **Given** the original [TASK-010](TASK-010-i18n-rtl-and-language-switch.md) acceptance criteria, **When** this fix is verified, **Then** all four still pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Reviewed bug-triage finding 1 (visual defect, implementation) on the `/login` screen; light planning, no options were offered. The fix keeps [DS-017](../design-system/README.md#ds-017) focus geometry and only gives it room inside the menu.

## Spec changes
None.
