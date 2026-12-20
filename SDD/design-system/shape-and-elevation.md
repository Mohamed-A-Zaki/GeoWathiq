# Shape and Elevation

Values are aligned to the approved HTML prototype under [DS-040](README.md#ds-040).

## Radius scale ([DS-009](README.md#ds-009))

| Token | Value | Use |
|---|---|---|
| `radius.none` | 0 | Flush edges, table cells |
| `radius.sm` | 4px | Chips, page buttons, photo thumb, skeleton, picker hint, focus outline radius |
| `radius.md` | 6px | Buttons, inputs, selects, textareas, alerts, cards, quick cards, legend, toast, photo preview, map picker, coord boxes, detail photo, login/shell brand logo |
| `radius.lg` | 8px | Main cards, login card, map card, modal, dashboard KPI tiles |
| `radius.full` | 9999px | Status/role badges, dots, avatar, user chip, cluster markers, scrollbar thumb, login decorative circles |

## Borders

| Token | Width | Use |
|---|---|---|
| `border.width.default` | 1px | Cards, tables, inputs, alerts, badges, buttons, dividers (`color.border.default` `#D5DBE3`) |
| `border.width.emphasis` | 2px | Focus outline, map markers (white border), KPI top accent (3px), selected marker outline (3px), cluster border (3px) |
| `border.width.photo-drop` | 1.5px dashed | Photo drop zone (`color.neutral.300`, hover `color.primary.600`) |

Cards, tables, and inputs use 1px borders; buttons and inputs use `color.border.default` (`#D5DBE3`) at rest, secondary buttons use `color.secondary.200`, and secondary/outline button hover uses `color.neutral.400`/`color.border.strong`.

## Elevation ([DS-013](README.md#ds-013))

Border-first: cards and tables are defined by a 1px border and surface contrast, not by shadows. Shadows are reserved for floating surfaces and small map chrome.

| Token | Value | Use |
|---|---|---|
| `shadow.none` | none | Cards, tables, KPI tiles, inputs |
| `shadow.md` | `0 2px 8px -2px rgba(15,27,42,.12)` | Sign-in card, map legend |
| `shadow.lg` | `0 8px 24px -6px rgba(15,27,42,.18)` | Modal, toast |
| `shadow.marker` | `0 1px 4px rgba(15,27,42,.35)` | Map status markers |
| `shadow.cluster` | `0 2px 8px rgba(15,27,42,.4)` | Map clusters |
| `shadow.legend.dot` | `0 0 0 1px rgba(15,27,42,.25)` | Legend dots ring |

## Z-index

`z.base` 0 < map internals `z.map.marker` 3, `z.map.attrib` 4, `z.map.overlay` 5 (inside the map card's isolated stacking context) < `z.sticky` 30 (topbar) < `z.overlay` 90 (modal backdrop) < `z.toast` 120. The Leaflet map container creates its own stacking context (`isolation: isolate`, `z-index: 0`) so map panes never rise above menus, dialogs, or toasts.

## Do / Don't

- **Do** use borders and spacing to separate surfaces.
- **Do** keep `shadow.md`/`shadow.lg` for floating surfaces (sign-in card, legend, modal, toast).
- **Don't** use heavy drop shadows on cards or table rows.
- **Don't** mix radius values within one component group.
