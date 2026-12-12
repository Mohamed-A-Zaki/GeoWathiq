# Tokens

The single source of truth for every value in the design system. No other file
in `SDD/design-system/` repeats a raw value; they refer to these token names.

- **Convention:** lowercase, dot-separated, named by purpose at the semantic and
  component tiers. Tiers: **primitive** → **semantic** → **component**.
- **Rule:** components use semantic or component tokens only, never primitives.
- Values follow the brief (colors and fonts) and the Approved TDRs
  ([TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md)).

## 1. Primitive color — Primary (Deep Saudi Green)

| Token | Value |
|---|---|
| `color.primary.50` | `#EAF5F0` |
| `color.primary.100` | `#CFE9DE` |
| `color.primary.200` | `#A6D4C2` |
| `color.primary.300` | `#6FB89E` |
| `color.primary.400` | `#3E967A` |
| `color.primary.500` | `#237A5F` |
| `color.primary.600` | `#176B52` |
| `color.primary.700` | `#135A45` |
| `color.primary.800` | `#0F4736` |
| `color.primary.900` | `#0B3528` |

## 2. Primitive color — Secondary (Slate Blue)

| Token | Value |
|---|---|
| `color.secondary.50` | `#EDF1F5` |
| `color.secondary.100` | `#D6DFE8` |
| `color.secondary.200` | `#B0C0D0` |
| `color.secondary.300` | `#8399B0` |
| `color.secondary.400` | `#5A7390` |
| `color.secondary.500` | `#446079` |
| `color.secondary.600` | `#36566F` |
| `color.secondary.700` | `#2C475C` |
| `color.secondary.800` | `#233849` |
| `color.secondary.900` | `#1A2A37` |

## 3. Primitive color — Neutral (cool slate)

| Token | Value |
|---|---|
| `color.neutral.0` | `#FFFFFF` |
| `color.neutral.50` | `#F7F9FB` |
| `color.neutral.100` | `#F1F4F7` |
| `color.neutral.200` | `#E4E9EF` |
| `color.neutral.300` | `#D5DBE3` |
| `color.neutral.400` | `#AEB8C4` |
| `color.neutral.500` | `#8A93A0` |
| `color.neutral.600` | `#6E7A8A` |
| `color.neutral.700` | `#55606E` |
| `color.neutral.800` | `#3C4757` |
| `color.neutral.900` | `#0F1B2A` |

## 4. Primitive color — Status

| Token | Value |
|---|---|
| `color.success.50` | `#EAF7EF` |
| `color.success.500` | `#16A34A` |
| `color.success.700` | `#15803D` |
| `color.warning.50` | `#FFF7E6` |
| `color.warning.500` | `#D97706` |
| `color.warning.700` | `#B45309` |
| `color.danger.50` | `#FDECEC` |
| `color.danger.500` | `#DC2626` |
| `color.danger.700` | `#B91C1C` |

Info uses the secondary scale (`color.secondary.50` / `color.secondary.600`).

## 5. Semantic color — text

| Token | Value | Use |
|---|---|---|
| `color.text.primary` | `color.neutral.900` | Headings and body |
| `color.text.secondary` | `color.neutral.800` | Secondary body |
| `color.text.muted` | `color.neutral.700` | Captions, help text |
| `color.text.disabled` | `color.neutral.500` | Disabled text |
| `color.text.inverse` | `color.neutral.0` | Text on dark/primary |
| `color.text.link` | `color.primary.600` | Links |
| `color.text.link.hover` | `color.primary.700` | Link hover |

## 6. Semantic color — action

| Token | Value |
|---|---|
| `color.action.primary` | `color.primary.600` |
| `color.action.primary.hover` | `color.primary.700` |
| `color.action.primary.active` | `color.primary.800` |
| `color.action.primary.disabled` | `color.neutral.300` |
| `color.action.secondary` | `color.secondary.600` |
| `color.action.secondary.hover` | `color.secondary.700` |
| `color.action.destructive` | `color.danger.700` |
| `color.action.destructive.hover` | `color.danger.700` |

## 7. Semantic color — surface, border, focus

