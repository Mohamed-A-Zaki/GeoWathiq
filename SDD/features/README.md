# Features

The feature map for the v2 baseline. All 38 business questions are answered, all 42 current PRDs are approved, and the business owner approved the [Business Analysis stage](../BUSINESS-ANALYSIS.md) on 2026-12-16 ([approval record](../open-questions/APPROVALS-2026-12-16.md)). Product Design is now an independent stage and engineering studies run in parallel with visual review; features are `Designing` while related technical, data, design-system, and architecture decisions are submitted as `Not approved` pending written technical approval.

| ID | Feature | Status | Depends on | Summary |
|---|---|---|---|---|
| [FEAT-001](FEAT-001-foundation-access.md) | Foundation access | Designing | None | Roles, account management without email, username sign-in, sessions, bilingual responsive shell, supported browsers, security baseline. |
| [FEAT-002](FEAT-002-asset-registry.md) | Asset registry | Designing | [FEAT-001](FEAT-001-foundation-access.md) | Asset and category management, required fields and limits, statuses with default and free changes, location capture, nearby-asset warning, soft delete and retention, search/filter. |
| [FEAT-003](FEAT-003-geo-map.md) | Interactive map | Designing | [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md) | Map display of non-deleted assets by status, read-only details, and the shared search/filter rules. |
| [FEAT-004](FEAT-004-dashboard.md) | Dashboard | Designing | [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md) | Indicators for total assets and counts by category and status, visible to both roles, dashboard as landing and home. |

Statuses and gates: see the stage table in `references/feature-template.md` of the prd-writer skill, or `spec-driven-development/references/steps.md`.
