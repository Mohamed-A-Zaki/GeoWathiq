# TDR-006: Server state with TanStack Query

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)

## Context
Assets, categories, accounts, map data, and dashboard counts are server state shared across screens. Search, filters, pagination, and mutations need caching, loading/error states, and cache invalidation.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | TanStack Query for queries, mutations, and cache invalidation | ✅ | ✅ |
| B | Manual fetch calls with local component state |  | |
| C | A global client store for all API responses |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep TanStack Query as the server-state layer, with query keys per feature and explicit invalidation after create, edit, status, photo, soft delete, account, category, and password-reset mutations. The dashboard, list, map, and account/category lists reuse query caches where appropriate.

## Options considered
### Option A: TanStack Query for queries, mutations, and cache invalidation (recommended)
- Pros: Built-in caching, retries, deduplication, and loading/error states; reuses v1 hooks.
- Cons: Query key conventions must stay disciplined.
### Option B: Manual fetch calls with local component state
- Pros: No abstraction.
- Cons: Duplicated loading/error code and inconsistent refresh after mutations.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: A global client store for all API responses
- Pros: Single store.
- Cons: Reinvents asynchronous server state and risks stale UI data.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: consistent data freshness and fewer duplicated requests. Negative: query invalidation must be kept correct. Follow-ups: mutation invalidation tests.

## Verification
Mutations refresh affected list, map, and dashboard queries; loading and error states display correctly; no stale data remains after save or delete.

## Revisit when
Revisit if a WebSocket/real-time requirement changes server data delivery.

## v1 traceability
v1 TDR-006; Reuse.
