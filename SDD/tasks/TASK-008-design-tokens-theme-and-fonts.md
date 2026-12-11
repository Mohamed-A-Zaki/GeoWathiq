# TASK-008: The frontend applies the approved design tokens, theme, and fonts

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md)
- **Blocked by:** None
- **Sources:** [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [DS-001](../design-system/README.md#ds-001), [DS-002](../design-system/README.md#ds-002), [DS-003](../design-system/README.md#ds-003), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-006](../design-system/README.md#ds-006), [DS-007](../design-system/README.md#ds-007), [DS-008](../design-system/README.md#ds-008), [DS-009](../design-system/README.md#ds-009), [DS-010](../design-system/README.md#ds-010), [DS-011](../design-system/README.md#ds-011), [DS-012](../design-system/README.md#ds-012), [DS-013](../design-system/README.md#ds-013), [DS-014](../design-system/README.md#ds-014), [DS-015](../design-system/README.md#ds-015), [DS-019](../design-system/README.md#ds-019), [DS-021](../design-system/README.md#ds-021), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-024](../ARCHITECTURE.md#arch-024)
- **Touches:** `frontend/src/styles/`, `frontend/index.html`, `frontend/vite.config.ts`, `frontend/src/main.tsx`, `frontend/package.json`
- **Thread:** None
- **Issue:** [#12](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/12)

## What
The frontend renders with the approved light-only theme, token set, and IBM Plex fonts loaded from the Google Fonts CDN.

**Out of scope:** shadcn primitives ([TASK-009](TASK-009-shadcn-primitives-and-status-badge.md)), RTL behavior ([TASK-010](TASK-010-i18n-rtl-and-language-switch.md)), and dark mode (not in this version).

## Why
[TDR-003](../tdrs/TDR-003-tailwind-v4.md) and [ARCH-020](../ARCHITECTURE.md#arch-020) place the tokens and theme in `frontend/src/styles/`, while the design system fixes the color, type, spacing, radius, elevation, and motion values ([DS-001](../design-system/README.md#ds-001)–[DS-015](../design-system/README.md#ds-015)). [DS-021](../design-system/README.md#ds-021) confirms the font delivery method. Without this task every screen would use ad hoc styles.

## How
1. Install Tailwind v4 with the Vite plugin and configure it in `frontend/vite.config.ts`; import Tailwind in `frontend/src/styles/theme.css`.
2. Translate [SDD/design-system/tokens.md](../design-system/tokens.md) into `@theme` variables and shadcn CSS variables in `frontend/src/styles/theme.css`: the full primitive, semantic, component, chart, map, badge, table, card, radius, elevation, motion, spacing, and z-index sets. Keep the theme light only and set `color-scheme: light`.
3. Add `frontend/src/styles/globals.css` with the base body, focus-visible ring, selection, logical-property resets, and reduced-motion handling; import it once from `main.tsx`.
4. Add the Google Fonts `<link>` preconnects and family request for IBM Plex Sans Arabic, IBM Plex Sans, and IBM Plex Mono to `frontend/index.html` ([DS-021](../design-system/README.md#ds-021)); declare the same families in the `font.family.*` tokens.
5. Verify the built CSS contains the token variables and that the rendered body uses `font.family.arabic` with the primary color where applied.

## Acceptance criteria
- **Given** the app running, **When** the body is inspected, **Then** its font family resolves to IBM Plex Sans Arabic and the primary token is `#176B52`.
- **Given** a component using `space.4`, `radius.*`, or `color.status.*`, **When** it renders, **Then** the computed values match [SDD/design-system/tokens.md](../design-system/tokens.md).
- **Given** the production build, **When** it is inspected, **Then** the Google Fonts families are requested from the CDN and no self-hosted font files are bundled.
- **Given** the app, **When** the OS prefers dark mode, **Then** the rendered theme stays light (no dark-mode variables are active).

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
