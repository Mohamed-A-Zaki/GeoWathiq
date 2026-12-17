import { CircleCheck, CircleX, Wrench, type LucideIcon } from 'lucide-react'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { AssetStatus } from '@/features/assets'
import { L, MAP_CLUSTER_SIZE, MAP_MARKER_SIZE } from './leaflet'

export interface StatusMarkerDefinition {
  readonly status: AssetStatus
  readonly icon: LucideIcon
  /** Modifier class shared by markers and legend swatches (color token hook). */
  readonly modifierClassName: string
  /** CSS custom property carrying the approved status color (DS-007, DS-032). */
  readonly colorToken: string
  /** Localized status name key in the `map` namespace. */
  readonly labelKey: string
}

/**
 * Single source of truth for status colors, glyphs, and labels (DS-007,
 * DS-032). The legend and the Leaflet markers both read this mapping.
 */
export const STATUS_MARKER_DEFINITIONS: Record<
  AssetStatus,
  StatusMarkerDefinition
> = {
  good: {
    status: 'good',
    icon: CircleCheck,
    modifierClassName: 'geo-map-marker--good',
    colorToken: 'var(--color-map-marker-good)',
    labelKey: 'legend.statuses.good',
  },
  needs_maintenance: {
    status: 'needs_maintenance',
    icon: Wrench,
    modifierClassName: 'geo-map-marker--maintenance',
    colorToken: 'var(--color-map-marker-maintenance)',
    labelKey: 'legend.statuses.needsMaintenance',
  },
  out_of_service: {
    status: 'out_of_service',
    icon: CircleX,
    modifierClassName: 'geo-map-marker--out',
    colorToken: 'var(--color-map-marker-out)',
    labelKey: 'legend.statuses.outOfService',
  },
}

const HTML_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPE[character])
}

export function getStatusMarkerDefinition(
  status: AssetStatus,
): StatusMarkerDefinition {
  return STATUS_MARKER_DEFINITIONS[status]
}

/**
 * Self-contained `divIcon` for an asset status (How step 2, DS-032). The glyph
 * is inline Lucide SVG markup, so it still renders even when CSS colors fail
 * to load, and no external marker image is requested. The accessible label is
 * applied to the marker element by the marker layer.
 */
export function createStatusMarkerIcon(
  status: AssetStatus,
  label: string,
): L.DivIcon {
  const definition = getStatusMarkerDefinition(status)
  const glyph = renderToStaticMarkup(
    createElement(definition.icon, { 'aria-hidden': true }),
  )
  const size: [number, number] = [MAP_MARKER_SIZE, MAP_MARKER_SIZE]
  const anchor: [number, number] = [MAP_MARKER_SIZE / 2, MAP_MARKER_SIZE / 2]

  return L.divIcon({
    className: `geo-map-marker ${definition.modifierClassName}`,
    html: `<span class="geo-map-marker__dot" data-status="${status}" data-marker-label="${escapeHtml(label)}">${glyph}</span>`,
    iconSize: size,
    iconAnchor: anchor,
  })
}

/**
 * Cluster `divIcon` with a readable count and localized accessible label. The
 * visible count is readable text and the label includes the count for screen
 * readers.
 */
export function createClusterIcon(count: number, label: string): L.DivIcon {
  const accessibleLabel = escapeHtml(label)
  const size: [number, number] = [MAP_CLUSTER_SIZE, MAP_CLUSTER_SIZE]
  const anchor: [number, number] = [MAP_CLUSTER_SIZE / 2, MAP_CLUSTER_SIZE / 2]

  return L.divIcon({
    className: 'geo-map-cluster',
    html: `<span class="geo-map-cluster__inner" role="img" aria-label="${accessibleLabel}" title="${accessibleLabel}"><span class="geo-map-cluster__count" aria-hidden="true">${count}</span></span>`,
    iconSize: size,
    iconAnchor: anchor,
  })
}
