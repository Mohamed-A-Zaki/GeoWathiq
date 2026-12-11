# TDR-015: Interactive map with Leaflet and OpenStreetMap

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-027](../prds/PRD-027-map-location-capture.md), [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md)

## Context
The system needs an interactive map to place an asset pin, display all assets distinguished by status, show details, filter, and support a 50 m proximity warning. It targets Saudi Arabia and about 10,000 assets. The deployment is currently local/internal.

## Options offered and your choice
**Question:** Which mapping library/tiles will power the interactive map?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Leaflet + OpenStreetMap | Yes | Yes |
| B | Mapbox GL |  |  |
| C | Google Maps |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
The frontend uses Leaflet (via a React binding such as react-leaflet) with OpenStreetMap raster tiles for the interactive map. Markers render assets by status; the pin-capture interaction uses Leaflet's map events. No paid map account is required for the base setup.

## Options considered
### Option A: Leaflet + OpenStreetMap (chosen)
- Pros: free, open-source, lightweight, no API key, easy markers/pins, covers KSA, good for 10,000 markers with clustering.
- Cons: raster tiles are less polished than vector maps; OSM tile usage policy must be respected (self-host tiles later if needed).
### Option B: Mapbox GL
- Pros: polished vector maps, good performance.
- Cons: requires an account token and has paid tiers beyond free usage.
- Why not: unnecessary cost/setup for an internal local deployment.
### Option C: Google Maps
- Pros: familiar, accurate in KSA.
- Cons: billing and API key required; terms and cost.
- Why not: cost and dependency not needed now.

## Consequences
- Positive: zero map licensing cost and no key management.
- Negative / trade-offs we accept: marker clustering needed for 10,000 assets; tile styling is limited compared to vector providers.
- Follow-ups: marker clustering and status styling defined in the design system and frontend implementation.

## Verification
A map renders in the app, an admin can place a pin ([PRD-027](../prds/PRD-027-map-location-capture.md)), assets appear with status-distinct markers ([PRD-024](../prds/PRD-024-map-assets-by-status.md)), and filtering hides/shows markers ([PRD-026](../prds/PRD-026-map-search-and-filtering.md)).

## Revisit when
Tile quality, offline tiles, or advanced vector styling are required, or OSM tile usage limits become an issue.
