# TDR-021: Linting and formatting with ESLint and Prettier

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [TDR-001](TDR-001-typescript.md)

## Context
Two TypeScript codebases (frontend and backend) need consistent formatting and basic static checks to keep the code readable and catch common mistakes.

## Options offered and your choice
Assumed default, confirmed by the user in the summary.

## Decision
ESLint enforces lint rules and Prettier enforces formatting in both `frontend/` and `backend/`. Type checking (`tsc --noEmit`) is run as a separate check. Config is kept close to the ecosystem defaults produced by the scaffolding CLIs.

## Options considered
### Option A: ESLint + Prettier (chosen)
- Pros: standard, well-supported, integrates with editors and CI.
- Cons: some configuration overlap to manage.
### Option B: Biome (lint + format)
- Pros: single fast tool.
- Cons: less established in NestJS/React templates; may need more custom config.
- Why not: ESLint/Prettier match the CLI defaults and ecosystem.
### Option C: No enforced lint/format
- Pros: no setup.
- Cons: inconsistent style and avoidable bugs.
- Why not: low cost to adopt, clear benefit.

## Consequences
- Positive: consistent code style and early static feedback.
- Negative / trade-offs we accept: minor config maintenance.
- Follow-ups: lint/format scripts added to each package.

## Verification
`npm run lint` and `npm run format:check` (or equivalents) pass in both apps; typecheck passes.

## Revisit when
The team adopts a different standard toolchain (e.g. Biome) across both apps.
