# TDR-001: Use TypeScript across frontend and backend

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** None

## Context
GeoWathiq has a React frontend and a NestJS backend built by the same team, expected to serve about 50 users and 10,000 assets. The user requires TypeScript in both projects. A single typed language reduces integration bugs across the API boundary and keeps shared domain concepts consistent.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
Both the frontend and the backend are written in TypeScript with strict type checking enabled. The runtime is Node.js on the backend; the frontend is compiled by Vite. The TypeScript version is the latest stable at project start, pinned in the lockfile.

## Options considered
### Option A: TypeScript everywhere (chosen)
- Pros: static type safety, better refactoring, shared types between frontend and backend, catches errors at build time.
- Cons: a build/type-check step, stricter discipline, some third-party typing gaps.
### Option B: JavaScript
- Pros: no build step for types, less setup.
- Cons: runtime type errors, no shared contracts; riskier for a 10,000-asset data-heavy app.
- Why not: contradicts the user's requirement and raises integration bugs.
### Option C: TypeScript on one side only
- Pros: partial benefit with less migration.
- Cons: inconsistent typing at the API boundary, confusing conventions.
- Why not: the user asked for TypeScript in both projects.

## Consequences
- Positive: typed API contracts and safer refactors.
- Negative / trade-offs we accept: added compile step and configuration overhead.
- Follow-ups: shared type definitions for API payloads (can be generated from OpenAPI, see [TDR-012](TDR-012-rest-api-openapi.md)).

## Verification
`tsc --noEmit` (or the project build) passes with `strict` enabled for both `frontend/` and `backend/`.

## Revisit when
Type-checking becomes a significant build-time bottleneck, or the team adopts a different language for a major module.