| Token | Value |
|---|---|
| `color.surface.default` | `color.neutral.0` |
| `color.surface.subtle` | `color.neutral.50` |
| `color.surface.muted` | `color.neutral.100` |
| `color.surface.raised` | `color.neutral.0` |
| `color.surface.overlay` | `rgba(15, 27, 42, 0.55)` |
| `color.border.default` | `color.neutral.300` |
| `color.border.strong` | `color.neutral.600` |
| `color.focus.ring` | `color.secondary.600` |
| `color.focus.offset` | `color.neutral.0` |
| `color.scrollbar.track` | `color.surface.subtle` |
| `color.scrollbar.thumb` | `color.border.strong` |
| `color.scrollbar.thumb.hover` | `color.neutral.700` |

## 8. Semantic color — status and map

| Token | Value |
|---|---|
| `color.status.good.bg` | `color.success.50` |
| `color.status.good.fg` | `color.success.700` |
| `color.status.maintenance.bg` | `color.warning.50` |
| `color.status.maintenance.fg` | `color.warning.700` |
| `color.status.out.bg` | `color.danger.50` |
| `color.status.out.fg` | `color.danger.700` |
| `color.status.info.bg` | `color.secondary.50` |
| `color.status.info.fg` | `color.secondary.600` |
| `color.map.marker.good` | `color.success.700` |
| `color.map.marker.maintenance` | `color.warning.700` |
| `color.map.marker.out` | `color.danger.700` |
| `color.map.marker.glyph` | `color.neutral.0` |

## 9. Semantic color — charts

| Token | Value |
|---|---|
| `color.chart.1` | `color.primary.600` |
| `color.chart.2` | `color.secondary.600` |
| `color.chart.3` | `color.neutral.400` |
| `color.chart.4` | `color.success.700` |
| `color.chart.5` | `color.warning.700` |
| `color.chart.6` | `color.danger.700` |

## 10. Typography

| Token | Value |
|---|---|
| `font.family.latin` | `"IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif` |
| `font.family.arabic` | `"IBM Plex Sans Arabic", "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif` |
| `font.family.mono` | `"IBM Plex Mono", ui-monospace, "SFMono-Regular", monospace` |
| `font.weight.regular` | `400` |
| `font.weight.medium` | `500` |
| `font.weight.semibold` | `600` |
| `font.weight.bold` | `700` |
| `font.letterSpacing.normal` | `0` |
| `font.letterSpacing.tight` | `-0.01em` |

### Type scale (1.25 ratio, 16px base)

| Token | Size | Line height (Latin) | Line height (Arabic) |
|---|---|---|---|
| `font.size.xs` | `12px` | `16px` | `20px` |
| `font.size.sm` | `14px` | `20px` | `24px` |
| `font.size.base` | `16px` | `24px` | `28px` |
| `font.size.lg` | `18px` | `28px` | `30px` |
| `font.size.xl` | `20px` | `28px` | `32px` |
| `font.size.2xl` | `24px` | `32px` | `36px` |
| `font.size.3xl` | `28px` | `36px` | `40px` |
| `font.size.4xl` | `32px` | `40px` | `44px` |

## 11. Spacing and layout

Base unit: **4px** (Tailwind v4 default, derived from [TDR-003](../tdrs/TDR-003-tailwind-v4.md)).

| Token | Value |
|---|---|
| `space.0` | `0` |
| `space.1` | `4px` |
| `space.2` | `8px` |
| `space.3` | `12px` |
| `space.4` | `16px` |
| `space.5` | `20px` |
| `space.6` | `24px` |
| `space.8` | `32px` |
| `space.10` | `40px` |
| `space.12` | `48px` |
| `space.16` | `64px` |
| `space.20` | `80px` |

| Layout token | Value |
|---|---|
| `layout.container.max` | `1280px` |
| `layout.content.max` | `1120px` |
| `layout.sidebar.width` | `256px` |
| `layout.sidebar.width.collapsed` | `64px` |
| `layout.header.height` | `56px` |
| `layout.grid.columns` | `12` |
| `layout.grid.gutter` | `space.4` |
| `layout.breakpoint.sm` | `640px` |
| `layout.breakpoint.md` | `768px` |
| `layout.breakpoint.lg` | `1024px` |
| `layout.breakpoint.xl` | `1280px` |
| `layout.breakpoint.2xl` | `1536px` |
| `layout.touch.target.min` | `44px` |

