# Colors

All values are defined in [tokens.md](tokens.md); this file explains roles and
usage. Reference colors by **semantic** token (`color.text.muted`), never by a
primitive (`color.neutral.700`).

## Palette roles

| Role | Token family | Meaning |
|---|---|---|
| Primary / brand | `color.primary.*` (brand at `600`) | Deep Saudi Green. Primary actions, active nav, focus-adjacent accents, brand marks. |
| Secondary | `color.secondary.*` (brand at `600`) | Slate Blue. Secondary actions, links in some contexts, info, focus ring. |
| Neutral | `color.neutral.*` | Cool slate gray: text, borders, surfaces. |
| Success | `color.success.*` | Positive outcome and the **Good** status. |
| Warning | `color.warning.*` | Caution and the **Needs maintenance** status. |
| Danger | `color.danger.*` | Destructive actions and the **Out of service** status. |
| Info | `color.secondary.*` | Neutral-informational messages. |

The brand green (`color.primary.600`) and the success green (`color.success.700`)
are deliberately different shades so a primary button and a "Good" badge never
look alike.

## Text and surfaces

| Semantic token | Where |
|---|---|
| `color.text.primary` | Headings, body, table cells |
| `color.text.secondary` | Secondary body, table secondary values |
| `color.text.muted` | Captions, help text, placeholders, timestamps |
| `color.text.disabled` | Disabled labels and controls |
| `color.text.inverse` | Text on primary/dark surfaces |
| `color.text.link` / `.link.hover` | Inline links |
| `color.surface.default` | Page and card base |
| `color.surface.subtle` | App background behind cards |
| `color.surface.muted` | Table headers, subtle fills |
| `color.surface.overlay` | Modal/drawer scrim |

## Actions

| Semantic token | Use |
|---|---|
| `color.action.primary` / `.hover` / `.active` | Create, save, confirm |
| `color.action.primary.disabled` | Disabled primary controls |
| `color.action.secondary` / `.hover` | Secondary/outline actions |
| `color.action.destructive` / `.hover` | Delete actions (always paired with a confirm dialog) |

## Scrollbar

The custom scrollbar applies only to the independently scrolling main region
([DS-025](README.md#ds-025)); values live in [tokens.md](tokens.md).

| Semantic token | Use |
|---|---|
| `color.scrollbar.track` | Scrollbar track; blends with `color.surface.subtle` |
| `color.scrollbar.thumb` | Scrollbar thumb at rest (`color.border.strong`, ≥3:1 on the track) |
| `color.scrollbar.thumb.hover` | Thumb on hover |

The thumb is always visible; hovering only increases contrast, so the control is
never hidden behind hover or interaction.

## Status colors

Used by badges, table status cells, map markers, and dashboard charts.

| Status | Background | Foreground | Also |
|---|---|---|---|
| Good (بحالة جيدة) | `color.status.good.bg` | `color.status.good.fg` | marker `color.map.marker.good` |
| Needs maintenance (يحتاج صيانة) | `color.status.maintenance.bg` | `color.status.maintenance.fg` | marker `color.map.marker.maintenance` |
| Out of service (خارج الخدمة) | `color.status.out.bg` | `color.status.out.fg` | marker `color.map.marker.out` |
| Informational | `color.status.info.bg` | `color.status.info.fg` | — |

**Never rely on color alone.** Status is always rendered as text (and an icon on
the map), not just a colored dot.

## Focus

- Ring: `color.focus.ring`, width `focus.width`, offset `focus.offset` in
  `color.focus.offset`.
- The offset ring keeps focus visible on dark/primary surfaces where the ring
  itself has low contrast against the button fill.

## Contrast results (WCAG 2.x, calculated)

| Pair | Ratio | Level |
|---|---|---|
| `color.text.primary` on `color.surface.default` | 17.35:1 | AAA |
| `color.text.secondary` on `color.surface.default` | 9.41:1 | AAA |
| `color.text.muted` on `color.surface.default` | 6.39:1 | AA+ |
| `color.text.muted` on `color.surface.subtle` | 6.06:1 | AA+ |
| `color.text.primary` on `color.surface.subtle` | 16.44:1 | AAA |
| `color.text.inverse` on `color.action.primary` | 6.44:1 | AA+ |
| `color.text.inverse` on `color.action.primary.hover` | 8.15:1 | AAA |
| `color.action.primary` on `color.surface.default` | 6.44:1 | AA+ |
| `color.text.inverse` on `color.action.secondary` | 7.73:1 | AAA |
| `color.border.strong` on `color.surface.default` | 4.36:1 | ≥3:1 (UI) |
| `color.border.strong` on `color.surface.subtle` | 4.13:1 | ≥3:1 (UI) |
| `color.status.good.fg` on `color.status.good.bg` | 4.55:1 | AA |
| `color.status.maintenance.fg` on `color.status.maintenance.bg` | 4.71:1 | AA |
| `color.status.out.fg` on `color.status.out.bg` | 5.66:1 | AA+ |
| `color.status.info.fg` on `color.status.info.bg` | 6.81:1 | AA+ |
| `color.map.marker.glyph` on `color.map.marker.good` | 5.02:1 | AA (UI) |
| `color.map.marker.glyph` on `color.map.marker.maintenance` | 5.02:1 | AA (UI) |
| `color.map.marker.glyph` on `color.map.marker.out` | 6.47:1 | AA+ (UI) |
| `color.focus.ring` on `color.surface.default` | 7.73:1 | AAA |
| `color.scrollbar.thumb` on `color.scrollbar.track` | 4.13:1 | ≥3:1 (UI) |

`color.border.default` is a decorative divider, not a control boundary; input and
focusable boundaries use `color.border.strong` (≥3:1).

## Do / Don't

- **Do** use `color.primary.600` for one primary action per view.
- **Do** keep status meaning in text + badge, with color as reinforcement.
- **Don't** use the success green for brand/primary actions — that is the
  primary family's job.
- **Don't** place `color.text.muted` on `color.primary.600`; use
  `color.text.inverse`.
