# Shape and Elevation

Values are aligned to the approved HTML prototype under [DS-040](README.md#ds-040). The [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) UI/UX enhancement ([DS-056](README.md#ds-056) to [DS-067](README.md#ds-067), approved in writing by the business owner on 2026-12-27) adds no new radius, border, shadow, or z-index values; it applies the existing `radius.lg`, `shadow.lg`, `color.surface.overlay`, and new z-index token names to the shell, list, map, dashboard, and assistant surfaces described below.

## Radius scale ([DS-009](README.md#ds-009))

| Token | Value | Use |
|---|---|---|
| `radius.none` | 0 | Flush edges, table cells |
| `radius.sm` | 4px | Chips, page buttons, photo thumb, skeleton, picker hint, focus outline radius |
| `radius.md` | 6px | Buttons, inputs, selects, textareas, alerts, cards, quick cards, legend, toast, photo preview, map picker, coord boxes, detail photo, login/shell brand logo |
| `radius.lg` | 8px | Main cards, login card, map card, modal, dashboard KPI tiles, list filter Popover, user menu, compact navigation drawer, map details content cards, bottom-sheet top corners (full-width sheets use `radius.lg` on their top corners only) |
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
| `shadow.lg` | `0 8px 24px -6px rgba(15,27,42,.18)` | Modal, toast, list filter Popover, topbar user menu, compact navigation drawer, map filter panel, map details drawer (subtle shadow over the map), bottom sheets |
| `shadow.marker` | `0 1px 4px rgba(15,27,42,.35)` | Map status markers |
| `shadow.cluster` | `0 2px 8px rgba(15,27,42,.4)` | Map clusters |
| `shadow.legend.dot` | `0 0 0 1px rgba(15,27,42,.25)` | Legend dots ring |

## Z-index

`z.base` 0 < map internals `z.map.marker` 3, `z.map.attrib` 4, `z.map.overlay` 5, `z.map.panel` 6 (desktop map filter panel), `z.map.drawer` 7 (desktop map details drawer) (all inside the map container's isolated stacking context) < `z.sticky` 30 (topbar) < `z.nav.backdrop` 35 < `z.nav.drawer` 40 (compact navigation drawer, above the topbar so it overlays without resizing) < `z.popover` 80 (list filter Popover, user menu, date pickers, select menus) < `z.overlay` 90 (modal and bottom-sheet backdrop) < `z.toast` 120. The Leaflet map container creates its own stacking context (`isolation: isolate`, `z-index: 0`) so map panes, desktop filter panel, and desktop details drawer never rise above menus, compact/mobile bottom sheets, dialogs, or toasts. Compact/mobile map filter panels and details sheets use `z.overlay` 90 with the shared backdrop. A bottom sheet's panel sits one layer above its backdrop within the overlay layer; toasts stay highest at 120.

## Do / Don't

- **Do** use borders and spacing to separate surfaces.
- **Do** keep `shadow.md`/`shadow.lg` for floating surfaces (sign-in card, legend, modal, toast, popovers, user menu, compact navigation drawer, map filter panel, map details drawer, bottom sheets). The desktop map details drawer uses the existing subtle `shadow.lg` plus its `border-inline-start` 1px and keeps the map full width behind it; bottom sheets use top-only radius `radius.lg` and a full-width `color.surface.overlay` backdrop.
- **Don't** use heavy drop shadows on cards or table rows.
- **Don't** mix radius values within one component group.
