# Framework Mapping

This file maps the tokens in [tokens.md](tokens.md) to the approved runtime stack: Tailwind CSS v4 ([TDR-003](../tdrs/TDR-003-tailwind-v4.md)) and shadcn/ui on Radix ([TDR-004](../tdrs/TDR-004-shadcn-ui.md)). **One runtime file** owns the mapping: `frontend/src/styles/theme.css` ([ARCH-020](../ARCHITECTURE.md#arch-020)).

## Tailwind v4 `@theme`

- Tokens are declared in `@theme static { ... }` using CSS custom properties; the generated utility names follow Tailwind v4 conventions (for example `--color-primary-600` → `bg-primary-600`, `text-primary-600`; `--spacing-4` → `p-4`; `--radius-sm` → `rounded-sm`; `--text-sm` + `--text-sm--line-height`).
- The naming mapping from [tokens.md](tokens.md) is mechanical:
  - `color.<family>.<step>` → `--color-<family>-<step>`
  - `color.text.primary` → `--color-text-primary`
  - `color.surface.subtle` → `--color-surface-subtle`
  - `color.action.primary` → `--color-action-primary`
  - `color.status.good.bg` → `--color-status-good-bg`
  - `space.<n>` → `--spacing-<n>` plus the base `--spacing: 4px`
  - `radius.<size>` → `--radius-<size>`
  - `text.<size>` with `--text-<size>--line-height` and Arabic `--text-<size>--line-height-ar`
  - `duration.*`, `ease.*`, `z.*`, `shadow.*`, `layout.*`, `dashboard.*`, `map.*`, `scrollbar.*` map to `--<path-with-dashes>`.
- Semantic and component tokens reference primitives with `var(--color-...)`, so changing a primitive updates every consumer.
- Font families: `--font-latin`, `--font-arabic`, `--font-mono` mapped from `font.*` tokens.

## shadcn/ui variables

shadcn/ui components consume CSS variables; keep them as **aliases** of semantic tokens in `:root`:

| shadcn variable | Maps to semantic token |
|---|---|
| `--background` | `color.surface.subtle` |
| `--foreground` | `color.text.primary` |
| `--card`, `--popover` | `color.surface.raised` |
| `--card-foreground`, `--popover-foreground` | `color.text.primary` |
| `--primary` | `color.action.primary` |
| `--primary-foreground` | `color.text.inverse` |
| `--secondary` | `color.secondary.50` (or secondary surface token) |
| `--secondary-foreground` | `color.secondary.700` |
| `--muted` | `color.surface.muted` |
| `--muted-foreground` | `color.text.muted` |
| `--accent` | `color.primary.50` |
| `--accent-foreground` | `color.primary.800` |
| `--destructive` | `color.action.destructive` |
| `--destructive-foreground` | `color.text.inverse` |
| `--border` | `color.border.default` |
| `--input` | `color.border.strong` |
| `--ring` | `color.focus.ring` |
| `--radius` | `radius.md` |

Component-level classes in `shared/ui/` use the Tailwind semantic utilities (`bg-background`, `text-foreground`, `border-input`, `ring-ring`, `bg-destructive`, etc.) and never raw hex values.

## Direction and RTL utilities

- Tailwind logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`) are preferred over physical `ml/mr/pl/pr/left/right`.
- Directional icons use `rtl:rotate-180` utilities.
- The language switch sets `dir` on `<html>`; no component sets its own `dir="ltr"`.

## Status and component classes

- Status badges use component tokens (`badge-bg-good`, `badge-fg-good`, etc.) exposed through utility classes or small `cva` variants in `shared/ui/badge.tsx`.
- Map markers are styled with marker tokens (`color.map.marker.*`); CSS is scoped to the map container, which sets `isolation: isolate; z-index: 0`.
- Scrollbar styles apply only to the `<main>` scroll container.

## Guardrails

- Adding a token requires a new DS decision and an entry in both [tokens.md](tokens.md) and `theme.css`.
- Do not create per-feature theme overrides; feature-specific visuals use shared components with variant props.
- Before implementation, the current v1 `frontend/src/styles/theme.css` already reflects most values above; the implementation tasks reconcile it with approved tokens and add missing v2 tokens (map marker size, account status badge, dashboard/scrollbar tokens).
