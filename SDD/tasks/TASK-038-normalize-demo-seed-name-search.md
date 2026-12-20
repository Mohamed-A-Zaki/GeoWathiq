# TASK-038: Normalize `name_search` for demo-seeded assets

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DB-011](../DATABASE.md#db-011), [DB-014](../DATABASE.md#db-014), TEST-CONDITIONS
- **Touches:** backend/src/database/seeds/demo.ts, backend/src/common/search/asset-name-normalizer.ts, backend/src/modules/assets/assets.service.ts, backend/src/modules/assets/assets-search.service.ts, backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts, backend/test/assets/search/search.e2e-spec.ts
- **Thread:** None
- **Issue:** [#144](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/144)

## What

Make the opt-in demo seed store `normalizeAssetNameForSearch(name)` in `assets.name_search` for every seeded non-deleted and soft-deleted asset, matching the approved Arabic/English search normalization applied to API-created assets, and cover it with a regression test.

**Out of scope:** Changing seeded display names, changing search normalization rules or the API search query, changing seed counts or revision, and changing the [TASK-023](TASK-023-test-harness-and-measurement.md) harness.

## Why

The demo seed created in [TASK-010](TASK-010-bootstrap-and-demo-seeds.md) predates the search normalization added in [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md) and writes the raw name into `assets.name_search`. Because the API normalizes the search term before matching ([DB-011](../DATABASE.md#db-011)), seeded names containing taa marbuta, hamza, or alef variants (for example `عمود إنارة`) never match the normalized query `عمود انارة`, returning 0 results for the documented Arabic normalization scenario in TEST-CONDITIONS section 3.4 and blocking the [TASK-023](TASK-023-test-harness-and-measurement.md) performance evidence. Assets created through the API are normalized correctly, so the defect is limited to the demo seed.

## How

1. Import `normalizeAssetNameForSearch` from `backend/src/modules/assets/asset-name-normalizer.ts` into `backend/src/database/seeds/demo.ts` and set `nameSearch: normalizeAssetNameForSearch(name)` for both the 10,000 non-deleted and the 100 soft-deleted seeded asset rows.
2. Add a regression test in `backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts` that reads `name` and `name_search` for all seeded assets, asserts `name_search` equals `normalizeAssetNameForSearch(name)` for every row, and asserts at least one seeded row contains an Arabic variant (for example `إنارة`) whose normalized form is searchable (for example contains `اناره`). Confirm the test fails before the seed change.
3. Run the seeds integration suite (`yarn --cwd backend test:seeds`), the affected backend checks (`yarn --cwd backend typecheck`, `lint`, `format:check`), and rebuild the backend (`yarn --cwd backend build`).
4. Re-seed the local demo database and verify `GET /api/v1/assets?search=عمود%20انارة&sort=relevance` returns seeded assets with the expected relevance ordering. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the demo seed runs on a migrated empty database, **When** seeded assets are inspected, **Then** every row's `assets.name_search` equals `normalizeAssetNameForSearch(name)` while `name` remains the exact display name.
- **Given** the seeded demo dataset, **When** the assets API is queried with a normalized Arabic search variant (for example `عمود انارة`), **Then** matching seeded assets are returned instead of an empty result.
- **Given** the seeds integration suite, backend type check, lint, format check, and build, **When** they run after the fix, **Then** all pass and the new regression test covers the defect.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the demo seed `name_search` normalization defect found by [TASK-023](TASK-023-test-harness-and-measurement.md) be routed as a Fix task before continuing [TASK-023](TASK-023-test-harness-and-measurement.md)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create and implement a Fix task for the demo seed normalization defect, then continue [TASK-023](TASK-023-test-harness-and-measurement.md) | yes | yes |
| B | Record the failure and leave [TASK-023](TASK-023-test-harness-and-measurement.md) open without touching app code | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-task-038.md)).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/common/search/asset-name-normalizer.ts | Moved | Moved the pure shared search normalizer from `modules/assets` to `common/search` so the database layer can reuse it without violating the architecture boundary (How step 1; AC1). |
| backend/src/modules/assets/assets.service.ts | Modified | Updated the normalizer import path after the move. |
| backend/src/modules/assets/assets-search.service.ts | Modified | Updated the normalizer import path after the move. |
| backend/src/database/seeds/demo.ts | Modified | Set `nameSearch: normalizeAssetNameForSearch(name)` for the 10,000 non-deleted and 100 soft-deleted seeded asset rows (How step 1; AC1). |
| backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts | Modified | Added a regression test asserting every seeded row's `name_search` equals the normalized name and that Arabic variant names normalize to searchable forms (How step 2; AC1, AC3). |
| backend/test/assets/search/search.e2e-spec.ts | Modified | Updated the normalizer import path after the move. |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the demo seed runs on a migrated empty database, When seeded assets are inspected, Then every row's assets.name_search equals normalizeAssetNameForSearch(name) while name remains the exact display name. | New test `stores normalized searchable names for seeded assets` failed before the fix (`expect(received).toBe(expected)` at line 757) and passed after it in `yarn --cwd backend test:seeds` (16 passed). | Pass |
| 2 | Given the seeded demo dataset, When the assets API is queried with a normalized Arabic search variant (for example عمود انارة), Then matching seeded assets are returned instead of an empty result. | After re-seeding `geowathiq_demo` and rebuilding/restarting the API, `GET /api/v1/assets?search=عمود انارة&sort=relevance` returned HTTP 200 with 1000 matches (first item `عمود إنارة - شارع التخصصي - حي النخيل 09`); `عمود إنارة`, `انارة`, `اناره`, `عمود` also returned 1000 each, `شارع الملك فهد` 667, `AST-000001` 1. | Pass |
| 3 | Given the seeds integration suite, backend type check, lint, format check, and build, When they run after the fix, Then all pass and the new regression test covers the defect. | `yarn --cwd backend typecheck` passed; `lint` passed; `format:check` passed; `build` passed; `test:seeds` 16 passed; targeted `test:assets -t "search"` 16 passed (46 skipped, 1 suite skipped). | Pass |

Commands run: `yarn --cwd backend test:seeds` with `TEST_DATABASE_URL=postgres://geowathiq:GeowathiqDev2026@localhost:5432/geowathiq_test` -> 16 passed; `yarn --cwd backend typecheck`, `lint`, `format:check`, `build` -> all passed; `yarn --cwd backend test:assets -t "search"` -> 16 passed; demo database reset (drop/create, extensions, migrations, `seed:demo`) -> 50 accounts, 10 categories, 10,000 non-deleted assets, 100 soft-deleted, 500 photos; API probe for Arabic normalized search -> 200 with 1000 matches; `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` then `check` -> 0 errors. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): Backend/API behavior without schema change row - changed scope: demo seed data mapping plus a shared pure helper move; during editing ran the affected seeds regression test, typecheck, and lint; before `Done` ran the seeds integration suite, affected asset search tests, typecheck, lint, format check, build, and a live API probe, all pass; cross-browser E2E, accessibility, and performance measurement remain for checkpoints (continued in [TASK-023](TASK-023-test-harness-and-measurement.md)).

### Deviations
- **Normalizer moved to `common/search`.** Importing `modules/assets/asset-name-normalizer.ts` from the database layer violated the backend ESLint boundary policy (`boundaries/dependencies`: database may use `common`/`config` and module entities only). The pure helper was moved to `backend/src/common/search/asset-name-normalizer.ts` with no behavior change and all four importers updated, including the existing search integration test.

### Follow-ups
- Create/mirror the GitHub issue for TASK-038 in the tracker so the issue-missing warning clears.
- Re-run the [TASK-023](TASK-023-test-harness-and-measurement.md) performance harness and full E2E/accessibility evidence against the freshly seeded demo database.
