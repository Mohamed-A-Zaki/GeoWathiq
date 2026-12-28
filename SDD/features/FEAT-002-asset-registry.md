# FEAT-002: Asset registry

- **Status:** Done
- **Date:** 2026-12-15
- **Updated:** 2026-12-20 (all 11 of 11 tasks Done; stage moved to Done on 2026-12-20 after [TASK-055](../tasks/TASK-055-asset-details-view-page.md) was Done; reopened to `Building` earlier on 2026-12-20 for the new Build task [TASK-055](../tasks/TASK-055-asset-details-view-page.md) under the 2026-12-20 addition [PRD-049](../prds/PRD-049-standalone-asset-details-page.md) and [DS-045](../design-system/README.md#ds-045))
- **Epic:** [EPIC-001](../epics/EPIC-001-geowathiq-v2-field-asset-registry.md)
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md)
- **Issue:** [#104](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/104)

## Summary
Provide the core registry for field assets. System Admins can create and maintain assets and their categories, and both roles can find assets through search and filters.

## In scope
- Asset records with: automatic unique non-editable asset number; required name (at most 100 characters, names may repeat); required category; required status; required location inside Saudi Arabia; optional photo (one, JPG/PNG, at most 5 MB); optional notes (at most 1,000 characters); automatic non-editable registration date.
- Asset statuses: Good, Needs maintenance, Out of service; a new asset defaults to Good and the admin may choose another before saving; the admin can move between any two statuses with no workflow or status history.
- Asset category management with an Arabic name and an English name, both required and unique within their language; no required description.
- Initial category data: the three example categories (light poles, trees, guide signs) seeded as manageable categories, not hard-coded immutable.
- Location capture by a map pin, with an optional device-GPS shortcut, inside Saudi Arabia; coordinates are sufficient, with no written address or geocoding.
- Nearby-asset warning at 10 metres or less, same category only, warning without blocking.
- Soft deletion of assets; soft-deleted assets are retained without automatic deletion and no restore screen or function exists in the current scope.
- Viewing, searching, and filtering assets: text search by name or number; filters by category, status, and inclusive registration-date range (one-sided allowed); Arabic/English normalization without changing stored data; same matching rules on list and map. While a search term is active and no column sort is chosen, results are ordered by match relevance (exact name/asset-number match, then prefix, then partial match; same-tier ties newest registration first); an explicit column sort overrides relevance, and clearing the search returns to newest-first default order ([PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md)); map marker order is unchanged.
- Registration-date display in the Gregorian calendar, DD/MM/YYYY, Riyadh timezone.
- Standalone read-only asset details page at `/assets/:id` for both roles showing all fields, the photo or no-photo state, notes or no-notes state, a read-only location map, and a "View on map" link, with no filters, search, or editing controls; the Viewer list's View details action opens it ([PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-045](../design-system/README.md#ds-045)).
- Search/filter performance target: results within 2 seconds when observed manually under documented conditions ([PRD-072](../prds/PRD-072-performance-and-capacity-targets.md)); no automated harness.

## Out of scope
- The read-only map view: markers by status, details, and map search/filter (lives in [FEAT-003](FEAT-003-geo-map.md)).
- Dashboard aggregates (lives in [FEAT-004](FEAT-004-dashboard.md)).
- Roles and access control (lives in [FEAT-001](FEAT-001-foundation-access.md)).
- Import, export, business audit trail, restore function, maintenance workflow, and written addresses.
