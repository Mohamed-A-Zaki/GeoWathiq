# EPIC-002: UI/UX enhancement

- **Status:** Done
- **Date:** 2026-12-28
- **Issue:** [#223](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/223)

## Summary
Improve how efficiently signed-in users move through GeoWathiq and use its core screens without changing the approved visual identity, permissions, or asset-status model. The epic groups four independently specified features: the application shell and account menu, content-first list and map layouts, dashboard charts and filters, and the AI assistant workspace and structured replies.

## In scope
- Collapsible desktop sidebar, compact-width navigation drawer, topbar user menu, and read-only "My account" page.
- Full-area map with a filter panel and desktop drawer / mobile bottom sheet details, plus compact filter access on asset, account, and category lists.
- Status donut chart, horizontal category bar chart, exact data tables, and dashboard filters by category, status, and registration date.
- Collapsible assistant conversation list, wider thread, safe structured Markdown replies, and Copy action.
- Approved Arabic/English, RTL/LTR, accessibility, responsive, and visual-identity rules preserved.

## Out of scope
- New asset statuses or editable status vocabularies; the three approved statuses in [PRD-014](../prds/PRD-014-asset-statuses.md) stay fixed.
- Self-service editing of account details or passwords; the account page is read-only.
- New import/export, SSO/Nafath, email fields, audit-history screens, restored records, or granular permissions.
- Visual redesign, dark mode, or replacing the approved colors, fonts, radii, and border-first style.
- Implementation technology choices (chart library dependency, API contracts, storage of UI preferences); these are decided in TDRs, the design system, and architecture.

## Closure
2026-12-28 - [TQ-033](../open-questions/TQ-033-assistant-epic-closure.md) accepts closure with recorded verification gaps. All four features and 15 implementation tasks are Done.
