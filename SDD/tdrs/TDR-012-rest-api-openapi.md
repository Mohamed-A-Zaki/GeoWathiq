# TDR-012: REST API with OpenAPI documentation

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md)

## Context
The frontend, browser tests, and future maintainers need a stable, documented contract for accounts, categories, assets, map queries, dashboard counts, and photo uploads. The v1 prototype already exposes versioned REST JSON endpoints and Swagger/OpenAPI documentation.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | REST/JSON endpoints under `/api/v1`, documented with OpenAPI/Swagger and validated DTOs | ✅ | ✅ |
| B | GraphQL API |  | |
| C | REST without a machine-readable contract |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep a versioned REST/JSON API under `/api/v1`, documented with OpenAPI and class-validator DTOs. Every endpoint enforces authentication, role authorization, input validation, and consistent error shapes. Pagination is 10 rows by default per [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md); errors identify invalid fields without leaking credentials or internal stack traces.

## Options considered
### Option A: REST/JSON endpoints under `/api/v1`, documented with OpenAPI/Swagger and validated DTOs (recommended)
- Pros: Reuses v1 endpoints and OpenAPI setup; simple to test with Supertest/Playwright; clear contracts for AI-assisted work.
- Cons: REST resource design must be kept consistent.
### Option B: GraphQL API
- Pros: Flexible queries.
- Cons: Adds a new query language and tooling; no requirement justifies the rewrite.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: REST without a machine-readable contract
- Pros: Fast to write.
- Cons: Contract drift, harder integration tests, and weaker documentation.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: documented contract and reusable endpoints. Negative: DTO and OpenAPI updates must accompany each endpoint change. Follow-ups: endpoint list in PROJECT-TECHNICAL-SPEC and feature specs.

## Verification
OpenAPI document builds, `/api/v1` endpoints match the contract, validation errors use the documented shape, and unauthenticated/unauthorized requests return 401/403.

## Revisit when
Revisit if clients require aggregated queries that REST cannot express efficiently.

## v1 traceability
v1 TDR-012; Reuse and adjust endpoints for v2 (separate password reset, no email, soft delete, 10 rows).
