# Features

The feature map for the v2 baseline. All 38 business questions are answered, 43 current PRDs are approved, the business owner approved the [Business Analysis stage](../BUSINESS-ANALYSIS.md) on 2026-12-16, and the client / business owner approved the [Product Design stage](../product-design/README.md) and all 39 design-system decisions on 2026-12-16 ([approval record](../open-questions/APPROVALS-2026-12-16.md)); the technical owner approved Engineering Planning & Technical Specifications the same day. All related technical, data, design-system, and architecture decisions are `Approved`, so features are `Planning`. All 27 tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-001](../tasks/TASK-001-backend-app-foundation-and-security.md) and [TASK-003](../tasks/TASK-003-frontend-platform-foundation.md) are `Ready` and the other 25 tasks are `Blocked` until their dependencies are `Done`. Features remain `Planning`; advancing them to `Building` is the next stage decision and has not been made.

| ID | Feature | Status | Depends on | Summary |
|---|---|---|---|---|
| [FEAT-001](FEAT-001-foundation-access.md) | Foundation access | Planning | None | Roles, account management without email, username sign-in, sessions, bilingual responsive shell, supported browsers, security baseline. |
| [FEAT-002](FEAT-002-asset-registry.md) | Asset registry | Planning | [FEAT-001](FEAT-001-foundation-access.md) | Asset and category management, required fields and limits, statuses with default and free changes, location capture, nearby-asset warning, soft delete and retention, search/filter. |
| [FEAT-003](FEAT-003-geo-map.md) | Interactive map | Planning | [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md) | Map display of non-deleted assets by status, read-only details, and the shared search/filter rules. |
| [FEAT-004](FEAT-004-dashboard.md) | Dashboard | Planning | [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md) | Indicators for total assets and counts by category and status, visible to both roles, dashboard as landing and home. |

Statuses and gates: see the stage table in `references/feature-template.md` of the prd-writer skill, or `spec-driven-development/references/steps.md`.
