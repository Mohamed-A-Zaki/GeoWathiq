# TDR-002: Frontend is a React SPA built with Vite

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)

## Context
The product is an internal web application ([PRD-005](../prds/PRD-005-responsive-web-access.md)) with an Arabic-first, switchable-language interface ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)). It is not a public marketing site, so search-engine rendering is not a concern, and a fast, simple development experience matters more.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
The frontend is a single-page application (SPA) built with React and bundled by Vite, using client-side routing. React and Vite use the latest stable versions at project start, pinned in the lockfile.

## Options considered
### Option A: React + Vite SPA (chosen)
- Pros: fast dev server and builds, wide ecosystem, simple static deployment, matches the user's stated stack.
- Cons: no server-side rendering; the initial bundle must be kept reasonable.
### Option B: Next.js (SSR/SSG)
- Pros: server rendering, built-in routing.
- Cons: a server runtime and complexity not needed for an internal authenticated app.
- Why not: adds operational overhead without a requirement.
### Option C: Vue or another framework
- Pros: viable alternative with good DX.
- Cons: diverges from the user's chosen React ecosystem and team expectation.
- Why not: the user chose React + Vite.

## Consequences
- Positive: simple build output that can be served statically behind the backend/on-prem server.
- Negative / trade-offs we accept: no SSR benefits; route-level code splitting is needed to control bundle size.
- Follow-ups: routing and layout conventions are defined in `SDD/ARCHITECTURE.md`.

## Verification
`vite build` produces a deployable bundle and `vite preview` serves the app; routes render on reload under the dev server.

## Revisit when
A need for server-rendered pages or public SEO emerges.
