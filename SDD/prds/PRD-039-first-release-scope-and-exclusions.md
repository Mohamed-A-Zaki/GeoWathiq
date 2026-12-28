# PRD-039: First-release scope and exclusions

- **Status:** Superseded by [PRD-071](PRD-071-first-release-scope-after-ui-ux-enhancement.md)
- **Date:** 2026-12-15
- **Updated:** 2026-12-27 (superseded by [PRD-071](PRD-071-first-release-scope-after-ui-ux-enhancement.md); the dashboard-filters exclusion was replaced by the approved dashboard filters in [PRD-068](PRD-068-dashboard-category-status-date-filters.md))
- **Baseline:** v2 (superseded by [PRD-071](PRD-071-first-release-scope-after-ui-ux-enhancement.md); kept for traceability)
- **Feature:** None (project-wide)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-029](PRD-029-dashboard-indicators.md), [PRD-044](PRD-044-business-audit-and-technical-logging.md)

## Context
The business brief describes assets, categories, the map, the dashboard, and two user roles. Several questions asked whether the first release should add functions outside the brief: import, export, SSO or Nafath, an email field, and extra scope. On 2026-12-16 the owner confirmed that the first release is limited to the brief and the approved decisions, with no additional mandatory functions (BQ-001), no import (BQ-002), local accounts only (BQ-006), no export (BQ-021), and no email field (BQ-037).

## Options offered and your choice
**Question (BQ-001):** Is the first release limited to the four areas in the business brief, or does it include additional areas?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Limited to the brief: assets, categories, map, dashboard, plus sign-in and roles | ✅ | ✅ |
| B | Brief plus Excel export of assets and the dashboard | | |
| C | Brief plus Excel export and import of existing assets | | |
| D | Other (write it) | | |
| E | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16, with the related no-import, no-SSO/Nafath, no-export, and no-email answers in the same batch (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

## Decision
**In scope for the first release:**

- asset management: create, edit, soft delete, photo, location, status, asset number, registration date, search and filtering;
- asset categories: management, fields and uniqueness, deletion rules, initial category data;
- the interactive map: display by status, asset details, search and filtering;
- the dashboard: total, counts by category, counts by status, zero-count display, shared visibility, landing page;
- access and accounts: username and password sign-in, sessions, System Admin and Viewer roles, account management, password reset, minimum one active administrator;
- Arabic and English, RTL/LTR, responsive web access, supported browsers, performance targets, and date format and timezone.

**Out of scope for the first release:**

- Excel/CSV import of existing assets (BQ-002); import may be recorded as a future proposal;
- SSO, Nafath, or any external identity provider (BQ-006); local accounts only;
- an account email field, mandatory or optional (BQ-037);
- Excel or PDF export and additional reports (BQ-021);
- a business audit-history screen or function (BQ-019; see [PRD-044](PRD-044-business-audit-and-technical-logging.md));
- a deleted-records management or restore screen (see [PRD-018](PRD-018-asset-soft-deletion.md));
- a written street address or geocoding (BQ-028);
- mandatory drill-down, advanced analytics, or extra dashboard filters (BQ-029);
- per-user granular permissions, a role builder, or customized permissions (BQ-036; see [PRD-001](PRD-001-user-roles-and-permissions.md));
- a production hosting environment as a delivery requirement (BQ-018);
- paid services or external hosting commitments without prior approval (BQ-018).

Any addition to this scope needs a new recorded owner decision.

## Consequences
- No import, export, SSO/Nafath, email field, or audit-history screen is built.
- A request for a function outside this scope is treated as a new requirement, not as part of the current release.
- Hosting and operations remain delivery constraints studied in Engineering Planning, with future operation inside Saudi Arabia kept possible.
- Adding a future capability does not change the current decisions; it is recorded as a new decision.

## Acceptance criteria
- **Given** the first-release application, **When** the System Admin explores the asset screens, **Then** there is no Excel/CSV import or Excel/PDF export control.
- **Given** the sign-in page, **When** it is displayed, **Then** no SSO or Nafath sign-in option is offered and sign-in uses a local username and password.
- **Given** an account form or account details, **When** they are displayed, **Then** no email field is present.
- **Given** the navigation and account screens, **When** an admin uses the system, **Then** no audit-history, deleted-records, or restore screen is available.
- **Given** the dashboard, **When** it is displayed, **Then** it shows the approved indicators without mandatory drill-down or extra filters.
- **Given** a feature outside this scope, **When** it is requested, **Then** it is not built without a new recorded owner decision.
