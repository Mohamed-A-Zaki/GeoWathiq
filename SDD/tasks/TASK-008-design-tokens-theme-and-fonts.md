# TASK-008: The frontend applies the approved design tokens, theme, and fonts

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/styles/theme.css | Created | Tailwind v4 `@theme` tokens, shadcn/ui variable aliases, light-only `color-scheme` (How steps 1–2, 4) |
| frontend/src/styles/globals.css | Created | Base body, focus-visible ring, selection, logical-property and reduced-motion rules (How step 3) |
| frontend/index.html | Modified | Google Fonts preconnects and IBM Plex Sans Arabic / Sans / Mono request (How step 4) |
| frontend/vite.config.ts | Modified | Registered `@tailwindcss/vite` (How step 1) |
| frontend/src/main.tsx | Modified | Imports `theme.css` and `globals.css`; dropped the old `index.css` import so the Vite demo styles and dark media query no longer apply (How step 3) |
| frontend/package.json | Modified | Added `tailwindcss` and `@tailwindcss/vite` dev dependencies (How step 1) |
| frontend/yarn.lock | Modified | Locked Tailwind v4 packages (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the app running, When the body is inspected, Then its font family resolves to IBM Plex Sans Arabic and the primary token is `#176B52`. | `yarn build`, then inspect `frontend/dist/assets/index-*.css`: `body{...font-family:var(--font-arabic)...}`, `--font-arabic:"IBM Plex Sans Arabic", ...`, `--color-primary-600:#176b52` (same value, minifier lowercased the hex). | Pass |
| 2 | Given a component using `space.4`, `radius.*`, or `color.status.*`, When it renders, Then the computed values match SDD/design-system/tokens.md. | Temporary `src/styles/__token-check.html` with `p-4 rounded-sm bg-status-good-bg text-status-good-fg font-arabic` -> `yarn build` produced `.p-4{padding:var(--spacing-4)}` (`16px`), `.rounded-sm{border-radius:var(--radius-sm)}` (`4px`), `.bg-status-good-bg{background-color:var(--color-status-good-bg)}` -> `color.success.50` `#EAF7EF`, `.text-status-good-fg` -> `color.success.700` `#15803D`, `.font-arabic{font-family:var(--font-arabic)}`. Temporary file removed after the check. | Pass |
| 3 | Given the production build, When it is inspected, Then the Google Fonts families are requested from the CDN and no self-hosted font files are bundled. | `frontend/dist/index.html` contains the `fonts.googleapis.com` / `fonts.gstatic.com` preconnects and the IBM Plex Sans Arabic, IBM Plex Sans, and IBM Plex Mono request. `dist` contains no font files and the compiled CSS has zero `@font-face` rules. | Pass |
| 4 | Given the app, When the OS prefers dark mode, Then the rendered theme stays light (no dark-mode variables are active). | Inspected the production CSS: zero `prefers-color-scheme: dark` rules and `:root{color-scheme:light}` is present; `index.css` (which held the old dark media query) is no longer imported. | Pass |

Commands run: `yarn add -D tailwindcss @tailwindcss/vite` (Tailwind 4.3.5 installed) : success; `yarn build` : success; `yarn typecheck` : success; `yarn lint` : success; `yarn format:check` : success.

### Deviations
- `theme.css` uses `@theme static` so every design token variable is present in the built CSS even when no utility consumes it yet (needed for the token-as-contract verification; no values changed).
- The old `frontend/src/index.css` import was removed from `main.tsx`; the file itself was left on disk (unused) because deleting demo files is outside this task.

### Follow-ups
- Old Vite demo files `frontend/src/index.css`, `frontend/src/App.css`, `frontend/src/App.tsx`, and the demo assets are now unused; consider a Refactor/cleanup task to remove them.
- Runtime browser inspection of the loaded font can be repeated once the app shell exists; this task verified the compiled CSS and font request statically.
