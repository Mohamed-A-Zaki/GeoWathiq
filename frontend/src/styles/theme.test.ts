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

describe('design token mapping', () => {
  it('maps the approved primitive and semantic color tokens', () => {
    expect(themeCss).toContain('@theme static {')
    expect(themeCss).toContain('--color-primary-600: #176B52;')
    expect(themeCss).toContain('--color-secondary-600: #36566F;')
    expect(themeCss).toContain('--color-neutral-400: #A8B0BB;')
    expect(themeCss).toContain('--color-success-700: #15803D;')
    expect(themeCss).toContain('--color-warning-700: #B45309;')
    expect(themeCss).toContain('--color-danger-700: #B91C1C;')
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
      '--color-map-marker-maintenance: var(--color-warning-700);',
    )
    expect(themeCss).toContain(
      '--color-map-marker-out: var(--color-danger-700);',
    )
    expect(themeCss).toContain(
      '--color-map-marker-glyph: var(--color-neutral-0);',
    )
  })

  it('maps typography, spacing, shape, elevation, motion, focus, and z-index tokens', () => {
    expect(themeCss).toContain("'IBM Plex Sans Arabic'")
    expect(themeCss).toContain("'IBM Plex Sans'")
    expect(themeCss).toContain("'IBM Plex Mono'")
    expect(themeCss).toContain('--text-base: 16px;')
    expect(themeCss).toContain('--text-base--line-height: 24px;')
    expect(themeCss).toContain('--text-base--line-height-ar: 28px;')
    expect(themeCss).toContain('--spacing: 4px;')
    expect(themeCss).toContain('--radius-sm: 4px;')
    expect(themeCss).toContain('--radius-full: 9999px;')
    expect(themeCss).toContain(
      '--shadow-lg: 0 8px 24px -6px rgba(15, 27, 42, 0.18);',
    )
    expect(themeCss).toContain('--duration-base: 180ms;')
    expect(themeCss).toContain('--ease-standard: cubic-bezier(0.2, 0, 0, 1);')
    expect(themeCss).toContain('--focus-width: var(--border-width-emphasis);')
    expect(themeCss).toContain('--z-toast: 50;')
  })

  it('maps component tokens consumed by badges, map markers, lists, and toasts', () => {
    for (const variant of BADGE_VARIANTS) {
      expect(themeCss).toContain(`--badge-bg-${variant}:`)
      expect(themeCss).toContain(`--badge-fg-${variant}:`)
    }
    expect(themeCss).toContain('--badge-radius: var(--radius-full);')
    expect(themeCss).toContain('--map-marker-size: 28px;')
    expect(themeCss).toContain('--map-marker-glyph-size: 14px;')
    expect(themeCss).toContain('--map-z-container: var(--z-base);')
    expect(themeCss).toContain('--map-legend-bg: var(--color-surface-raised);')
    expect(themeCss).toContain('--button-radius: var(--radius-sm);')
    expect(themeCss).toContain('--table-row-height-compact: var(--spacing-8);')
    expect(themeCss).toContain('--table-header-bg: var(--color-surface-muted);')
  })

  it('aliases shadcn variables to semantic tokens', () => {
    expect(themeCss).toContain('@theme inline {')
    expect(themeCss).toContain('--background: var(--color-surface-subtle);')
    expect(themeCss).toContain('--foreground: var(--color-text-primary);')
    expect(themeCss).toContain('--card: var(--color-surface-raised);')
    expect(themeCss).toContain('--primary: var(--color-action-primary);')
    expect(themeCss).toContain('--muted: var(--color-surface-muted);')
    expect(themeCss).toContain('--border: var(--color-border-default);')
    expect(themeCss).toContain('--input: var(--color-border-strong);')
    expect(themeCss).toContain('--ring: var(--color-focus-ring);')
    expect(themeCss).toContain('--radius: var(--radius-md);')
  })

  it('applies Arabic and English typography, focus, and reduced-motion base styles', () => {
    expect(globalsCss).toContain("html[lang='ar'] body")
    expect(globalsCss).toContain('font-family: var(--font-arabic);')
    expect(globalsCss).toContain(
      'line-height: var(--text-base--line-height-ar);',
    )
    expect(globalsCss).toContain("html[lang='en'] body")
    expect(globalsCss).toContain('font-family: var(--font-latin);')
    expect(globalsCss).toContain('line-height: var(--text-base--line-height);')
    expect(globalsCss).toContain('letter-spacing: normal;')
    expect(globalsCss).toContain('text-transform: none;')
    expect(globalsCss).toContain(':focus-visible')
    expect(globalsCss).toContain(
      'outline: var(--focus-width) solid var(--color-focus-ring);',
    )
    expect(globalsCss).toContain('@media (prefers-reduced-motion: reduce)')
  })
})
