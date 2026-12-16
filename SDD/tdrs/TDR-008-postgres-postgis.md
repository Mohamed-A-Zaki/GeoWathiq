# TDR-008: PostgreSQL with PostGIS

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md)

## Context
Assets have a required geographic point and the product needs an exact 10-metre same-category proximity warning, map display, filtering, uniqueness constraints, and aggregate dashboard counts at an initial volume of 10,000 assets. The v1 prototype already uses PostgreSQL with PostGIS.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep PostgreSQL with PostGIS, geography point, and GiST/spatial indexes | ✅ | ✅ |
| B | Keep PostgreSQL and compute distances in application code |  | |
| C | Use a document store such as MongoDB |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep PostgreSQL with the PostGIS extension enabled. Store asset location as `geography(Point,4326)` with a GiST index, perform proximity checks with `ST_DWithin(location, :point, 10)` and the same-category filter, and keep relational constraints for uniqueness and referential integrity. Aggregate dashboard queries run in PostgreSQL.

## Options considered
### Option A: Keep PostgreSQL with PostGIS, geography point, and GiST/spatial indexes (recommended)
- Pros: Accurate metre-based proximity at database level, spatial index for 10,000+ assets, reuses v1 schema patterns, strong constraints.
- Cons: Requires PostGIS extension availability in local and future hosting.
### Option B: Keep PostgreSQL and compute distances in application code
- Pros: Simpler database extension requirements.
- Cons: Slow full scans or complex bounding logic; easy to get distances wrong.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Use a document store such as MongoDB
- Pros: Flexible documents.
- Cons: Loses relational constraints, transactions, and spatial maturity already present in v1.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: exact 10 m checks and performant spatial queries. Negative: deployment must provide PostGIS. Follow-ups: backup and restore must include the database and extensions; document installation for local trial.

## Verification
Migrations enable PostGIS; a same-category asset at 10 m is found and at 11 m is not; map bounds and dashboard queries meet documented performance test conditions.

## Revisit when
Revisit if future hosting cannot provide PostgreSQL/PostGIS or volume grows beyond the documented performance assumptions.

## v1 traceability
v1 TDR-008; Reuse with 50 m updated to 10 m same-category.
