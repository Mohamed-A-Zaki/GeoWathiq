# FEAT-008: Content-first list and map layouts

- **Status:** Done
- **Date:** 2026-12-27
- **Epic:** [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md)
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md), [FEAT-003](FEAT-003-geo-map.md), [FEAT-006](FEAT-006-account-category-search.md)
- **Issue:** [#225](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/225)

## Summary
Give the data the screen space instead of permanent filter forms and side panels. The map fills the available content area with filters in a panel and asset details in a drawer or sheet, while the asset, account, and category lists keep search visible and move the remaining filters behind a compact trigger.

## In scope
- Full-area map page with a trigger-opened filter panel, desktop side drawer details, and mobile bottom sheet details.
- Compact list-page filter access: fixed search box, filter button with active count opening a sheet/popover, active-filter chips, and clear-all.
- Shared URL state and existing filter, sorting, pagination, and permission rules preserved.

## Out of scope
- Changing search or filter field definitions, matching rules, sorting, or pagination ([FEAT-002](FEAT-002-asset-registry.md), [FEAT-003](FEAT-003-geo-map.md), [FEAT-006](FEAT-006-account-category-search.md)).
- New map layers, drawing tools, editing from the map, or location capture changes.
- Changing role permissions on the map or management lists.

## Integrated review accepted with outstanding coverage

[TQ-028](../open-questions/TQ-028-feature-008-verification.md) moves manual acceptance for all five tasks to feature closure. Verify both roles and languages, keyboard and focus, URL and reload behavior, invalid and empty results, 640px and 980px boundaries, performance and current Chrome, Edge, Firefox and Safari. [TQ-029](../open-questions/TQ-029-feature-008-closure.md) accepts the partial observations below.

2026-12-27, T3 preview, Arabic system administrator. After correcting the shared portal, opened asset, account, category and map filters at 1280px. At 640px the Accounts sheet opened and applying System Admin produced role=system_admin, one chip and count 1. Direct asset link showed a 360px desktop drawer, then a full-width bottom sheet at 980px. Escape on desktop removed the selection. Remaining coverage includes English, viewer flows, complete criterion checks, browser matrix and measured performance.
