# Shape and Elevation

## Radius scale ([DS-009](README.md#ds-009))

| Token | Value | Use |
|---|---|---|
| `radius.none` | 0 | Flush edges, table cells |
| `radius.xs` | 2px | Checkboxes, tags |
| `radius.sm` | 4px | Buttons, inputs (`button.radius`, `input.radius`) |
| `radius.md` | 6px | Cards (`card.radius`), KPI tiles |
| `radius.lg` | 8px | Dialogs (`dialog.radius`), mobile sheets |
| `radius.full` | 9999px | Status badges, avatar, scrollbar thumb |

## Borders

| Token | Width | Use |
|---|---|---|
| `border.width.default` | 1px | Card, table, divider (`color.border.default`) |
| `border.width.emphasis` | 2px | Focus, selected state, error emphasis (`color.border.strong`, `color.focus.ring`) |

Inputs and focusable controls use `color.border.strong` (≥3:1 against surfaces). `color.border.default` is a decorative divider only.

## Elevation ([DS-013](README.md#ds-013))

Border-first: cards and tables are defined by a 1px border and surface contrast, not by shadows.

| Token | Value | Use |
|---|---|---|
| `shadow.none` | none | Cards, tables, inputs |
| `shadow.sm` | `0 1px 2px 0 rgba(15,27,42,0.06)` | Sticky header, dropdown at rest |
| `shadow.md` | `0 2px 8px -2px rgba(15,27,42,0.12)` | Popover, select menu, tooltip, legend |
| `shadow.lg` | `0 8px 24px -6px rgba(15,27,42,0.18)` | Dialog, mobile sheet, toast |

## Z-index

`z.base` 0 < `z.sticky` 10 < `z.dropdown` 20 < `z.overlay` 30 < `z.modal` 40 < `z.toast` 50. The Leaflet map container creates its own stacking context (`isolation: isolate`, `z-index: 0`) so map panes never rise above menus, dialogs, or toasts.

## Do / Don't

- **Do** use borders and spacing to separate surfaces.
- **Do** use `shadow.lg` only for overlays.
- **Don't** use heavy drop shadows on cards or table rows.
- **Don't** mix radius values within one component group.
