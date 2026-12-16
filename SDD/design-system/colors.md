# Colors

All values are defined in [tokens.md](tokens.md); this file explains roles and usage. Reference colors by **semantic** token (`color.text.muted`), never by a primitive.

## Palette roles

| Role | Token family | Meaning |
|---|---|---|
| Primary / brand | `color.primary.*` (brand at `600`) | Deep Saudi Green (`#176B52`, [DS-001](README.md#ds-001)). Primary actions, active navigation, brand marks. |
| Secondary | `color.secondary.*` (brand at `600`) | Slate Blue (`#36566F`, [DS-002](README.md#ds-002)). Secondary actions, informational accents, focus ring. |
| Neutral | `color.neutral.*` | Cool slate gray ([DS-003](README.md#ds-003)): text, borders, surfaces. |
| Success | `color.success.*` | Positive outcomes and the **Good** status. |
| Warning | `color.warning.*` | Caution and the **Needs maintenance** status. |
| Danger | `color.danger.*` | Destructive actions and the **Out of service** status. |

Brand green (`color.primary.600`) and success green (`color.success.700`) are different shades so a primary button and a Good badge never look alike.

## Status colors

Used by badges, table status cells, map markers, and dashboard status indicators. Status is always shown with text; map markers add a distinct glyph shape ([DS-007](README.md#ds-007), [DS-032](README.md#ds-032)).

| Status | Background | Foreground | Marker token | Glyph |
|---|---|---|---|---|
| Good (بحالة جيدة) | `color.status.good.bg` | `color.status.good.fg` | `color.map.marker.good` | check mark |
| Needs maintenance (يحتاج إلى صيانة) | `color.status.maintenance.bg` | `color.status.maintenance.fg` | `color.map.marker.maintenance` | wrench/tool |
| Out of service (خارج الخدمة) | `color.status.out.bg` | `color.status.out.fg` | `color.map.marker.out` | cross/stop |
| Informational | `color.status.info.bg` | `color.status.info.fg` | — | — |

**Never rely on color alone.** Badges include the status text; map markers include a white glyph and the map legend labels all three.

## Text, actions, and surfaces

| Semantic token | Where |
|---|---|
| `color.text.primary` | Headings, body, table cells |
| `color.text.secondary` | Secondary body values |
| `color.text.muted` | Captions, help text, placeholders |
| `color.text.disabled` | Disabled labels and controls (not for essential information) |
| `color.text.inverse` | Text on primary/destructive surfaces |
| `color.text.link` / `.hover` | Inline links |
| `color.surface.default` | Page and card base |
| `color.surface.subtle` | App background behind cards |
| `color.surface.muted` | Table headers, subtle fills |
| `color.surface.overlay` | Modal/drawer scrim |
| `color.action.primary` / `.hover` / `.active` / `.disabled` | Create, save, confirm |
| `color.action.secondary` / `.hover` | Secondary/outline actions |
| `color.action.destructive` / `.hover` | Delete actions; always paired with a confirm dialog |

## Focus

- Focus ring: `color.focus.ring`; width `focus.width`; 2px offset in `color.focus.offset`; inset/border emphasis per [DS-024](README.md#ds-024).
- Focus remains visible on primary surfaces because the ring sits outside the fill on the surface background.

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
| `color.border.strong` on `color.surface.default` | 4.36:1 | ≥3:1 UI |
| `color.status.good.fg` on `color.status.good.bg` | 4.55:1 | AA |
| `color.status.maintenance.fg` on `color.status.maintenance.bg` | 4.71:1 | AA |
| `color.status.out.fg` on `color.status.out.bg` | 5.66:1 | AA+ |
| `color.status.info.fg` on `color.status.info.bg` | 6.81:1 | AA+ |
| `color.map.marker.glyph` on `color.map.marker.good` | 5.02:1 | AA (UI) |
| `color.map.marker.glyph` on `color.map.marker.maintenance` | 5.02:1 | AA (UI) |
| `color.map.marker.glyph` on `color.map.marker.out` | 6.47:1 | AA+ (UI) |
| `color.scrollbar.thumb` on `color.scrollbar.track` | 4.13:1 | ≥3:1 (UI) |

`color.border.default` is a decorative divider, not a control boundary; input and focusable boundaries use `color.border.strong`.

## Do / Don't

- **Do** use one primary action per view.
- **Do** keep status meaning in text plus color.
- **Do** use `color.text.inverse` on primary and destructive fills.
- **Don't** use success green for brand/primary actions.
- **Don't** place `color.text.muted` on `color.primary.600`.
- **Don't** encode Good / Needs maintenance / Out of service by color alone.
