# PRD-071: First-release scope and exclusions after UI/UX enhancement

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** None (project-wide)
- **Related:** [PRD-039](PRD-039-first-release-scope-and-exclusions.md) (superseded), [PRD-014](PRD-014-asset-statuses.md), [PRD-062](PRD-062-collapsible-sidebar-and-compact-drawer.md), [PRD-063](PRD-063-topbar-user-menu.md), [PRD-064](PRD-064-read-only-my-account-page.md), [PRD-065](PRD-065-full-area-map-with-filter-panel-and-detail-drawers.md), [PRD-066](PRD-066-compact-list-filter-access.md), [PRD-067](PRD-067-dashboard-charts-and-exact-tables.md), [PRD-068](PRD-068-dashboard-category-status-date-filters.md), [PRD-069](PRD-069-assistant-collapsible-list-and-wider-thread.md), [PRD-070](PRD-070-assistant-safe-markdown-replies-and-copy.md)
- **Sources:** [Business owner answers Q1-Q15](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
The first-release scope recorded in [PRD-039](PRD-039-first-release-scope-and-exclusions.md) excluded extra dashboard filters and advanced analytics. On 2026-12-27 the owner approved a four-feature UI/UX enhancement that includes real dashboard filters by category, status, and registration date, while reaffirming the existing exclusions and the fixed three-status vocabulary. This record restates the complete first-release scope so no contradiction remains.

## Options offered and your choice
Derived from the owner's written answers to Q1-Q15 in the [answer log](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md): option A for Q1-Q14 and option B for Q15 (the feature map is complete for now, with no additional features named). No separate options were offered for this consolidated scope record.

**Outcome:** Approved: the owner approved the UI/UX enhancement scope on 2026-12-27 and confirmed no further features for the current map.

## Decision
**In scope for the first release, after the 2026-12-27 enhancement:**

- asset management: create, edit, soft delete, photo, location, status, asset number, registration date, search and filtering;
- asset categories: management, fields and uniqueness, deletion rules, initial category data, and the account/category search and filter additions;
- the interactive map: display by status, asset details, search and filtering, and the full-area layout with filter panel and detail drawer or sheet;
- the dashboard: total, counts by category, counts by status, zero-count display, shared visibility, landing page, status donut and category bar charts with exact data tables, and filters by category, status, and registration-date range with shareable URL state;
- access and accounts: username and password sign-in, sessions, System Admin and Viewer roles, account management, password reset, minimum one active administrator, collapsible navigation, topbar user menu, and the read-only "My account" page;
- the AI assistant: its approved data questions, confirmed write actions, private chats, shared memory, error handling, collapsible conversation list, wider thread, safe structured Markdown replies, and Copy action;
- compact filter access on the asset, account, and category lists;
- Arabic and English, RTL/LTR, responsive web access, supported browsers, performance targets, and date format and timezone.

**Out of scope for the first release:**

- Excel/CSV import of existing assets (BQ-002); import may be recorded as a future proposal;
- SSO, Nafath, or any external identity provider (BQ-006); local accounts only;
- an account email field, mandatory or optional (BQ-037);
- Excel or PDF export and additional reports (BQ-021);
- a business audit-history screen or function (BQ-019; see [PRD-044](PRD-044-business-audit-and-technical-logging.md));
- a deleted-records management or restore screen (see [PRD-018](PRD-018-asset-soft-deletion.md));
- a written street address or geocoding (BQ-028);
- new asset statuses, renameable or administrator-managed statuses, or status-change history and trend analytics; the three statuses in [PRD-014](PRD-014-asset-statuses.md) stay fixed;
- self-service editing of a user's own name, role, status, or password; the "My account" page is read-only;
- mandatory drill-down from dashboard charts or other advanced analytics beyond the approved category, status, and registration-date filters;
- per-user granular permissions, a role builder, or customized permissions (BQ-036; see [PRD-001](PRD-001-user-roles-and-permissions.md));
- a general visual redesign, new brand palette or fonts, or dark mode; the approved visual identity is retained;
- a production hosting environment as a delivery requirement (BQ-018);
- paid services or external hosting commitments without prior approval (BQ-018).

Any addition to this scope needs a new recorded owner decision.

## Consequences
- [PRD-039](PRD-039-first-release-scope-and-exclusions.md) is superseded by this record; its other exclusions are carried forward unchanged.
- The dashboard filters in [PRD-068](PRD-068-dashboard-category-status-date-filters.md) are now in scope, while dashboard export, trend history, and chart drill-down remain out of scope.
- The fixed three-status rule in [PRD-014](PRD-014-asset-statuses.md) is reaffirmed; adding a status later still requires a new decision.
- Account management stays with the System Admin; the personal account page adds no write capability.

## Acceptance criteria
- **Given** the first-release application, **When** the System Admin explores the asset screens, **Then** there is no Excel/CSV import or Excel/PDF export control.
- **Given** the sign-in page, **When** it is displayed, **Then** no SSO or Nafath sign-in option is offered and sign-in uses a local username and password.
- **Given** an account form or the "My account" page, **When** it is displayed, **Then** no email field is present.
- **Given** the navigation and account screens, **When** an admin uses the system, **Then** no audit-history, deleted-records, or restore screen is available.
- **Given** the dashboard, **When** it is displayed, **Then** the total, category and status charts, exact tables, and category, status, and registration-date filters are available, and no chart drill-down or export control is offered.
- **Given** the asset status vocabulary, **When** it is inspected, **Then** only Good, Needs maintenance, and Out of service exist.
- **Given** the "My account" page, **When** a user opens it, **Then** it shows read-only details with no edit or password-change control.
- **Given** a requested capability listed as out of scope, **When** it has no later recorded owner decision, **Then** it is not built.
