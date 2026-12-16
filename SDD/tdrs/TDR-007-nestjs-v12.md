# TDR-007: Backend on NestJS v12

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md)

## Context
The backend must enforce role permissions, validation, authentication, and business rules for accounts, categories, assets, map queries, and dashboard counts. The v1 prototype already has a NestJS v12 API with feature modules.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep NestJS v12 with feature modules, controllers, services, and guards | ✅ | ✅ |
| B | Replace with a lightweight Express application |  | |
| C | Replace with a different full framework such as Spring Boot |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep NestJS v12 on Node.js with feature modules matching the architecture domains (`auth`, `users`, `categories`, `assets`, `dashboard`, `storage`), controllers for HTTP boundaries, services for business rules, and guards/pipes for authentication and validation. Existing healthy backend modules are reused and adjusted only where v2 differs.

## Options considered
### Option A: Keep NestJS v12 with feature modules, controllers, services, and guards (recommended)
- Pros: Existing v1 implementation and structure are reusable; built-in DI, guards, validation pipes, and testing patterns.
- Cons: Framework overhead compared with minimal servers.
### Option B: Replace with a lightweight Express application
- Pros: Minimal and flexible.
- Cons: Requires rebuilding modules, guards, and conventions already healthy in v1.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Replace with a different full framework such as Spring Boot
- Pros: Strong enterprise ecosystem.
- Cons: Forced stack change and full rewrite with no product benefit.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: reuse of backend code and predictable module boundaries. Negative: framework conventions must be respected. Follow-ups: module structure in ARCHITECTURE.md.

## Verification
Backend starts with the feature modules, role guards reject unauthorized requests, and API and unit tests pass.

## Revisit when
Revisit if NestJS v12 cannot run on the target government hosting environment or lacks a required security patch.

## v1 traceability
v1 TDR-007; Reuse.
