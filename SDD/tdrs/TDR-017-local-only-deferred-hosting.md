# TDR-017: Runnable trial delivery without a production environment; future KSA hosting compatible

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-013](TDR-013-typeorm-migrations.md)

## Context
The business owner directed that the current trial deliver a runnable, testable application without requiring a production environment, while keeping future operation on government servers or suitable hosting inside Saudi Arabia possible, and without paid services or external hosting commitments without prior approval (BQ-018). The acceptance method requires a runnable app, actual tests, evidence, demo, and final approval, with no external staging environment or paper signatures required (BQ-020).

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Local runnable trial stack (app + PostgreSQL/PostGIS + uploads) with environment-based configuration and no paid hosting commitment; document a container-ready path for future KSA hosting | ✅ | ✅ |
| B | Provision a paid cloud environment now |  | |
| C | Defer all deployment instructions until after acceptance |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Deliver a runnable local trial stack runnable from documented commands using environment configuration (database URL, JWT/session secret, cookie settings, uploads directory, tile URL, log location/level). Provide documented setup and backup/restore procedures for PostgreSQL and uploads, and keep external services optional/configurable so production deployment inside Saudi Arabia remains possible. No paid service, domain, or cloud commitment is made. Container definitions or deployment manifests are optional if they do not block local delivery; the technical spec documents the trial runtime and known production gaps.

## Options considered
### Option A: Local runnable trial stack (app + PostgreSQL/PostGIS + uploads) with environment-based configuration and no paid hosting commitment; document a container-ready path for future KSA hosting (recommended)
- Pros: Meets trial and acceptance constraints; zero paid commitments; portable toward future KSA hosting; keeps security decisions explicit.
- Cons: Not a hardened production deployment; TLS, secrets management, backups scheduling, and operations remain future work.
### Option B: Provision a paid cloud environment now
- Pros: Closer to production operations.
- Cons: Unapproved cost and hosting assumptions; contradicts owner direction.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Defer all deployment instructions until after acceptance
- Pros: Less documentation now.
- Cons: Fails the requirement for clear operation/delivery documentation and makes future hosting harder.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: runnable, demonstrable trial within constraints. Negative: trial security hardening is limited to documented local controls (HTTPS handled by reverse proxy if available, secrets via env, restricted DB/files). Follow-ups: [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md)/[TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) document operations and future hosting considerations.

## Verification
A fresh machine following the operation guide starts the database, API, and frontend; seed/bootstrap works; app is usable through the documented local URL; backup/restore procedure reproduces the database and photos; no paid service is required.

## Revisit when
Revisit before production/pilot hosting when the owner selects KSA government servers or approved hosting, TLS, backup schedule, and operations ownership.

## v1 traceability
v1 TDR-017; Adjust (trial delivery + future KSA hosting requirement + docs).
