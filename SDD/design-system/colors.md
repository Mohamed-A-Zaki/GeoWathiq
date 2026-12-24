# Colors

All values are defined in [tokens.md](tokens.md); this file explains roles and usage. Reference colors by **semantic** token (`color.text.muted`), never by a primitive. Palette values are aligned to the approved HTML prototype under [DS-040](README.md#ds-040).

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

## Status colors

Used by badges, table status cells, map markers, and dashboard status indicators. Status is always shown with text; map markers add a distinct glyph shape ([DS-007](README.md#ds-007), [DS-032](README.md#ds-032)).

| Status | Background | Foreground | Border | Marker token | Glyph |
|---|---|---|---|---|---|
| Good (بحالة جيدة) | `color.status.good.bg` | `color.status.good.fg` | `color.status.good.border` (`#C7EBD3`) | `color.map.marker.good` (`color.success.700`) | `✓` |
| Needs maintenance (يحتاج إلى صيانة) | `color.status.maintenance.bg` | `color.status.maintenance.fg` | `color.status.maintenance.border` (`#F7DDA6`) | `color.map.marker.maintenance` (`color.warning.500`) | `!` |
| Out of service (خارج الخدمة) | `color.status.out.bg` | `color.status.out.fg` | `color.status.out.border` (`#F6C6C6`) | `color.map.marker.out` (`color.danger.500`) | `×` |
| Informational | `color.status.info.bg` | `color.status.info.fg` | `color.status.info.border` (`#D3DEE8`) | — | info icon |

Role badges use `color.secondary.50` background, `color.secondary.700` foreground, `#D3DEE8` border. Account status active reuses the Good badge; inactive uses `color.neutral.100` background, `color.text.muted` foreground, `color.neutral.200` border.

**Never rely on color alone.** Badges include the status text; map markers include a white glyph and the map legend labels all three.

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
