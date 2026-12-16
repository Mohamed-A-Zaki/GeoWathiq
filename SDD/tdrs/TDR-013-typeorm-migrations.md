# TDR-013: Data modeling and migrations with TypeORM

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-017](../prds/PRD-017-asset-number-generation.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-008](TDR-008-postgres-postgis.md)

## Context
The database schema contains accounts, categories, assets with PostGIS geography, photo references, soft-delete timestamps, and sequence-based asset numbers. The v1 prototype uses TypeORM entities and migrations.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep TypeORM entities and versioned migrations, with raw SQL for PostGIS/trigram specifics | ✅ | ✅ |
| B | Replace with raw SQL only |  | |
| C | Use a different ORM |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep TypeORM entities and versioned migrations. PostgreSQL enums, PostGIS geography with GiST indexes, trigram indexes, functional unique indexes (`lower(username)`, `lower(name_en)`), and sequence defaults are expressed in migrations; PostGIS/trigram queries use typed repositories or parameterized SQL. Seeds run through a documented, idempotent seed command.

## Options considered
### Option A: Keep TypeORM entities and versioned migrations, with raw SQL for PostGIS/trigram specifics (recommended)
- Pros: Reuses v1 entities and migration pipeline; easy entity mapping with raw SQL where spatial features need it.
- Cons: ORM migrations require review for SQL-level constraints.
### Option B: Replace with raw SQL only
- Pros: Full SQL control.
- Cons: Loses v1 repository structure and increases boilerplate.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Use a different ORM
- Pros: Different abstraction.
- Cons: Rewrite with no product benefit.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: schema history and repeatable setup for the trial. Negative: migrations must be tested against a fresh database. Follow-ups: DB decisions in DATABASE.md and seed task [TASK-010](../tasks/TASK-010-bootstrap-and-demo-seeds.md).

## Verification
Migrations run from an empty database to the latest schema, are idempotent on rerun, and rollback/forward steps are documented as applicable.

## Revisit when
Revisit if migrations become unsafe or the ORM blocks a required PostGIS feature.

## v1 traceability
v1 TDR-013; Reuse and adjust schema for soft delete, username, category bilingual names, optional photo.
