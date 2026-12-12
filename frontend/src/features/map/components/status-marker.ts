import {
  CircleCheck,
  CircleX,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import type { AssetStatusValue } from '@/shared/lib/asset-status'

export interface StatusMarkerStyle {
  icon: LucideIcon
  /** Tailwind background class for the legend dot. */
  markerClassName: string
  /** Modifier class consumed by the Leaflet marker CSS. */
  markerModifierClassName: string
}

/**
 * One mapping for the status legend and the Leaflet markers so their colors,
 * glyphs, and status text cannot drift apart (How step 3, DS-007, DS-016).
 */
export const STATUS_MARKER_STYLES: Record<AssetStatusValue, StatusMarkerStyle> =
  {
    good: {
      icon: CircleCheck,
      markerClassName: 'bg-[var(--color-map-marker-good)]',
      markerModifierClassName: 'geo-map-marker--good',
    },
    needs_maintenance: {
      icon: TriangleAlert,
      markerClassName: 'bg-[var(--color-map-marker-maintenance)]',
      markerModifierClassName: 'geo-map-marker--maintenance',
    },
    out_of_service: {
      icon: CircleX,
      markerClassName: 'bg-[var(--color-map-marker-out)]',
      markerModifierClassName: 'geo-map-marker--out',
    },
  }
