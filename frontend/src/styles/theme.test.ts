/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const globalsCss = readFileSync('src/styles/globals.css', 'utf8')
const themeCss = readFileSync('src/styles/theme.css', 'utf8')

const BADGE_VARIANTS = [
  'good',
  'maintenance',
  'out',
  'info',
  'active',
  'inactive',
] as const

describe('design token mapping (DS-040)', () => {
  it('maps the approved prototype primitive and semantic color tokens', () => {
    expect(themeCss).toContain('@theme static {')
    expect(themeCss).toContain('--color-primary-600: #176B52;')
    expect(themeCss).toContain('--color-primary-800: #0F4736;')
    expect(themeCss).toContain('--color-secondary-600: #36566F;')
    expect(themeCss).toContain('--color-secondary-700: #2C475C;')
    expect(themeCss).toContain('--color-neutral-400: #A8B0BB;')
    expect(themeCss).toContain('--color-neutral-900: #0F1B2A;')
    expect(themeCss).toContain('--color-success-700: #15803D;')
    expect(themeCss).toContain('--color-warning-500: #D97706;')
    expect(themeCss).toContain('--color-warning-700: #B45309;')
    expect(themeCss).toContain('--color-danger-500: #DC2626;')
    expect(themeCss).toContain('--color-danger-700: #B91C1C;')
    expect(themeCss).toContain('--color-action-danger-hover: #991B1B;')
    expect(themeCss).toContain('--color-toast-success: #115E3B;')
    expect(themeCss).toContain('--color-toast-error: #8E1B1B;')
    expect(themeCss).toContain('--color-map-canvas: #EAF0F3;')
    expect(themeCss).toContain(
      '--color-map-legend-bg: rgba(255, 255, 255, 0.94);',
    )
    expect(themeCss).toContain(
      '--color-surface-overlay: rgba(15, 27, 42, 0.45);',
    )
    expect(themeCss).toContain(
      '--color-focus-shadow: 0 0 0 3px rgba(54, 86, 111, 0.18);',
    )
    expect(themeCss).toContain(
      '--color-text-primary: var(--color-neutral-900);',
    )
    expect(themeCss).toContain(
      '--color-focus-ring: var(--color-secondary-600);',
    )
    expect(themeCss).toContain(
      '--color-status-good-bg: var(--color-success-50);',
    )
    expect(themeCss).toContain(
      '--color-status-good-fg: var(--color-success-700);',
    )
    expect(themeCss).toContain(
      '--color-status-maintenance-fg: var(--color-warning-700);',
    )
    expect(themeCss).toContain(
      '--color-status-out-fg: var(--color-danger-700);',
    )
    expect(themeCss).toContain(
      '--color-status-info-bg: var(--color-secondary-50);',
    )
    expect(themeCss).toContain(
      '--color-map-marker-good: var(--color-success-700);',
    )
    expect(themeCss).toContain(
      '--color-map-marker-maintenance: var(--color-warning-500);',
    )
    expect(themeCss).toContain(
      '--color-map-marker-out: var(--color-danger-500);',
    )
    expect(themeCss).toContain(
      '--color-map-marker-glyph: var(--color-neutral-0);',
    )
  })

  it('maps typography, spacing, shape, elevation, motion, focus, and z-index tokens', () => {
    expect(themeCss).toContain("'IBM Plex Sans Arabic'")
    expect(themeCss).toContain("'IBM Plex Sans'")
    expect(themeCss).toContain("'IBM Plex Mono'")
    expect(themeCss).toContain('--text-base: 14px;')
    expect(themeCss).toContain('--text-base--line-height: 21px;')
    expect(themeCss).toContain('--text-kpi: 28px;')
    expect(themeCss).toContain('--text-code: 52px;')
    expect(themeCss).not.toContain('--text-base--line-height-ar')
    expect(themeCss).not.toContain('--text-4xl')
    expect(themeCss).toContain('--spacing: 4px;')
    expect(themeCss).toContain('--radius-sm: 4px;')
    expect(themeCss).toContain('--radius-md: 6px;')
    expect(themeCss).toContain('--radius-lg: 8px;')
    expect(themeCss).toContain('--radius-full: 9999px;')
    expect(themeCss).toContain('--layout-content-max: 1240px;')
    expect(themeCss).toContain('--layout-sidebar-width: 228px;')
    expect(themeCss).toContain('--layout-touch-target-min: 44px;')
    expect(themeCss).toContain('--layout-modal-max: 460px;')
    expect(themeCss).toContain('--breakpoint-compact: 980px;')
    expect(themeCss).toContain('--breakpoint-mobile: 640px;')
    expect(themeCss).toContain(
      '--shadow-lg: 0 8px 24px -6px rgba(15, 27, 42, 0.18);',
    )
    expect(themeCss).toContain('--duration-base: 180ms;')
    expect(themeCss).toContain('--ease-standard: cubic-bezier(0.2, 0, 0, 1);')
    expect(themeCss).toContain('--focus-width: var(--border-width-focus);')
    expect(themeCss).toContain('--border-width-focus: 2px;')
    expect(themeCss).toContain('--z-sticky: 30;')
    expect(themeCss).toContain('--z-overlay: 90;')
    expect(themeCss).toContain('--z-toast: 120;')
    expect(themeCss).toContain('@custom-variant max-compact')
    expect(themeCss).toContain('@custom-variant max-mobile')
  })

  it('maps component tokens consumed by badges, map markers, lists, and toasts', () => {
    for (const variant of BADGE_VARIANTS) {
      expect(themeCss).toContain(`--badge-bg-${variant}:`)
      expect(themeCss).toContain(`--badge-fg-${variant}:`)
      expect(themeCss).toContain(`--badge-border-${variant}:`)
    }
    expect(themeCss).toContain('--badge-radius: var(--radius-full);')
    expect(themeCss).toContain('--map-marker-size: 28px;')
    expect(themeCss).toContain('--map-marker-glyph-size: 11px;')
    expect(themeCss).toContain('--map-z-container: var(--z-base);')
    expect(themeCss).toContain('--map-legend-bg: var(--color-map-legend-bg);')
    expect(themeCss).toContain('--button-radius: var(--radius-md);')
    expect(themeCss).toContain('--button-height-md: 36px;')
    expect(themeCss).toContain('--button-height-sm: 30px;')
    expect(themeCss).toContain('--button-icon-size: 34px;')
    expect(themeCss).toContain('--input-height-md: 36px;')
    expect(themeCss).toContain('--table-row-height-compact: 32px;')
    expect(themeCss).toContain('--table-header-bg: var(--color-neutral-50);')
    expect(themeCss).toContain(
      '--toast-success-bg: var(--color-toast-success);',
    )
    expect(themeCss).toContain('--toast-error-bg: var(--color-toast-error);')
    expect(themeCss).toContain('--dialog-max-width: var(--layout-modal-max);')
  })

  it('adds the assistant component tokens as aliases without new colors or fonts', () => {
    const start = themeCss.indexOf('/* Component tokens - Assistant')
    const end = themeCss.indexOf('/* Component tokens - Shell scrollbar', start)

    expect(start).toBeGreaterThan(-1)
    expect(end).toBeGreaterThan(start)

    const assistantBlock = themeCss.slice(start, end)
    const declarations = [
      ...assistantBlock.matchAll(/(--assistant-[a-z-]+): ([^;]+);/g),
    ]
    const declaredNames = new Set(declarations.map(([, name]) => name))

    // Every assistant token from tokens.md is present, except the fixed
    // viewport height tokens removed by DS-055.
    const requiredTokens = [
      '--assistant-workspace-min-height',
      '--assistant-list-width',
      '--assistant-list-sheet-width',
      '--assistant-list-sheet-max-width',
      '--assistant-thread-max-width',
      '--assistant-thread-padding',
      '--assistant-thread-gap',
      '--assistant-bubble-max-width',
      '--assistant-bubble-max-width-mobile',
      '--assistant-bubble-radius',
      '--assistant-avatar-size',
      '--assistant-confirm-radius',
      '--assistant-confirm-padding',
      '--assistant-composer-textarea-min-height',
      '--assistant-composer-textarea-max-height',
      '--assistant-composer-textarea-radius',
      '--assistant-composer-send-size',
      '--assistant-memory-dialog-max-width',
      '--assistant-summary-max-height',
      '--assistant-typing-dot-size',
      '--assistant-cursor-width',
      '--assistant-cursor-bg',
      '--assistant-streaming-duration',
    ]
    for (const token of requiredTokens) {
      expect(declaredNames.has(token)).toBe(true)
    }
    expect(declaredNames.has('--assistant-workspace-height')).toBe(false)
    expect(declaredNames.has('--assistant-workspace-height-mobile')).toBe(false)
    expect(assistantBlock).toContain('--assistant-workspace-min-height: 480px;')

    // Color, radius, shadow, typography, and motion values stay token aliases.
    expect(assistantBlock).toContain(
      '--assistant-workspace-bg: var(--color-surface-default);',
    )
    expect(assistantBlock).toContain(
      '--assistant-workspace-radius: var(--radius-lg);',
    )
    expect(assistantBlock).toContain(
      '--assistant-list-item-active-bg: var(--color-primary-50);',
    )
    expect(assistantBlock).toContain(
      '--assistant-list-item-active-border: var(--color-primary-100);',
    )
    expect(assistantBlock).toContain(
      '--assistant-bubble-user-bg: var(--color-primary-50);',
    )
    expect(assistantBlock).toContain(
      '--assistant-bubble-user-border: var(--color-primary-100);',
    )
    expect(assistantBlock).toContain(
      '--assistant-confirm-bg: var(--color-status-maintenance-bg);',
    )
    expect(assistantBlock).toContain(
      '--assistant-confirm-border: var(--color-status-maintenance-border);',
    )
    expect(assistantBlock).toContain(
      '--assistant-confirm-heading-fg: var(--color-status-maintenance-fg);',
    )
    expect(assistantBlock).toContain(
      '--assistant-composer-textarea-font: var(--text-md-plus);',
    )
    expect(assistantBlock).toContain(
      '--assistant-streaming-duration: var(--duration-skeleton);',
    )

    const colorDeclarations = declarations.filter(([, name]) =>
      /-(bg|fg|border)$/.test(name),
    )
    expect(colorDeclarations.length).toBeGreaterThan(0)
    for (const [, , value] of colorDeclarations) {
      expect(value).toMatch(/^var\(--color-[a-z0-9-]+\)$|^transparent$/)
    }

    // No raw palette literals or font families are introduced.
    expect(assistantBlock).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(assistantBlock).not.toMatch(/\b(?:rgba?|hsla?)\s*\(/)
    expect(assistantBlock).not.toContain('font-family')
    expect(assistantBlock).not.toMatch(/--font-/)

    // Every referenced design token already exists in the theme.
    for (const [, , value] of declarations) {
      for (const match of value.matchAll(/var\((--[a-z0-9-]+)\)/g)) {
        expect(themeCss).toContain(`${match[1]}:`)
      }
    }

    // Existing tokens remain unchanged next to the assistant additions.
    expect(themeCss).toContain('--color-primary-600: #176B52;')
    expect(themeCss).toContain(
      '--color-surface-default: var(--color-neutral-0);',
    )
    expect(themeCss).toContain('--radius-lg: 8px;')
    expect(themeCss).toContain(
      '--shadow-lg: 0 8px 24px -6px rgba(15, 27, 42, 0.18);',
    )
  })

  it('keeps the not-authorized 403 code above the WCAG AA large-text contrast floor', () => {
    // color.secondary.200 (#B0C0D0) is only about 1.9:1 on white and fails
    // axe color-contrast (serious); color.secondary.600 is about 7.5:1.
    expect(themeCss).toContain('--unauth-code-fg: var(--color-secondary-600);')
    expect(themeCss).not.toContain(
      '--unauth-code-fg: var(--color-secondary-200);',
    )
    expect(themeCss).toContain('--unauth-code-size: var(--text-code);')
    expect(themeCss).toContain('--unauth-code-weight: 700;')
  })

  it('aliases shadcn variables to semantic tokens', () => {
    expect(themeCss).toContain('@theme inline {')
    expect(themeCss).toContain('--background: var(--color-surface-subtle);')
    expect(themeCss).toContain('--foreground: var(--color-text-primary);')
    expect(themeCss).toContain('--card: var(--color-surface-raised);')
    expect(themeCss).toContain('--primary: var(--color-action-primary);')
    expect(themeCss).toContain('--muted: var(--color-surface-muted);')
    expect(themeCss).toContain('--border: var(--color-border-default);')
    expect(themeCss).toContain('--input: var(--color-border-default);')
    expect(themeCss).toContain('--ring: var(--color-focus-ring);')
    expect(themeCss).toContain('--radius: var(--radius-md);')
  })

  it('applies Arabic and English typography, focus, reduced-motion, RTL, and touch base styles', () => {
    expect(globalsCss).toContain("html[lang='ar'] body")
    expect(globalsCss).toContain('font-family: var(--font-ar);')
    expect(globalsCss).toContain("html[lang='en'] body")
    expect(globalsCss).toContain('font-family: var(--font-en);')
    expect(globalsCss).toContain('line-height: var(--text-base--line-height);')
    expect(globalsCss).not.toContain('--text-base--line-height-ar')
    expect(globalsCss).toContain('letter-spacing: normal;')
    expect(globalsCss).toContain('text-transform: none;')
    expect(globalsCss).toContain(':focus-visible')
    expect(globalsCss).toContain(
      'outline: var(--focus-width) solid var(--color-focus-ring);',
    )
    expect(globalsCss).toContain('outline-offset: var(--focus-offset);')
    expect(globalsCss).toContain('@media (prefers-reduced-motion: reduce)')
    expect(globalsCss).toContain('@keyframes sh')
    expect(globalsCss).toContain("html[dir='rtl'] .flip")
    expect(globalsCss).toContain('@media (pointer: coarse)')
    expect(globalsCss).toContain('.touch-hit-area::after')
  })
})
