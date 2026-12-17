/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASSET_STATUS_VALUES } from '@/shared/lib/asset-status'
import { L } from './leaflet'
import {
  createClusterIcon,
  createStatusMarkerIcon,
  STATUS_MARKER_DEFINITIONS,
} from './markers'

const mapCss = readFileSync('src/features/map/styles/map.css', 'utf8')

const EXPECTED_GLYPHS = {
  good: 'lucide-circle-check',
  needs_maintenance: 'lucide-wrench',
  out_of_service: 'lucide-circle-x',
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
    expect(new Set(definitions.map((def) => def.icon)).size).toBe(3)

    ASSET_STATUS_VALUES.forEach((status) => {
      const definition = STATUS_MARKER_DEFINITIONS[status]
      expect(definition.status).toBe(status)
      expect(definition.modifierClassName).toBe(EXPECTED_MODIFIERS[status])
      expect(definition.labelKey).toBe(EXPECTED_LABEL_KEYS[status])
      expect(definition.colorToken).toMatch(
        /^var\(--color-map-marker-(good|maintenance|out)\)$/,
      )
    })
  })

  it('builds self-contained divIcon markers with a distinct inline glyph per status', () => {
    const htmlByStatus = ASSET_STATUS_VALUES.map((status) => {
      const icon = createStatusMarkerIcon(status, 'AST-001 — Pump one — Good')
      const html = icon.options.html

      expect(icon).toBeInstanceOf(L.DivIcon)
      expect(icon.options.className).toContain('geo-map-marker')
      expect(icon.options.className).toContain(EXPECTED_MODIFIERS[status])
      expect(icon.options.iconSize).toBeDefined()
      expect(html).toContain('geo-map-marker__dot')
      expect(html).toContain(`data-status="${status}"`)
      expect(html).toContain('<svg')
      expect(html).toContain('aria-hidden="true"')
      expect(html).toContain(EXPECTED_GLYPHS[status])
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

  it('styles each status with its approved color token and keeps glyphs independent of CSS backgrounds', () => {
    expect(mapCss).toContain(
      '--geo-marker-color: var(--color-map-marker-good);',
    )
    expect(mapCss).toContain(
      '--geo-marker-color: var(--color-map-marker-maintenance);',
    )
    expect(mapCss).toContain('--geo-marker-color: var(--color-map-marker-out);')
    expect(mapCss).toContain('isolation: isolate;')
    expect(mapCss).toContain('color: var(--color-map-marker-glyph);')
    expect(mapCss).toContain("@import 'leaflet/dist/leaflet.css';")
    expect(mapCss).toContain(
      "@import 'leaflet.markercluster/dist/MarkerCluster.css';",
    )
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
    expect(icon.options.iconSize).toBeDefined()

    const escaped = createClusterIcon(3, 'Assets <in> "this" area: 3')
    expect(escaped.options.html).toContain(
      'aria-label="Assets &lt;in&gt; &quot;this&quot; area: 3"',
    )
    expect(escaped.options.html).not.toContain('<in>')
  })
})
