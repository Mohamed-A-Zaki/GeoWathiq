# FEAT-003: Interactive map

- **Status:** Done
- **Date:** 2026-12-15
- **Updated:** 2026-12-19 (all 3 of 3 tasks Done; stage moved to Done on 2026-12-19 after the final visual-parity follow-ups [TASK-043](../tasks/TASK-043-asset-form-registration-date-hint.md), [TASK-044](../tasks/TASK-044-mobile-page-header-action-wrap.md), and [TASK-045](../tasks/TASK-045-mobile-topbar-user-chip.md) were Done; moved from Planning to Building by the technical owner's written stage decision on 2026-12-18, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md))
- **Epic:** [EPIC-001](../epics/EPIC-001-geowathiq-v2-field-asset-registry.md)
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md)
- **Issue:** [#105](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/105)

## Summary
Provide an interactive map for reviewing assets geographically: display every non-deleted asset distinguished by status, show read-only details, and search/filter markers.

## In scope
- Show all non-deleted assets on the map and distinguish them by status.
- Show asset details when a marker is selected.
- Search and filter assets on the map using the same rules as the asset list: text search by name or number, filters by category, status, and inclusive registration-date range (one-sided allowed), with Arabic/English normalization without changing stored data.
- Empty state when no asset matches the search or filters; clearing restores all non-deleted assets.
- Search/filter performance target: results within 2 seconds under documented test conditions.

## Out of scope
- Location capture and the nearby-asset warning at registration (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Asset and category CRUD rules (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Access control and roles (lives in [FEAT-001](FEAT-001-foundation-access.md)).
- Separate map search/filter fields or separate date rules.
