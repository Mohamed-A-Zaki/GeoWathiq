# TDR-005: Client-side UI state with Zustand

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [TDR-006](TDR-006-tanstack-query.md)

## Context
The frontend needs small client-side state for session/user display, language preference, and ephemeral UI state such as open filters or drawers, while server data is managed separately by TanStack Query.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep small focused Zustand stores for client/UI state only | ✅ | ✅ |
| B | Store all state, including server data, in Zustand |  | |
| C | Use React Context for all client state |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep Zustand for small client and UI stores only (session display, language preference, temporary UI state). Server data is never copied into Zustand as a cache; TanStack Query owns server state.

## Options considered
### Option A: Keep small focused Zustand stores for client/UI state only (recommended)
- Pros: Minimal boilerplate; clear separation from server state; reuses existing v1 stores.
- Cons: Two state tools exist, so boundaries must be documented.
### Option B: Store all state, including server data, in Zustand
- Pros: One tool for everything.
- Cons: Reimplements caching, retries, and invalidation; risks stale server data.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Use React Context for all client state
- Pros: No extra dependency.
- Cons: Frequent re-renders and verbose providers for shared UI state.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: predictable ownership of state. Negative: strict code-review boundary between client and server state. Follow-ups: architecture rule [ARCH-019](../ARCHITECTURE.md#arch-019)/[ARCH-032](../ARCHITECTURE.md#arch-032).

## Verification
Session and language state update correctly; server data is fetched and invalidated through TanStack Query, not duplicated in stores.

## Revisit when
Revisit if the number of stores grows large enough to justify consolidating state logic.

## v1 traceability
v1 TDR-005; Reuse.
