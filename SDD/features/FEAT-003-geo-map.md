# FEAT-003: Interactive map

- **Status:** Done
- **Date:** 2026-12-15
- **Updated:** 2026-12-20 (all 4 of 4 tasks Done; stage moved to Done on 2026-12-20 after [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md) was Done; reopened to `Building` earlier on 2026-12-20 for the new Fix task [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md) routed from the owner's 2026-12-20 report)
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
- Search/filter performance target: results within 2 seconds when observed manually under documented conditions ([PRD-072](../prds/PRD-072-performance-and-capacity-targets.md)); no automated harness.

## Out of scope
- Location capture and the nearby-asset warning at registration (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Asset and category CRUD rules (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Access control and roles (lives in [FEAT-001](FEAT-001-foundation-access.md)).
- Separate map search/filter fields or separate date rules.
