import L from 'leaflet'
import 'leaflet.markercluster'
import '../styles/map.css'

/** Mirrors the `--map-marker-size` token (DS-032) for Leaflet's pixel API. */
export const MAP_MARKER_SIZE = 28

/** Cluster icon size in CSS pixels; matches the marker cluster stylesheet. */
export const MAP_CLUSTER_SIZE = 40

/**
 * Single Leaflet entry point for the map feature. Importing Leaflet here
 * guarantees the marker-cluster plugin is registered before any map is built,
 * and the single stylesheet import keeps Leaflet's CSS scoped to
 * `features/map/styles/map.css` (How steps 2-4).
 */
export { L }
