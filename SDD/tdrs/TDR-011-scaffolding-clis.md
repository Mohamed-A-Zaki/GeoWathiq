# TDR-011: Scaffolding with Vite and NestJS CLIs

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [TDR-002](TDR-002-react-vite-spa.md), [TDR-007](TDR-007-nestjs-v12.md)

## Context
The v1 codebase was created with the official Vite and NestJS generators. The v2 correction evolves the existing apps and does not require a new scaffold unless a new module is added.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep generated project conventions; use Vite/Nest CLI generators for any new module | ✅ | ✅ |
| B | Hand-write new modules without generators |  | |
| C | Re-scaffold both applications from scratch |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep the Vite and NestJS CLI conventions already present in the repository. New feature modules follow the existing generated structure (Nest module/controller/service; React feature folders); no full regeneration is performed during the correction.

## Options considered
### Option A: Keep generated project conventions; use Vite/Nest CLI generators for any new module (recommended)
- Pros: Consistent conventions and minimal churn; reuses working configuration.
- Cons: Generators may add boilerplate that must be cleaned up.
### Option B: Hand-write new modules without generators
- Pros: Full control.
- Cons: Risk of inconsistent structure and missed framework conventions.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Re-scaffold both applications from scratch
- Pros: Fresh templates.
- Cons: Throws away healthy v1 code and increases regression risk.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: continuity with minimal effort. Negative: generators must be used judiciously. Follow-ups: architecture conventions apply to generated code.

## Verification
New modules follow the documented anatomy; no unexplained scaffold files remain outside the architecture.

## Revisit when
Revisit if the project starts a new app or upgrades a major framework version.

## v1 traceability
v1 TDR-011; Reuse.
