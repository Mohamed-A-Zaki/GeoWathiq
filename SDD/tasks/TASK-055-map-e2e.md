# TASK-055: Browser e2e for the map markers, legend, details, and filters

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-003](../features/FEAT-003-geo-map.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md), [TASK-053](TASK-053-asset-registration-e2e.md)
- **Blocked by:** None
- **Sources:** [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/map.spec.ts`
- **Thread:** None
- **Issue:** [#61](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/61)

## What
A browser e2e spec proves the map shows status markers and a legend, opens read-only asset details from a marker, and updates markers through search and status filters.

**Out of scope:** Location capture and the nearby warning ([TASK-054](TASK-054-asset-search-nearby-e2e.md)); OpenStreetMap tile network behavior; marker clustering internals.

## Why
[PRD-024](../prds/PRD-024-map-assets-by-status.md) requires every asset on the map distinguished by status, [PRD-025](../prds/PRD-025-map-asset-details.md) requires read-only details on selection, and [PRD-026](../prds/PRD-026-map-search-and-filtering.md) requires the shared search and filters to drive the markers. The map components have Vitest coverage, but no browser spec proves the Leaflet marker DOM, the accessible marker labels, the details sheet, or the empty state against the real feed.

## How
1. Create `e2e/map.spec.ts` with `useEnglish(page)` in `test.beforeEach` and `const cleanup = createCleanup()` per test.
2. Sign in as the admin and create a unique category plus two far-apart assets through `api(page)` so they do not cluster: one `Good` at `24.7136, 46.6753` and one `Out of service` at `24.8000, 46.7000`. Track both IDs and the category.
3. Open `/map` and expect the `Asset map` application region and the `Status legend` with `Good`, `Needs maintenance`, and `Out of service`.
4. Search the first asset's full name and expect `Assets shown: 1` plus a marker whose accessible label is `"<asset number> — <name>"`. Clear the search and expect `Assets shown: 2` and both marker labels.
5. Click the first marker and expect the `Asset details` sheet with its asset number, name, category, and status. Click `Close` and expect the sheet to disappear.
6. Filter the status to `Out of service` and expect `Assets shown: 1`, the out-of-service marker, and no good marker. Clear the filters and expect both markers back.
7. Search a unique non-matching string and expect `No assets match these filters.` and no markers.
8. Do not assert tile image loading; tile failures are non-blocking. In `finally`, call `cleanup.run(page)`. Run `npx playwright test e2e/map.spec.ts` and then `npm run test:e2e`.

## Acceptance criteria
- **Given** assets in different statuses, **When** `/map` opens, **Then** the `Asset map` region and the three-status legend are visible.
- **Given** the map feed, **When** the admin searches one asset name, **Then** `Assets shown: 1` and only that marker label remain.
- **Given** a visible marker, **When** the admin selects it, **Then** the `Asset details` sheet shows its number, name, category, and status; `Close` dismisses it.
- **Given** the status filter is `Out of service`, **When** the feed refreshes, **Then** only the out-of-service marker remains and the good marker is absent.
- **Given** a search with no matches, **When** it applies, **Then** `No assets match these filters.` appears and no markers remain.
- **Given** the spec finishes or fails, **When** cleanup runs, **Then** the temporary assets, photos, and category are removed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Derived from the approved e2e coverage decision recorded in [TASK-048](TASK-048-e2e-shared-support.md) and the Approved specs in Sources; no new options were offered for this task.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/map.spec.ts | Created | One browser scenario covering the map region, status legend, accessible marker labels, read-only details, search, status filtering, the empty state, and cleanup (How steps 1-7) |
| SDD/tasks/TASK-055-map-e2e.md | Updated | Status and this record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given assets in different statuses, when `/map` opens, then the `Asset map` region and the three-status legend are visible | `npm run test:e2e -- e2e/map.spec.ts` -> `application` named `Asset map` visible; legend region lists `Good`, `Needs maintenance`, and `Out of service` | Pass |
| 2 | Given the map feed, when the admin searches one asset name, then `Assets shown: 1` and only that marker label remain | Same spec -> full good-asset name search shows `Assets shown: 1`; the good marker is visible and the out-of-service marker has count 0 | Pass |
| 3 | Given a visible marker, when the admin selects it, then the `Asset details` sheet shows its number, name, category, and status; `Close` dismisses it | Same spec -> clicking the good marker opens the `Asset details` dialog with its asset number, name, category, and `Good`; `Close` removes the dialog | Pass |
| 4 | Given the status filter is `Out of service`, when the feed refreshes, then only the out-of-service marker remains and the good marker is absent | Same spec -> with the shared token search applied, `Out of service` leaves `Assets shown: 1`, the out marker visible, and the good marker absent | Pass |
| 5 | Given a search with no matches, when it applies, then `No assets match these filters.` appears and no markers remain | Same spec -> a unique non-matching search shows the empty-state text and zero matching markers | Pass |
| 6 | Given the spec finishes or fails, when cleanup runs, then the temporary assets, photos, and category are removed | `cleanup.run(page)` in `finally`; both asset GETs return 404 and the category is absent from the list | Pass |

Commands run: `npm run test:e2e -- e2e/map.spec.ts` -> 1 passed; `npm run test:e2e` -> 11 passed, 1 expected skip (`users.spec.ts` last-admin case because the demo seed creates multiple admins); Prettier check on `e2e/map.spec.ts` -> pass.

### Deviations
- `TASK-066` seeds 300 demo assets, so the map feed is not empty after clearing search. Per the user's choice, the spec gives both test assets a shared unique name token: the full-name search still proves `Assets shown: 1`, then the shared-token search isolates exactly `Assets shown: 2`. The token stays applied when the status filter returns to `All statuses`, because `Clear filters` would expose the demo assets (How steps 4 and 6 were adapted).
- `npx playwright ...` remains unusable in this environment; `npm run test:e2e -- e2e/map.spec.ts` is the working equivalent and loads the env files.
- Prettier reformatted the new spec after the first run; the targeted spec was re-run and the full suite was re-run successfully afterward.

### Follow-ups
- None.
