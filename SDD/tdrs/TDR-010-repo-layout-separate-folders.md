# TDR-010: Separate frontend and backend folders in one repository

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [TDR-002](TDR-002-react-vite-spa.md), [TDR-007](TDR-007-nestjs-v12.md)

## Context
The frozen prototype already keeps the React frontend, NestJS backend, browser tests, and SDD specs in one repository at the project root. The v2 correction should reuse that layout rather than start a new repository.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | One repository with `frontend/`, `backend/`, `e2e/`, and `SDD/` at the root | ✅ | ✅ |
| B | Split frontend and backend into separate repositories |  | |
| C | Monorepo workspace packages under `packages/` |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep one repository with `frontend/`, `backend/`, `e2e/`, and `SDD/` at the project root and shared root tooling. Application code stays outside `SDD/`; the architecture file maps every path.

## Options considered
### Option A: One repository with `frontend/`, `backend/`, `e2e/`, and `SDD/` at the root (recommended)
- Pros: Matches the existing v1 layout and demo scripts; atomic changes across API and UI; simplest local trial delivery.
- Cons: Requires clear folder boundaries enforced by architecture rules.
### Option B: Split frontend and backend into separate repositories
- Pros: Independent release cycles.
- Cons: Heavier coordination, cross-repo contract drift, and no benefit for one small team and trial delivery.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Monorepo workspace packages under `packages/`
- Pros: Explicit workspace package boundaries.
- Cons: Unnecessary restructuring of a healthy v1 layout.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: reuse without moving healthy code. Negative: root scripts must coordinate both apps. Follow-ups: architecture enforcement and lint boundaries.

## Verification
Root commands build, lint, and test both apps; all source files reside in the documented folders.

## Revisit when
Revisit if the frontend or backend needs an independent release cadence or separate deployment ownership.

## v1 traceability
v1 TDR-010; Reuse.
