# TDR-001: TypeScript across frontend and backend

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md)

## Context
GeoWathiq has a React SPA and a NestJS API built and maintained with AI assistance in one repository. The v1 prototype already uses TypeScript in both apps. A single strict typed language keeps the API boundary, validation rules, and domain vocabulary consistent and reduces regressions during the v2 correction cycle.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep strict TypeScript in both frontend and backend, generated/pinned lockfile | ✅ | ✅ |
| B | Keep TypeScript only in the existing code and allow JavaScript in new files |  | |
| C | Move to JavaScript in both apps |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Both `frontend/` and `backend/` remain strict TypeScript projects (`strict: true`, no implicit `any`), built on Node.js, with the compiler version pinned in the lockfile. API DTOs and shared domain terms stay aligned through the OpenAPI contract in [TDR-012](TDR-012-rest-api-openapi.md). No new JavaScript source files are introduced.

## Options considered
### Option A: Keep strict TypeScript in both frontend and backend, generated/pinned lockfile (recommended)
- Pros: Catches contract and validation mistakes at build time; reuses the existing v1 TypeScript code and tooling; works well with generated API clients.
- Cons: Adds a compile/type-check step and requires discipline around third-party types.
### Option B: Keep TypeScript only in the existing code and allow JavaScript in new files
- Pros: Lower migration effort for small edits.
- Cons: Mixed typing weakens the API boundary and hides mistakes; inconsistent conventions.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Move to JavaScript in both apps
- Pros: Fewer compiler settings.
- Cons: Discards healthy v1 typing, increases runtime errors, and conflicts with the reusable prototype.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: type safety and reuse of the v1 toolchain. Negative: type-check step in verification. Follow-ups: shared or generated API types from OpenAPI, enforced by ARCH verification.

## Verification
`tsc --noEmit` passes with strict mode in both `frontend/` and `backend/`, lint passes, and production builds succeed.

## Revisit when
Revisit if type-check time becomes a release bottleneck or the project migrates a major module to another language.

## v1 traceability
v1 TDR-001; Reuse the existing TypeScript setup.
