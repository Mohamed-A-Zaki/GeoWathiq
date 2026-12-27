/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASSET_STATUS_VALUES } from '@/shared/lib/asset-status'
import { L, MAP_CLUSTER_SIZE, MAP_MARKER_SIZE } from './leaflet'
import {
  createClusterIcon,
  createStatusMarkerIcon,
  STATUS_MARKER_DEFINITIONS,
} from './markers'

function readCss(path: string) {
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
}

const mapCss = readCss('src/features/map/styles/map.css')
const themeCss = readCss('src/styles/theme.css')

const EXPECTED_GLYPHS = {
  good: '✓',
  needs_maintenance: '!',
  out_of_service: '×',
} as const

const EXPECTED_MODIFIERS = {
  good: 'geo-map-marker--good',
  needs_maintenance: 'geo-map-marker--maintenance',
  out_of_service: 'geo-map-marker--out',
} as const

const EXPECTED_LABEL_KEYS = {
  good: 'legend.statuses.good',
  needs_maintenance: 'legend.statuses.needsMaintenance',
  out_of_service: 'legend.statuses.outOfService',
} as const

describe('status marker definitions and icons', () => {
  it('defines distinct status classes, colors, labels, and glyphs for all three statuses', () => {
    const definitions = ASSET_STATUS_VALUES.map(
      (status) => STATUS_MARKER_DEFINITIONS[status],
    )

    expect(new Set(definitions.map((def) => def.modifierClassName)).size).toBe(
      3,
    )
    expect(new Set(definitions.map((def) => def.colorToken)).size).toBe(3)
    expect(new Set(definitions.map((def) => def.labelKey)).size).toBe(3)
    expect(new Set(definitions.map((def) => def.glyph)).size).toBe(3)

    ASSET_STATUS_VALUES.forEach((status) => {
      const definition = STATUS_MARKER_DEFINITIONS[status]
      expect(definition.status).toBe(status)
      expect(definition.modifierClassName).toBe(EXPECTED_MODIFIERS[status])
      expect(definition.labelKey).toBe(EXPECTED_LABEL_KEYS[status])
      expect(definition.glyph).toBe(EXPECTED_GLYPHS[status])
      expect(definition.colorToken).toMatch(
        /^var\(--color-map-marker-(good|maintenance|out)\)$/,
      )
    })
  })

  it('builds self-contained 28px divIcon markers with a distinct text glyph per status', () => {
    const htmlByStatus = ASSET_STATUS_VALUES.map((status) => {
      const icon = createStatusMarkerIcon(status, 'AST-001 — Pump one — Good')
      const html = icon.options.html ?? ''

      expect(icon).toBeInstanceOf(L.DivIcon)
      expect(icon.options.className).toContain('geo-map-marker')
      expect(icon.options.className).toContain(EXPECTED_MODIFIERS[status])
      expect(icon.options.iconSize).toEqual([28, 28])
      expect(html).toContain('geo-map-marker__dot')
      expect(html).toContain(`data-status="${status}"`)
      expect(html).toContain(`>${EXPECTED_GLYPHS[status]}</span>`)
      expect(html).not.toContain('<svg')
      expect(html).not.toContain('<img')
      expect(html).not.toMatch(/src=|background-image|url\(/)

      return html
    })

    expect(new Set(htmlByStatus).size).toBe(3)
  })

  it('escapes marker labels embedded in marker markup', () => {
    const icon = createStatusMarkerIcon(
      'needs_maintenance',
      'AST-002 — "Pump" & <valve>',
    )

    expect(icon.options.html).toContain(
      'data-marker-label="AST-002 — &quot;Pump&quot; &amp; &lt;valve&gt;"',
    )
    expect(icon.options.html).not.toContain('<valve>')
  })

  it('builds cluster icons with a readable count and localized accessible label', () => {
    const icon = createClusterIcon(12, 'Assets in this area: 12')

    expect(icon).toBeInstanceOf(L.DivIcon)
    expect(icon.options.className).toBe('geo-map-cluster')
    expect(icon.options.html).toContain('role="img"')
    expect(icon.options.html).toContain('aria-label="Assets in this area: 12"')
    expect(icon.options.html).toContain(
      '<span class="geo-map-cluster__count" aria-hidden="true">12</span>',
    )
    expect(icon.options.iconSize).toEqual([40, 40])

    const escaped = createClusterIcon(3, 'Assets <in> "this" area: 3')
    expect(escaped.options.html).toContain(
      'aria-label="Assets &lt;in&gt; &quot;this&quot; area: 3"',
    )
    expect(escaped.options.html).not.toContain('<in>')
  })
})

describe('map foundation visual parity styles', () => {
  it('imports Leaflet and marker-cluster vendor styles from the scoped stylesheet', () => {
    expect(mapCss).toContain("@import 'leaflet/dist/leaflet.css';")
    expect(mapCss).toContain(
      "@import 'leaflet.markercluster/dist/MarkerCluster.css';",
    )
  })

  it('matches the approved prototype values through the shared map tokens', () => {
    expect(MAP_MARKER_SIZE).toBe(28)
    expect(MAP_CLUSTER_SIZE).toBe(40)
    expect(themeCss).toContain('--color-map-canvas: #EAF0F3;')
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
      '--color-map-legend-bg: rgba(255, 255, 255, 0.94);',
    )
    expect(themeCss).toContain('--z-map-marker: 3;')
    expect(themeCss).toContain('--z-map-attrib: 4;')
    expect(themeCss).toContain('--z-map-overlay: 5;')
    expect(themeCss).toContain('--map-marker-size: 28px;')
    expect(themeCss).toContain('--map-marker-glyph-size: 11px;')
    expect(themeCss).toContain('--map-marker-weight: 700;')
    expect(themeCss).toContain('--map-cluster-min-width: 40px;')
    expect(themeCss).toContain('--map-cluster-height: 40px;')
    expect(themeCss).toContain('--map-cluster-padding-inline: 6px;')
    expect(themeCss).toContain('--map-cluster-font: 12px;')
    expect(themeCss).toContain('--map-cluster-weight: 800;')
    expect(themeCss).toContain('--map-legend-gap: 10px;')
    expect(themeCss).toContain('--map-legend-radius: var(--radius-md);')
    expect(themeCss).toContain('--map-legend-padding: 6px 10px;')
    expect(themeCss).toContain('--map-legend-font: 11.5px;')
    expect(themeCss).toContain('--map-legend-item-gap: 5px;')
    expect(themeCss).toContain('--map-legend-dot-size: 9px;')
    expect(themeCss).toContain('--map-attrib-inset: 8px;')
    expect(themeCss).toContain('--map-attrib-bottom: 6px;')
    expect(themeCss).toContain('--map-attrib-font: 10.5px;')
    expect(themeCss).toContain('--map-attrib-padding: 2px 6px;')
  })

  it('styles the isolated canvas, map card, and unmirrored opt-out', () => {
    expect(mapCss).toContain('isolation: isolate;')
    expect(mapCss).toContain('z-index: var(--map-z-container);')
    expect(mapCss).toContain('background-color: var(--map-card-bg);')
    expect(mapCss).toContain('border-radius: var(--map-card-radius);')
    expect(mapCss).toContain('min-height: var(--map-card-min-height);')
    expect(mapCss).toContain('min-height: var(--map-card-min-height-compact);')
    expect(mapCss).not.toContain('#EAF0F3')
    expect(mapCss).not.toContain('.map-attrib')
  })

  it('styles 28px status markers, text glyphs, hover scale, selection outline, and z-index 3', () => {
    expect(mapCss).toContain(
      '--geo-marker-color: var(--color-map-marker-good);',
    )
    expect(mapCss).toContain(
      '--geo-marker-color: var(--color-map-marker-maintenance);',
    )
    expect(mapCss).toContain('--geo-marker-color: var(--color-map-marker-out);')
    expect(mapCss).toContain('color: var(--color-map-marker-glyph);')
    expect(mapCss).toContain('z-index: var(--map-marker-z) !important;')
    expect(mapCss).toContain(
      'border: var(--map-marker-border-width) solid\n    var(--color-map-marker-border);',
    )
    expect(mapCss).toContain('box-shadow: var(--shadow-marker);')
    expect(mapCss).toContain('font-size: var(--map-marker-glyph-size);')
    expect(mapCss).toContain('font-weight: var(--map-marker-weight);')
    expect(mapCss).toContain(
      'transition: transform var(--duration-fast) ease-out;',
    )
    expect(mapCss).toContain(
      '.geo-map-marker:hover .geo-map-marker__dot {\n  transform: scale(1.12);',
    )
    expect(mapCss).toContain(
      '.geo-map-marker--selected .geo-map-marker__dot {\n  outline: var(--border-width-selected) solid var(--color-map-selected-outline);\n  outline-offset: 2px;',
    )
  })

  it('styles 40px clusters, count typography, hover scale, expanded state, and focus outline', () => {
    expect(mapCss).toContain('z-index: var(--map-cluster-z) !important;')
    expect(mapCss).toContain('min-width: var(--map-cluster-min-width);')
    expect(mapCss).toContain('height: var(--map-cluster-height);')
    expect(mapCss).toContain('padding: 0 var(--map-cluster-padding-inline);')
    expect(mapCss).toContain(
      'border: var(--map-cluster-border-width) solid var(--color-map-marker-border);',
    )
    expect(mapCss).toContain('border-radius: var(--radius-full);')
    expect(mapCss).toContain('background-color: var(--map-cluster-bg);')
    expect(mapCss).toContain('color: var(--map-cluster-fg);')
    expect(mapCss).toContain('font-size: var(--map-cluster-font);')
    expect(mapCss).toContain('font-weight: var(--map-cluster-weight);')
    expect(mapCss).toContain('box-shadow: var(--shadow-cluster);')
    expect(mapCss).toContain(
      '.geo-map-cluster:hover .geo-map-cluster__inner {\n  transform: scale(1.08);',
    )
    expect(mapCss).toContain(
      '.geo-map-cluster--expanded .geo-map-cluster__inner {\n  background-color: var(--map-cluster-expanded-bg);',
    )
    expect(mapCss).toContain(
      '.geo-map-cluster:focus-visible .geo-map-cluster__inner {\n  outline: var(--border-width-selected) solid var(--color-map-selected-outline);\n  outline-offset: 3px;',
    )
  })

  it('styles the prototype legend, overlay stacking, and bottom-end Leaflet attribution', () => {
    expect(mapCss).toContain('gap: var(--map-legend-gap);')
    expect(mapCss).toContain('padding: var(--map-legend-padding);')
    expect(mapCss).toContain(
      'border: var(--border-width-default) solid var(--color-border-default);',
    )
    expect(mapCss).toContain('border-radius: var(--map-legend-radius);')
    expect(mapCss).toContain('background-color: var(--map-legend-bg);')
    expect(mapCss).toContain('box-shadow: var(--shadow-md);')
    expect(mapCss).toContain('font-size: var(--map-legend-font);')
    expect(mapCss).toContain('pointer-events: auto;')
    expect(mapCss).toContain('z-index: var(--z-map-overlay);')
    expect(mapCss).toContain('width: var(--map-legend-dot-size);')
    expect(mapCss).toContain('height: var(--map-legend-dot-size);')
    expect(mapCss).toContain(
      'border: 1.5px solid var(--color-map-marker-border);',
    )
    expect(mapCss).toContain('box-shadow: var(--shadow-legend-dot);')
    expect(mapCss).toContain('inset-inline-end: var(--map-attrib-inset);')
    expect(mapCss).toContain('bottom: var(--map-attrib-bottom);')
    expect(mapCss).toContain('background-color: var(--map-attrib-bg);')
    expect(mapCss).toContain('padding: var(--map-attrib-padding);')
    expect(mapCss).toContain('border-radius: var(--map-attrib-radius);')
    expect(mapCss).toContain('font-size: var(--map-attrib-font);')
    expect(mapCss).toContain('z-index: var(--z-map-attrib);')
  })

  it('disables marker and cluster transitions and transforms under reduced motion', () => {
    expect(mapCss).toContain('@media (prefers-reduced-motion: reduce)')
    expect(mapCss).toContain(
      '.geo-map-marker__dot,\n  .geo-map-cluster__inner {\n    transition: none;',
    )
    expect(mapCss).toContain(
      '.geo-map-marker:hover .geo-map-marker__dot,\n  .geo-map-cluster:hover .geo-map-cluster__inner {\n    transform: none;',
    )
  })
})
