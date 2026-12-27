# FEAT-008: Content-first list and map layouts

- **Status:** Designing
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
