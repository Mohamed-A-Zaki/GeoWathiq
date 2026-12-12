# Iconography

Icon library: **Lucide** (chosen; the shadcn/ui default per
[TDR-004](../tdrs/TDR-004-shadcn-ui.md)). Sizes live in [tokens.md](tokens.md).

## Style

- Outline icons, stroke `icon.stroke.width`, rounded line caps — matches the
  minimal government style.
- Color: inherit `currentColor`; set it from the surrounding text or a semantic
  color token. Never hard-code an icon color.
- Sizes: `icon.size.sm` inline with small text, `icon.size.md` for controls and
  buttons, `icon.size.lg` for empty states and page headers. Use one size per
  context.

## Status and map icons

| Status | Icon (Lucide) | Color |
|---|---|---|
| Good | `circle-check` | `color.status.good.fg` |
| Needs maintenance | `triangle-alert` | `color.status.maintenance.fg` |
| Out of service | `circle-x` | `color.status.out.fg` |

Map markers are filled with `color.map.marker.*`, carry a glyph in
`color.map.marker.glyph`, and are always accompanied by the status label in the
popup/panel — the shape/color is reinforcement, not the only signal.

## Action icons

Action buttons keep their label and add a **leading** icon
([DS-027](README.md#ds-027)):

| Action | Icon (Lucide) | Notes |
|---|---|---|
| Save / submit | `check` | Leading icon with the label; never icon-only |
| Confirm delete | `trash-2` | Leading icon on the destructive confirm button |
| Back | `arrow-left` | Icon-only back control in the page header; mirrors to `arrow-right` in RTL |

Row-menu actions (`pencil`, `trash-2`, `key-round`) keep their existing icons.
Cancel stays text-only to avoid icon clutter in dialogs.

## RTL mirroring

Mirror **directional** icons in RTL; never mirror objects or symbols.

| Mirror in RTL | Do not mirror |
|---|---|
| `arrow-left`, `arrow-right`, `chevron-left`, `chevron-right` | `map-pin`, `search`, `trash-2`, `pencil`, `plus`, `check`, `x` |
| `arrow-left-to-line`, `arrow-right-to-line`, back/forward | `camera`, `image`, `calendar`, `user` |
| `undo-2` / `redo-2`, list indentation arrows | Brand/language marks, status glyphs |

Implement with a `dir="rtl"` aware wrapper that applies a horizontal flip to the
mirror-list only.

## Accessibility

- Icon-only buttons **must** have an accessible name (`aria-label`) in the active
  locale.
- Decorative icons are `aria-hidden="true"`.
- Icons that convey status are paired with visible text.
- Do not shrink icons below `icon.size.sm`.

## Usage set (initial inventory)

`menu`, `search`, `filter`, `plus`, `pencil`, `trash-2`, `map-pin`, `map`,
`camera`, `image`, `check`, `x`, `chevron-down`, `chevron-left`, `chevron-right`,
`circle-check`, `triangle-alert`, `circle-x`, `log-out`, `languages`, `users`,
`layout-dashboard`, `package`, `tags`.

Add new icons only from Lucide; keep the same stroke style.

## Do / Don't

- **Do** pair an icon with a label wherever space allows; give save, delete, and
  back controls the icons above.
- **Do** mirror only the directional set in RTL.
- **Don't** use filled and outline icons in the same context.
- **Don't** use an icon as the only way to show asset status.