## 12. Shape and elevation

| Token | Value |
|---|---|
| `radius.none` | `0` |
| `radius.xs` | `2px` |
| `radius.sm` | `4px` |
| `radius.md` | `6px` |
| `radius.lg` | `8px` |
| `radius.full` | `9999px` |
| `border.width.default` | `1px` |
| `border.width.emphasis` | `2px` |
| `shadow.none` | `none` |
| `shadow.sm` | `0 1px 2px 0 rgba(15, 27, 42, 0.06)` |
| `shadow.md` | `0 2px 8px -2px rgba(15, 27, 42, 0.12)` |
| `shadow.lg` | `0 8px 24px -6px rgba(15, 27, 42, 0.18)` |
| `z.base` | `0` |
| `z.sticky` | `10` |
| `z.dropdown` | `20` |
| `z.overlay` | `30` |
| `z.modal` | `40` |
| `z.toast` | `50` |

## 13. Motion

| Token | Value |
|---|---|
| `motion.duration.fast` | `120ms` |
| `motion.duration.base` | `180ms` |
| `motion.duration.slow` | `240ms` |
| `motion.easing.standard` | `cubic-bezier(0.2, 0, 0, 1)` |
| `motion.easing.entrance` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `motion.easing.exit` | `cubic-bezier(0.4, 0, 1, 1)` |

## 14. Iconography

| Token | Value |
|---|---|
| `icon.size.sm` | `16px` |
| `icon.size.md` | `20px` |
| `icon.size.lg` | `24px` |
| `icon.stroke.width` | `2` |

## 15. Component tokens

| Token | Value |
|---|---|
| `button.primary.bg` | `color.action.primary` |
| `button.primary.bg.hover` | `color.action.primary.hover` |
| `button.primary.fg` | `color.text.inverse` |
| `button.secondary.bg` | `color.surface.default` |
| `button.secondary.fg` | `color.action.secondary` |
| `button.secondary.border` | `color.border.strong` |
| `button.destructive.bg` | `color.action.destructive` |
| `button.destructive.fg` | `color.text.inverse` |
| `button.radius` | `radius.sm` |
| `button.height.sm` | `space.8` |
| `button.height.md` | `space.10` |
| `input.bg` | `color.surface.default` |
| `input.fg` | `color.text.primary` |
| `input.border` | `color.border.strong` |
| `input.border.focus` | `color.focus.ring` |
| `input.placeholder` | `color.text.muted` |
| `input.radius` | `radius.sm` |
| `input.height.md` | `space.10` |
| `table.row.height.compact` | `space.8` |
| `table.header.bg` | `color.surface.muted` |
| `table.border` | `color.border.default` |
| `badge.bg.good` | `color.status.good.bg` |
| `badge.fg.good` | `color.status.good.fg` |
| `badge.bg.maintenance` | `color.status.maintenance.bg` |
| `badge.fg.maintenance` | `color.status.maintenance.fg` |
| `badge.bg.out` | `color.status.out.bg` |
| `badge.fg.out` | `color.status.out.fg` |
| `badge.radius` | `radius.full` |
| `card.bg` | `color.surface.raised` |
| `card.border` | `color.border.default` |
| `card.radius` | `radius.md` |
| `dialog.radius` | `radius.lg` |
| `dialog.shadow` | `shadow.lg` |
| `focus.width` | `border.width.emphasis` |
| `focus.offset` | `space.1` |
| `button.icon.gap` | `space.2` |
| `scrollbar.size` | `8px` |
| `scrollbar.radius` | `radius.full` |
| `scrollbar.track` | `color.scrollbar.track` |
| `scrollbar.thumb` | `color.scrollbar.thumb` |
| `scrollbar.thumb.hover` | `color.scrollbar.thumb.hover` |
| `dashboard.breakdown.height` | `360px` |
| `dashboard.kpi.padding` | `space.3` |
| `dashboard.kpi.value.font` | `font.size.2xl` |
| `dashboard.category.topN` | `8` |
