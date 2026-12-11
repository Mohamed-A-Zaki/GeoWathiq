# TDR-012: REST API with OpenAPI documentation

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md)

## Context
The React frontend consumes the NestJS backend over HTTP. The API must expose asset, category, account, map, and dashboard operations with predictable endpoints, and the team needs a documented contract. The app is a straightforward CRUD-style registry, not a graph of deeply nested relationships.

## Options offered and your choice
**Question:** What API style will the frontend use to talk to the NestJS backend?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | REST + OpenAPI | Yes | Yes |
| B | GraphQL |  |  |
| C | RPC / tRPC |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
The backend exposes a REST API over HTTP/JSON, documented with OpenAPI/Swagger generated from NestJS decorators. Endpoints are versioned under a URL prefix such as `/api/v1`. Input validation uses NestJS validation pipes (class-validator). Pagination is used for list endpoints such as asset search.

## Options considered
### Option A: REST + OpenAPI (chosen)
- Pros: simple and cacheable, broad tooling, generated client/types, easy to test with standard HTTP tools.
- Cons: possible over/under-fetching for composite screens; multiple calls for some views.
### Option B: GraphQL
- Pros: flexible client-driven queries, fewer round trips for nested data.
- Cons: more setup (schema, resolvers), caching and authorization complexity.
- Why not: the data needs are CRUD-shaped; GraphQL adds complexity without clear benefit.
### Option C: RPC / tRPC
- Pros: fast to wire end-to-end in TypeScript.
- Cons: tight coupling and less standard for a documented service API.
- Why not: OpenAPI/REST is more conventional and tool-friendly for this team.

## Consequences
- Positive: a clear, documented, testable contract; types can be generated for the frontend.
- Negative / trade-offs we accept: some screens may need multiple calls; API versioning discipline required.
- Follow-ups: endpoint list and payloads defined in `SDD/ARCHITECTURE.md` and reflected in the OpenAPI document.

## Verification
The running backend serves an OpenAPI document listing the endpoints, and a sample request returns the documented schema with validation errors for invalid input.

## Revisit when
Screens require deep, varied queries that REST cannot serve efficiently.
