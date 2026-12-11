# TDR-011: Scaffold projects with the official Vite and NestJS CLIs

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [TDR-002](TDR-002-react-vite-spa.md), [TDR-007](TDR-007-nestjs-v12.md)

## Context
The user asked to scaffold the frontend with the Vite CLI and the backend with the NestJS CLI. Using the official generators gives a canonical, current project structure that the team maintains.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
The frontend is scaffolded with the official Vite generator (React + TypeScript) and the backend with the official NestJS CLI (`nest new`). Generated defaults are then adjusted to add Tailwind, shadcn/ui, and the project's folder conventions.

## Options considered
### Option A: Official Vite and NestJS CLIs (chosen)
- Pros: canonical structure, current defaults, less hand-written boilerplate, matches the user's instruction.
- Cons: generated defaults must be customized; CLI versions can change over time.
### Option B: Hand-built project structure
- Pros: full control from the start.
- Cons: error-prone boilerplate and divergence from community conventions.
- Why not: slower with no benefit.
### Option C: A custom starter template
- Pros: pre-configured.
- Cons: unknown provenance and maintenance; may lag behind current versions.
- Why not: the official CLIs are more trustworthy and current.

## Consequences
- Positive: standard, recognizable project skeletons for both apps.
- Negative / trade-offs we accept: a customization pass after generation.
- Follow-ups: final structure documented in `SDD/ARCHITECTURE.md`.

## Verification
Both generated projects build and run with their documented CLI commands before feature code is added.

## Revisit when
The CLIs' generated structure diverges significantly from what the team needs.
