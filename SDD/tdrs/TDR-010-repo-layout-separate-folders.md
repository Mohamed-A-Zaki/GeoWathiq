# TDR-010: Separate frontend and backend folders in one repository

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** None

## Context
The project has two applications (React SPA and NestJS API) plus the `SDD/` specs. The user requires a separate `frontend/` and `backend/` folder. The layout should be simple to run for a small team while keeping the two apps clearly separated.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
A single repository contains two top-level application folders, `frontend/` and `backend/`, alongside `SDD/`. Each app has its own dependencies, build, and scripts. There is no shared runtime package initially; shared API types are generated from the OpenAPI schema ([TDR-012](TDR-012-rest-api-openapi.md)).

## Options considered
### Option A: Two folders in one repository (chosen)
- Pros: simple to clone and run, atomic changes across frontend and backend, matches the user's requirement.
- Cons: no enforced shared-package tooling; each app manages its own config.
### Option B: Two separate repositories
- Pros: independent versioning and access control.
- Cons: coordination overhead and cross-repo changes for one feature.
- Why not: unnecessary for a single team and product.
### Option C: Monorepo tooling (Nx/Turborepo)
- Pros: caching, shared libraries, task orchestration.
- Cons: added tooling complexity for two small apps.
- Why not: overkill at this scale; can be adopted later.

## Consequences
- Positive: clear separation and straightforward local setup.
- Negative / trade-offs we accept: no shared package manager workspace by default; duplication of simple config.
- Follow-ups: exact folder tree, scripts, and dependency rules defined in `SDD/ARCHITECTURE.md`.

## Verification
From a clean clone, `frontend/` builds and `backend/` starts independently, and the frontend reaches the backend API in local development.

## Revisit when
Shared libraries or build caching become valuable enough to justify monorepo tooling.
