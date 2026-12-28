# Colors

All values are defined in [tokens.md](tokens.md); this file explains roles and usage. Reference colors by **semantic** token (`color.text.muted`), never by a primitive. Palette values are aligned to the approved HTML prototype under [DS-040](README.md#ds-040). The [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) UI/UX enhancement ([DS-056](README.md#ds-056) to [DS-067](README.md#ds-067), approved in writing by the business owner on 2026-12-27) introduces **no new palette values or semantic color tokens**: every new surface, chart, chip, overlay, drawer, sheet, Markdown block, and feedback state reuses the roles and tokens below.

## Palette roles

| Role | Token family | Meaning |
|---|---|---|
| Primary / brand | `color.primary.*` (brand at `600`) | Deep Saudi Green (`#176B52`, [DS-001](README.md#ds-001)). Primary actions, active navigation, brand marks, category bars. |
| Secondary | `color.secondary.*` (brand at `600`) | Slate Blue (`#36566F`, [DS-002](README.md#ds-002)). Secondary actions, informational accents, focus ring, map selection. |
| Neutral | `color.neutral.*` | Cool slate gray ([DS-003](README.md#ds-003)): text, borders, surfaces. |
| Success | `color.success.*` | Positive outcomes and the **Good** status. |
| Warning | `color.warning.*` | Caution and the **Needs maintenance** status. |
| Danger | `color.danger.*` | Destructive actions and the **Out of service** status. |

Brand green (`color.primary.600`) and success green (`color.success.700`) are different shades so a primary button and a Good badge never look alike.

AI assistant surfaces reuse the existing roles without a new palette: user bubbles and the active chat item use `color.primary.50` with `color.primary.100` borders; assistant replies use `color.surface.default` with `color.border.default`; the write-confirmation card uses the warning/maintenance status pair (`color.status.maintenance.bg/fg/border`); the memory and thread surfaces use `color.surface.subtle`/`color.surface.default`. Assistant reply text is `color.text.primary` on `color.surface.default` (17.35:1), and the thread background behind assistant cards is `color.surface.subtle` (card text remains on white).

[EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) reuse (no new colors): shell drawers/menus/panels/drawers/bottom sheets use `color.surface.default` with `color.border.default` and `color.surface.overlay` backdrops; list toolbar chips use `color.neutral.50`/`color.border.default`/`color.text.secondary` with the Filter count pill in `color.primary.600` on white text; map overlay chips sit on `rgba(255,255,255,.94)` with `shadow.md` reusing the legend surface; dashboard charts use the existing chart roles below; Markdown inline code uses `color.neutral.100` on `color.text.primary` with `color.neutral.200` border, fenced code blocks use `color.neutral.50` on `color.text.primary` with `color.border.default`, links use `color.text.link`; Copy success uses the existing `Good` green (`check` + label) and Copy failure uses `color.danger.700` text; the active chart/filter state uses `color.primary.50`/`color.primary.100`/`color.primary.700` as existing active states. No custom tooltip, toast, drawer, or chart palette is added.

## Status colors

Used by badges, table status cells, map markers, and dashboard status indicators. Status is always shown with text; map markers add a distinct glyph shape ([DS-007](README.md#ds-007), [DS-032](README.md#ds-032)).

| Status | Background | Foreground | Border | Marker token | Glyph |
|---|---|---|---|---|---|
| Good (بحالة جيدة) | `color.status.good.bg` | `color.status.good.fg` | `color.status.good.border` (`#C7EBD3`) | `color.map.marker.good` (`color.success.700`) | `✓` |
| Needs maintenance (يحتاج إلى صيانة) | `color.status.maintenance.bg` | `color.status.maintenance.fg` | `color.status.maintenance.border` (`#F7DDA6`) | `color.map.marker.maintenance` (`color.warning.500`) | `!` |
| Out of service (خارج الخدمة) | `color.status.out.bg` | `color.status.out.fg` | `color.status.out.border` (`#F6C6C6`) | `color.map.marker.out` (`color.danger.500`) | `×` |
| Informational | `color.status.info.bg` | `color.status.info.fg` | `color.status.info.border` (`#D3DEE8`) | — | info icon |

Role badges use `color.secondary.50` background, `color.secondary.700` foreground, `#D3DEE8` border. Account status active reuses the Good badge; inactive uses `color.neutral.100` background, `color.text.muted` foreground, `color.neutral.200` border.

**Never rely on color alone.** Badges include the status text; map markers include a white glyph and the map legend labels all three. Dashboard status rows include the colored dot/glyph plus the localized status label and exact count; donut arcs are paired with the always-visible exact table.

## Chart color roles ([DS-063](README.md#ds-063), approved 2026-12-27)

The existing chart tokens in [tokens.md](tokens.md#charts) are assigned as follows; no new chart color is added and no status is introduced:

| Chart element | Token | Value | Rules |
|---|---|---|---|
| Status donut — Good | `color.chart.4` | `color.success.700` | Fixed order row 1; zero count renders no arc but keeps the exact-table row |
| Status donut — Needs maintenance | `color.chart.5` | `color.warning.500` | Fixed order row 2; zero count renders no arc but keeps the row |
| Status donut — Out of service | `color.chart.6` | `color.danger.500` | Fixed order row 3; zero count renders no arc but keeps the row |
| Donut remaining track | `color.neutral.200` | `#E4E9EF` | Decorative track only; never encodes a status |
| Category horizontal bars | `color.chart.1` | `color.primary.600` | Same single fill for every category bar; length is proportional to count / largest count; zero count renders no fill |
| Bar track | `color.neutral.100` | `#F1F4F8` | Full-width track behind each bar |
| Chart tables | existing Table tokens | `color.neutral.50` header; `color.text.primary` cells; `color.neutral.200` row borders | All labels and counts are text; no value relies on hover, arc size, bar length, or color |

Existing graphical pairs meet the ≥3:1 non-text contrast requirement (white marker glyph pairs in the contrast table below; `color.primary.600` on white meets the primary/inverse pair), and every chart is accompanied by text in its exact table, so meaning is never carried by color alone. Chart labels/counts use `color.text.primary`/`color.text.muted` on white (existing calculated pairs ≥6.39:1).

## Text, actions, and surfaces

| Semantic token | Where |
|---|---|
| `color.text.primary` | Headings, body, table cells |
| `color.text.secondary` | Secondary body values, labels, buttons |
| `color.text.muted` | Captions, help text, metadata, table `.num` |
| `color.text.disabled` | Disabled labels and controls (not for essential information) |
| `color.text.inverse` | Text on primary/destructive surfaces |
| `color.text.link` / `.hover` | Inline links, sortable header hover, back-link hover |
| `color.surface.default` | Page and card base |
| `color.surface.subtle` | Sign-in wrapper and subtle fills |
| `color.surface.muted` | Table header, subtle fills, disabled fields |
| `color.surface.overlay` | Modal backdrop (`rgba(15,27,42,.45)`) |
| `color.action.primary` / `.hover` / `.active` / `.disabled` | Create, save, confirm |
| `color.action.secondary` / `.hover` | Secondary/outline actions (surface with `color.secondary.200` border and `color.secondary.700` text) |
| `color.action.destructive` / `.hover` | Delete actions (`#B91C1C`, hover `#991B1B`); always paired with a confirm dialog |
| `color.action.ghost` | Transparent button/icon-button with `color.text.secondary`, hover `color.neutral.100` |

## Focus

- Focus outline: `2px solid color.focus.ring` (`#36566F`, `color.secondary.600`), `outline-offset: 2px`, `border-radius: 4px`; never removed ([DS-024](README.md#ds-024), [DS-040](README.md#ds-040)).
- Form controls (`.input`, `.select`, `.textarea`) replace the default outline on `:focus` with `border-color: color.secondary.600` plus `box-shadow: 0 0 0 3px rgba(54,86,111,.18)`.
- Focus remains visible on primary surfaces because the outline sits outside the fill on the surface background.

## Contrast results (calculated WCAG 2.x)

| Pair | Ratio | Level |
|---|---|---|
| `color.text.primary` on `color.surface.default` | 17.35:1 | AAA |
| `color.text.secondary` on `color.surface.default` | 9.41:1 | AAA |
| `color.text.muted` on `color.surface.default` | 6.39:1 | AA+ |
| `color.text.muted` on `color.surface.subtle` | 6.06:1 | AA+ |
| `color.text.inverse` on `color.action.primary` | 6.44:1 | AA+ |
| `color.text.inverse` on `color.action.primary.hover` | 8.15:1 | AAA |
| `color.text.inverse` on `color.action.destructive` | 6.47:1 | AA+ |
| `color.text.link` on `color.surface.default` | 6.44:1 | AA+ |
| `color.focus.ring` on `color.surface.default` | 7.73:1 | AAA |
| `color.border.strong` on `color.surface.default` | 6.39:1 | ≥3:1 UI |
| `color.status.good.fg` on `color.status.good.bg` | 4.55:1 | AA |
| `color.status.maintenance.fg` on `color.status.maintenance.bg` | 4.71:1 | AA |
| `color.status.out.fg` on `color.status.out.bg` | 5.66:1 | AA+ |
| `color.status.info.fg` on `color.status.info.bg` | 8.55:1 | AAA |
| `color.map.marker.glyph` on `color.map.marker.good` | 5.02:1 | AA (UI) |
| `color.map.marker.glyph` on `color.map.marker.maintenance` | 3.19:1 | AA (UI, ≥3:1) |
| `color.map.marker.glyph` on `color.map.marker.out` | 4.83:1 | AA (UI) |
| `color.scrollbar.thumb` on `color.scrollbar.track` | 6.06:1 | ≥3:1 (UI) |
| `color.text.primary` on `color.primary.50` (assistant user bubble, active chat item) | 15.55:1 | AAA |
| `color.text.secondary` on `color.primary.50` (assistant user bubble secondary text) | 8.43:1 | AA+ |
| `color.text.muted` on `color.primary.50` (assistant user bubble metadata) | 5.73:1 | AA+ |
| `color.primary.700` on `color.primary.50` (active chat item title) | 7.30:1 | AA+ |

`color.border.default` is a decorative divider and input rest border; `color.border.strong` is the neutral hover border for secondary/outline controls.

## Do / Don't

- **Do** use one primary action per view.
- **Do** keep status meaning in text plus color.
- **Do** use `color.text.inverse` on primary and destructive fills.
- **Don't** use success green for brand/primary actions.
- **Don't** place `color.text.muted` on `color.primary.600`.
- **Don't** encode Good / Needs maintenance / Out of service by color alone.
