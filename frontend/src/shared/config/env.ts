const DEFAULT_API_BASE_URL = '/api/v1'
const DEFAULT_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const DEFAULT_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

function resolveOptional(value: string | undefined, fallback: string): string {
  const configured = value?.trim()
  return configured ? configured : fallback
}

/**
 * Public, non-secret runtime configuration (How step 6). Only the three
 * approved `VITE_*` values are read; backend secrets never reach the bundle.
 */
export interface AppConfig {
  readonly apiBaseUrl: string
  readonly tileUrl: string
  readonly tileAttribution: string
}

export const env: AppConfig = Object.freeze({
  apiBaseUrl: resolveOptional(
    import.meta.env.VITE_API_BASE_URL,
    DEFAULT_API_BASE_URL,
  ),
  tileUrl: resolveOptional(import.meta.env.VITE_TILE_URL, DEFAULT_TILE_URL),
  tileAttribution: resolveOptional(
    import.meta.env.VITE_TILE_ATTRIBUTION,
    DEFAULT_TILE_ATTRIBUTION,
  ),
})
