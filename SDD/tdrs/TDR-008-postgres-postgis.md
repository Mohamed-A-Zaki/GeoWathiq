# TDR-008: PostgreSQL with PostGIS

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md)

## Context
Assets are structured records with relationships (categories, accounts) and every asset has a geographic location ([PRD-021](../prds/PRD-021-asset-location-requirement.md)). The map and the nearby-duplicate check ([PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md), within 50 metres) need proximity queries. The user chose PostgreSQL with PostGIS.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
Persistent data is stored in PostgreSQL, with the PostGIS extension enabled for geographic data. Asset locations are stored as PostGIS geometry points (a geographic coordinate reference system), enabling efficient distance/proximity queries. PostgreSQL is the latest stable major at project start, pinned in the deployment configuration.

## Options considered
### Option A: PostgreSQL + PostGIS (chosen)
- Pros: relational integrity for structured asset data, mature geospatial functions for the 50 m proximity check, one database for both concerns.
- Cons: PostGIS adds operational knowledge; geospatial indexes and CRS must be handled correctly.
### Option B: PostgreSQL without PostGIS
- Pros: simpler setup.
- Cons: proximity queries would be hand-rolled with math and no geospatial indexing.
- Why not: the map/proximity requirements justify PostGIS.
### Option C: A document database (e.g. MongoDB)
- Pros: flexible schema.
- Cons: weaker relational integrity; geospatial support exists but the data is clearly relational.
- Why not: categories, accounts, and assets are relational with clear constraints.

## Consequences
- Positive: strong integrity plus real geospatial querying for the map and duplicate warning.
- Negative / trade-offs we accept: PostGIS knowledge required; backup/restore must include the extension.
- Follow-ups: schema, CRS, and spatial indexes designed in `SDD/DATABASE.md`.

## Verification
A proximity query returns existing assets within 50 metres of a given point, and assets outside that radius are excluded, as required by [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md).

## Revisit when
Data volume or geospatial query patterns outgrow a single Postgres instance, or a dedicated spatial store is justified.
