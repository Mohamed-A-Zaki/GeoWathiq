# Framework mapping

How the tokens in [tokens.md](tokens.md) land on the approved stack:
**Tailwind CSS v4** ([TDR-003](../tdrs/TDR-003-tailwind-v4.md)) and **shadcn/ui**
([TDR-004](../tdrs/TDR-004-shadcn-ui.md)), with **Lucide** icons
([iconography.md](iconography.md)). This file defines names and strategy only; it
contains no values (values live in `tokens.md`).

## Source of truth

1. Define every **primitive** and **semantic** token once as a CSS custom
   property in the Tailwind v4 `@theme` layer (CSS-first config; no
   `tailwind.config.js` is required in v4).
2. Map shadcn/ui's CSS variables to those semantic tokens in `:root`.
3. Build components with semantic utilities/variants; never paste a hex, px,
   duration, or shadow into a component.

## Tailwind v4 `@theme` mapping

Tailwind v4 derives utilities from theme variables. Naming follows the token
tiers.

| Token family | Tailwind theme variable(s) | Generates |
|---|---|---|
| `color.primary.*` / `.secondary.*` / `.neutral.*` | `--color-<family>-<step>` | `bg-*`, `text-*`, `border-*`, `ring-*` |
| `color.success.*` / `.warning.*` / `.danger.*` | `--color-<status>-<step>` | status utilities |
| `color.text.*`, `color.action.*`, `color.surface.*`, `color.border.*`, `color.focus.*` | `--color-<semantic-path>` | semantic utilities |
| `color.status.*`, `color.map.*`, `color.chart.*` | `--color-<path>` | badge/marker/chart utilities |
| `space.*` | `--spacing` (base unit) and `--spacing-<name>` | `p-*`, `m-*`, `gap-*` |
| `radius.*` | `--radius-<name>` | `rounded-*` |
| `shadow.*` | `--shadow-<name>` | `shadow-*` |
| `border.width.*` | `--border-width-*` (or utility) | `border-*` widths |
| `font.family.*` | `--font-<name>` | `font-*` |
| `font.size.*` + line heights | `--text-<name>` and `--text-<name>--line-height` | `text-*` |
| `font.weight.*` | `--font-weight-*` | `font-*` |
| `layout.breakpoint.*` | `--breakpoint-*` | `sm:`, `md:`, `lg:` … |
| `motion.duration.*` / `motion.easing.*` | `--duration-*` / `--ease-*` | `duration-*`, `ease-*` |
| `icon.size.*` | `--icon-size-*` (or size utilities) | icon sizing |
| `layout.*`, `z.*` | utility scales / CSS vars where supported | layout/z utilities |
| `color.scrollbar.*`, `scrollbar.*`, `dashboard.*`, `button.icon.gap` | component CSS variables (`--scrollbar-*`, `--dashboard-*`) | component styles |

## shadcn/ui CSS variable mapping

shadcn components read these variables; assign each to the matching semantic
token (do not introduce new values).

| shadcn variable | Semantic token |
|---|---|
| `--background` | `color.surface.subtle` |
| `--foreground` | `color.text.primary` |
| `--card` / `--card-foreground` | `color.surface.raised` / `color.text.primary` |
| `--popover` / `--popover-foreground` | `color.surface.raised` / `color.text.primary` |
| `--primary` / `--primary-foreground` | `color.action.primary` / `color.text.inverse` |
| `--secondary` / `--secondary-foreground` | `color.secondary.50` / `color.action.secondary` |
| `--muted` / `--muted-foreground` | `color.surface.muted` / `color.text.muted` |
| `--accent` / `--accent-foreground` | `color.surface.muted` / `color.text.primary` |
| `--destructive` / `--destructive-foreground` | `color.action.destructive` / `color.text.inverse` |
| `--border` | `color.border.default` |
| `--input` | `color.border.strong` |
| `--ring` | `color.focus.ring` |
| `--radius` | `radius.sm` |
| `--chart-1` … `--chart-6` | `color.chart.1` … `.6` |
| `--sidebar` / `--sidebar-foreground` | `color.surface.default` / `color.text.primary` |

## Override strategy

- **Extend, don't fight:** keep shadcn's component structure and Radix behavior;
  customize only through theme variables and variant classes.
- **One place for values:** primitives/semantics in the `@theme` layer; shadcn
  variables are aliases of them.
- **Variants, not overrides:** status badge variants and button variants are
  defined as component variants mapped to tokens.
- **RTL:** rely on Tailwind logical utilities (`ms-*`, `ps-*`, `text-start`);
  do not add per-direction overrides. `dir` on `<html>` drives everything.
- **Icons:** Lucide via `currentColor`; a small wrapper applies the RTL mirror
  list from [iconography.md](iconography.md).

## What Tailwind/shadcn cannot express directly

| Need | Handling |
|---|---|
| Named z-index layers (`z.base`…`z.toast`) | Use a small custom utility or CSS var per layer; Tailwind has no `--z-*` theme namespace. |
| Two-tone focus (ring + offset color) | Compose `outline` + `outline-offset` utilities in a focus-visible recipe. |
| Map marker fills (Leaflet DOM, not React) | Set marker styles from the `color.map.marker.*` CSS variables in the Leaflet layer. |
| Arabic line-height per size | Use the `font.size.*` Arabic line-height values via `leading-*` or a locale-aware text class. |
| Overlay alpha color | `color.surface.overlay` is a value token; use it as a background, not a Tailwind palette step. |
| Custom scrollbar styling | No Tailwind v4 utility; style `::-webkit-scrollbar*` plus `scrollbar-width`/`scrollbar-color` in global CSS using the `scrollbar.*` tokens. |
| Inner-scroll layout | Fixed header/sidebar and a single scrolling `<main>` are composed with flex/grid height rules, not a Tailwind helper. |

## Version notes

- Target **Tailwind v4** (CSS-first config, `@theme`) and the current
  **shadcn/ui** Tailwind-v4 setup; pin versions in the lockfile.
- Re-check shadcn variable names against its current docs at implementation time;
  names above reflect the current convention. If they change, update this mapping
  as a new decision rather than editing history.
