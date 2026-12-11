# TDR-006: Server state and data fetching with TanStack Query

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md)

## Context
The app fetches and mutates server data (assets, categories, dashboard counts) over a REST API ([TDR-012](TDR-012-rest-api-openapi.md)). Caching, refetching, and keeping lists/map/dashboard in sync after mutations must be handled consistently.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
Server data is fetched and cached with TanStack Query. Queries fetch assets, categories, and dashboard data; mutations invalidate the affected query keys so lists, the map, and indicators refresh after changes.

## Options considered
### Option A: TanStack Query (chosen)
- Pros: built-in caching, background refetch, mutation/invalidation, loading and error states; clear separation from client state.
- Cons: one more concept to learn; requires careful query-key design.
### Option B: SWR
- Pros: small and simple.
- Cons: fewer built-in patterns for complex mutations and invalidation.
- Why not: TanStack Query covers the mutation/invalidation needs more completely.
### Option C: Redux Toolkit Query
- Pros: integrates with Redux.
- Cons: ties data fetching to Redux, which we are not adopting (see [TDR-005](TDR-005-zustand.md)).
- Why not: conflicts with the Zustand choice.

## Consequences
- Positive: predictable data freshness and cache invalidation across list, map, and dashboard.
- Negative / trade-offs we accept: query-key discipline and some learning curve.
- Follow-ups: query-key conventions documented in `SDD/ARCHITECTURE.md`.

## Verification
After creating/editing/deleting an asset (see [PRD-018](../prds/PRD-018-asset-deletion.md)), the asset list, map, and dashboard queries refetch and show updated data.

## Revisit when
Data-fetching needs (real-time updates, offline) outgrow query caching.
