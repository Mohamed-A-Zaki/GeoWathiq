# TDR-017: Local-only runtime for now (production hosting deferred)

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** None

## Context
GeoWathiq is an internal government system for Saudi Arabia (about 50 users, 10,000 assets). The user stated the project should run locally for now and did not select a production hosting target.

## Options offered and your choice
**Question:** Where will GeoWathiq be hosted/deployed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | On-prem / Docker Compose | Yes |  |
| B | Managed cloud |  |  |
| C | Not decided yet |  | Yes (user chose "local only for now") |

**Outcome:** Approved: local-only for now (option C interpreted as "defer production hosting; run locally").

## Decision
For now the system runs in local development environments only (frontend dev server + backend + local Postgres/PostGIS). Production hosting and deployment topology are deferred until the deployment target is confirmed.

## Options considered
### Option A: On-prem / Docker Compose
- Pros: fits an internal government data center, keeps data on-prem.
- Cons: requires server ops and a deployment setup.
- Why not: not chosen now; remains a likely future option.
### Option B: Managed cloud
- Pros: less ops.
- Cons: data residency and procurement considerations for a government entity.
- Why not: not chosen now.
### Option C: Local only for now (chosen for now)
- Pros: fastest path to build and demo; no hosting decisions blocking development.
- Cons: no production-ready deployment yet.

## Consequences
- Positive: development can proceed without hosting dependencies.
- Negative / trade-offs we accept: no production environment, TLS, or backup policy yet.
- Follow-ups: production hosting is recorded as Deferred in the README.

## Verification
The app runs locally end-to-end (frontend, backend, Postgres/PostGIS) following the setup steps.

## Revisit when
The system is ready for pilot or production, or a hosting environment is provided.
