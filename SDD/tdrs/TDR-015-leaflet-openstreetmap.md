# TDR-015: Interactive map with Leaflet and OpenStreetMap

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md)

## Context
The product needs an interactive map showing non-deleted assets by status, read-only details on selection, shared search/filter behavior, and pin-based location capture inside Saudi Arabia with no written address or geocoding. The frozen prototype already uses Leaflet with OpenStreetMap tiles.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep Leaflet + OpenStreetMap tiles with a configurable tile URL and no geocoding | ✅ | ✅ |
| B | Switch to a commercial map provider with hosted geocoding and requiring paid keys |  | |
| C | Build a static map without pan/zoom/pin interaction |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep Leaflet (via react-leaflet) with OpenStreetMap-compatible tiles, loaded through a configurable tile URL so a future KSA-hosted tile endpoint can be substituted. Use coordinates only: pin click/drag sets latitude/longitude inside the Saudi Arabia boundary; optional device geolocation is a convenience, not required; no reverse geocoding, address search, or external geocoding service. Use marker colors/icons plus the always-present status legend; add clustering suitable for 10,000 assets. Tiles and map content are not mirrored in RTL.

## Options considered
### Option A: Keep Leaflet + OpenStreetMap tiles with a configurable tile URL and no geocoding (recommended)
- Pros: Reuses healthy v1 map code; no paid keys; works locally; configurable for future hosting; meets coordinates-only rule.
- Cons: OSM tile availability/usage policy is an external dependency; map tiles require network access unless a tile server is provided.
### Option B: Switch to a commercial map provider with hosted geocoding and requiring paid keys
- Pros: Managed SLA and paid support.
- Cons: Paid commitment requires owner approval, conflicts with trial constraints, adds vendor lock-in and geocoding scope risk.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Build a static map without pan/zoom/pin interaction
- Pros: No tile dependency.
- Cons: Cannot satisfy interactive map and pin selection requirements.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: functional map and reuse. Negative: trial map depends on public tile access; document tile URL configuration and offline/alternative tile limits. Follow-ups: [TASK-017](../tasks/TASK-017-map-foundation-markers-clustering.md)/018/019 and documented test conditions including network assumptions.

## Verification
Map shows non-deleted assets with status legend and markers; selecting an asset shows read-only details; pin capture works inside Saudi Arabia bounds; nearby 10 m warning triggers correctly; map remains usable in Arabic RTL and English LTR.

## Revisit when
Revisit if KSA government hosting or network policy forbids public OSM tiles, or if tile licensing/availability changes.

## v1 traceability
v1 TDR-015; Reuse and adjust for 10 m same-category warning and configurable tiles.
