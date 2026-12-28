# FEAT-007: Application shell and account menu

- **Status:** Done
- **Date:** 2026-12-27
- **Epic:** [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md)
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md)
- **Issue:** [#224](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/224)

## Summary
Make the authenticated shell adapt to the user's working space and give every signed-in user one clear account menu. Users can collapse or expand the desktop sidebar, use a temporary navigation drawer on compact screens, open a topbar user menu, and view their own read-only account details.

## In scope
- Desktop sidebar collapse and expand with remembered choice; temporary navigation drawer at compact and mobile widths.
- Topbar user dropdown showing the signed-in user's name, username, role, "My account" link, and sign-out action.
- Read-only "My account" page for both roles showing full name, username, role, and account status.

## Out of scope
- Changing navigation entries, role visibility, or permission rules ([FEAT-001](FEAT-001-foundation-access.md)).
- Self-service editing of name, username, password, or role; account management stays on the admin Accounts page.
- A visual redesign of the topbar, sidebar, or brand assets.

## Browser verification gate

[TQ-026](../open-questions/TQ-026-browser-review-timing.md) permits documented T3 functional checks per task for FEAT-007. [TQ-027](../open-questions/TQ-027-feature-closure.md) accepts closure on the existing observations. Four-browser verification was waived for this feature only.
