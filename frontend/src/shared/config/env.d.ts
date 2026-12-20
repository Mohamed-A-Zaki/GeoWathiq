/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the GeoWathiq REST API, including the `/api/v1` prefix. */
  readonly VITE_API_BASE_URL?: string
  /** Raster tile template URL for Leaflet ({z}/{x}/{y}). */
  readonly VITE_TILE_URL?: string
  /** Attribution HTML shown on the map for the configured tiles. */
  readonly VITE_TILE_ATTRIBUTION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
