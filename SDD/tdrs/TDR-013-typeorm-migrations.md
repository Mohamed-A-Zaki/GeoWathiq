# TDR-013: Data modeling and migrations with TypeORM

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md), [PRD-017](../prds/PRD-017-asset-number-generation.md)

## Context
The backend must map relational entities (accounts, assets, categories) to PostgreSQL/PostGIS ([TDR-008](TDR-008-postgres-postgis.md)), enforce constraints, and evolve the schema over time. The framework is NestJS ([TDR-007](TDR-007-nestjs-v12.md)).

## Options offered and your choice
**Question:** How will the backend model data and run schema migrations against Postgres/PostGIS?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | TypeORM + migrations | Yes | Yes |
| B | Prisma + migrations |  |  |
| C | Drizzle + migrations |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
The backend uses TypeORM entities with explicit migrations for schema changes. PostGIS geometry columns and proximity queries use raw SQL or TypeORM query builders where the ORM does not express them directly. Entities and migrations live in the backend data layer.

## Options considered
### Option A: TypeORM + migrations (chosen)
- Pros: first-class NestJS integration, supports raw SQL for PostGIS, migration workflow included, repository pattern fits module structure.
- Cons: typing/relations can be verbose; raw SQL needed for geospatial features.
### Option B: Prisma + migrations
- Pros: excellent developer experience and typed client.
- Cons: weaker native support for PostGIS geometry; geospatial work would be mostly raw SQL.
- Why not: PostGIS is central to the map/proximity requirements.
### Option C: Drizzle + migrations
- Pros: lightweight, SQL-like, good typing.
- Cons: smaller NestJS ecosystem and fewer established patterns for this team.
- Why not: TypeORM has more direct fit with NestJS.

## Consequences
- Positive: schema changes are versioned and reproducible; geospatial queries are possible.
- Negative / trade-offs we accept: some geospatial logic bypasses the ORM; entity definitions need care.
- Follow-ups: entity list, relationships, and indexes designed in `SDD/DATABASE.md`.

## Verification
Running migrations from an empty database produces the full schema, and a proximity query ([PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md)) returns the expected assets.

## Revisit when
TypeORM limitations (especially geospatial) cause significant workarounds or the team standardizes on another ORM.
