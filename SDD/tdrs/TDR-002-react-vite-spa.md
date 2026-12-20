# TDR-002: React SPA built with Vite

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-041](../prds/PRD-041-supported-browsers.md)

## Context
The product is a bilingual, responsive web application with an asset registry, an interactive map, a dashboard, and account administration. The frozen v1 prototype already implements the frontend as a React single-page application bundled by Vite.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | React + Vite SPA with client-side routing and lazy-loaded feature routes | ✅ | ✅ |
| B | Server-rendered application such as Next.js |  | |
| C | Multi-page server-rendered application |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep the React single-page application bundled by Vite, with client-side routing, lazy-loaded feature pages, and static assets served independently from the API under the same origin in the trial deployment. No server-rendering framework is introduced.

## Options considered
### Option A: React + Vite SPA with client-side routing and lazy-loaded feature routes (recommended)
- Pros: Reuses the healthy v1 frontend structure and fast Vite tooling; simple local trial delivery; excellent fit for a map-heavy internal app.
- Cons: Initial JavaScript bundle must be kept small; SEO is irrelevant for an authenticated internal app.
### Option B: Server-rendered application such as Next.js
- Pros: Server rendering and integrated routing.
- Cons: Unnecessary complexity and a stack change; would discard working v1 frontend work.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Multi-page server-rendered application
- Pros: Simple page-per-request model.
- Cons: Poor fit for the interactive map and dashboard; duplicates layout and state handling.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: reuse of the v1 build and component model. Negative: bundle discipline and browser caching required. Follow-ups: route-level code splitting and measured page-load conditions in [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md).

## Verification
The production build serves the SPA, deep links resolve, and the initial route renders in current stable Chrome, Edge, Firefox, and Safari.

## Revisit when
Revisit if public SEO or server-side rendering becomes a requirement, or if the SPA bundle cannot meet the page-load target.

## v1 traceability
v1 TDR-002; Reuse.
