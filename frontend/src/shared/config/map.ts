import { KSA_BOUNDARY_BOUNDS } from '@/shared/validation/ksa-bounds'

/** Mutable tuple pair accepted by Leaflet for the initial map view. */
export type MapBounds = [[number, number], [number, number]]

/**
 * Initial map bounds: the approved Saudi Arabia bounding envelope from shared
 * validation (TASK-017 How step 1, PRD-024). Mutable tuples keep the value
 * assignable to Leaflet's `LatLngBoundsExpression`.
 */
export const KSA_INITIAL_BOUNDS: MapBounds = [
  [KSA_BOUNDARY_BOUNDS.minLatitude, KSA_BOUNDARY_BOUNDS.minLongitude],
  [KSA_BOUNDARY_BOUNDS.maxLatitude, KSA_BOUNDARY_BOUNDS.maxLongitude],
]

/** Validated public map tile configuration (non-secret, build-time Vite env). */
export interface MapConfig {
  readonly tileUrl: string
  readonly tileAttribution: string
}

/** Raw values accepted by the pure map configuration validator. */
export interface MapConfigInput {
  readonly tileUrl?: string
  readonly tileAttribution?: string
}

/**
 * Startup configuration error. Messages name the missing variable and never
 * include configured values.
 */
export class MapConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MapConfigError'
  }
}

/**
 * Validates the configured tile values. `VITE_TILE_URL` is required so the map
 * never falls back to a hard-coded tile host; attribution is optional and
 * defaults to an empty string when omitted.
 */
export function resolveMapConfig(input: MapConfigInput): MapConfig {
  const tileUrl = input.tileUrl?.trim() ?? ''

  if (!tileUrl) {
    throw new MapConfigError(
      'Map configuration error: VITE_TILE_URL is required. Set VITE_TILE_URL to the configured tile URL template before loading the map.',
    )
  }

  return Object.freeze({
    tileUrl,
    tileAttribution: input.tileAttribution?.trim() ?? '',
  })
}

/**
 * Loads the map tile configuration from the approved public Vite variables.
 * No tile host is embedded here; a missing `VITE_TILE_URL` throws a clear
 * non-secret startup error instead of requesting a fallback host.
 */
export function loadMapConfig(): MapConfig {
  return resolveMapConfig({
    tileUrl: import.meta.env.VITE_TILE_URL,
    tileAttribution: import.meta.env.VITE_TILE_ATTRIBUTION,
  })
}
