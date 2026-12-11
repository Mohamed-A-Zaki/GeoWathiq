# TDR-005: Client state with Zustand

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-010](../prds/PRD-010-session-persistence-until-logout.md)

## Context
The frontend needs lightweight global state for concerns such as the signed-in user, the selected language ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)), and UI preferences. Server data is handled separately by TanStack Query ([TDR-006](TDR-006-tanstack-query.md)); this decision covers only client/UI state.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
Global client state is managed with Zustand stores, kept small and focused (for example an auth/session store and a UI/preferences store). Server-derived data is not duplicated into Zustand; it lives in TanStack Query.

## Options considered
### Option A: Zustand (chosen)
- Pros: minimal boilerplate, hooks-based, small bundle, easy to split into focused stores.
- Cons: smaller ecosystem and conventions than Redux; no built-in devtools by default (available as middleware).
### Option B: Redux Toolkit
- Pros: strong conventions, devtools, large ecosystem.
- Cons: more ceremony than needed for this app's modest global state.
- Why not: overkill for a small set of client concerns.
### Option C: React Context only
- Pros: no dependency.
- Cons: re-render and scaling issues for frequently changing state; less ergonomic for multiple stores.
- Why not: Zustand is a better fit for shared, updatable client state.

## Consequences
- Positive: simple, testable client state with minimal boilerplate.
- Negative / trade-offs we accept: the team must keep server data out of stores to avoid duplication.
- Follow-ups: store boundaries are described in `SDD/ARCHITECTURE.md`.

## Verification
Unit tests cover each store's actions; the language preference store persists and applies RTL/LTR as required by [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md).

## Revisit when
Client-state complexity grows beyond what a few focused stores can cleanly express.
