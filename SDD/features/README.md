# Features

The feature map for the v2 baseline. All 38 business questions are answered and all 42 current PRDs are approved; the features remain `Specifying` until the business owner approves the [Business Analysis stage](../BUSINESS-ANALYSIS.md), after which Product Design may start.

| ID | Feature | Status | Depends on | Summary |
|---|---|---|---|---|
| [FEAT-001](FEAT-001-foundation-access.md) | Foundation access | Specifying | None | Roles, account management without email, username sign-in, sessions, bilingual responsive shell, supported browsers, security baseline. |
| [FEAT-002](FEAT-002-asset-registry.md) | Asset registry | Specifying | [FEAT-001](FEAT-001-foundation-access.md) | Asset and category management, required fields and limits, statuses with default and free changes, location capture, nearby-asset warning, soft delete and retention, search/filter. |
| [FEAT-003](FEAT-003-geo-map.md) | Interactive map | Specifying | [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md) | Map display of non-deleted assets by status, read-only details, and the shared search/filter rules. |
| [FEAT-004](FEAT-004-dashboard.md) | Dashboard | Specifying | [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md) | Indicators for total assets and counts by category and status, visible to both roles, dashboard as landing and home. |

Statuses and gates: see the stage table in `references/feature-template.md` of the prd-writer skill, or `spec-driven-development/references/steps.md`.
