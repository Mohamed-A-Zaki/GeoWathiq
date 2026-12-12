# TASK-078: Asset lists default to 10 rows per page

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-021](TASK-021-assets-backend-core.md), [TASK-023](TASK-023-asset-search-filter-and-map-feed.md), [TASK-025](TASK-025-assets-api-hooks.md), [TASK-027](TASK-027-assets-list-page.md)
- **Blocked by:** None
- **Sources:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-030](../ARCHITECTURE.md#arch-030)
- **Touches:** `backend/src/modules/assets/dto/list-assets-query.dto.ts`, `backend/test/assets.e2e-spec.ts`, `frontend/src/features/assets/pages/AssetListPage.tsx`, `frontend/src/features/assets/pages/AssetListPage.test.tsx`, `frontend/src/features/assets/api/assets.keys.ts`
- **Thread:** None
- **Issue:** [#84](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/84)

## What
The assets list requests and serves 10 rows per page by default, so a 45-asset result reaches page 5 with 5 rows.

**Out of scope:** the categories options feed and screen ([TASK-075](TASK-075-category-options-feed.md)–[TASK-077](TASK-077-categories-list-pagination-frontend.md)), the categories pagination browser spec ([TASK-079](TASK-079-categories-list-pagination-e2e.md)), and changes to asset search, filters, sorting, map feeds, or mutation rules.

## Why
[PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) fixes the page size at 10 rows on the assets, accounts, and categories lists. The asset list still defaults to 20 in the backend DTO, the frontend page constant, the query-key normalizer, and their tests, so the approved 45-asset case would show 20 rows and only three pages instead of 10 rows and five pages. The account and category tasks already follow the same 10-row rule.

## How
1. In `backend/src/modules/assets/dto/list-assets-query.dto.ts`, change `pageSize` from `20` to `10` and update the Swagger `default` and the DTO comment to 10; keep the maximum at 100 and the other defaults unchanged.
2. In `frontend/src/features/assets/pages/AssetListPage.tsx`, change `DEFAULT_PAGE_SIZE` from `20` to `10`; the page already sends `pageSize: DEFAULT_PAGE_SIZE` in `AssetListParams`.
3. In `frontend/src/features/assets/api/assets.keys.ts`, change the normalized list-key fallback `pageSize: params.pageSize ?? 20` to `10`, keeping the other key values unchanged.
4. Update `frontend/src/features/assets/pages/AssetListPage.test.tsx`: change the mock default `pageSize` to 10, the filtered mock `pageSize` to 10, and every default-request and range assertion to 10; replace the first-page test with 10 rows of 45, range `1–10 of 45`, and page 5; replace the last-page test with `page=5`, 5 rows, range `41–45 of 45`, and no next page.
5. Update `backend/test/assets.e2e-spec.ts`: change the default-page test to expect `pageSize=10`; change the 45-asset fixture to expect 10 items on page 1, 10 on page 4 and 5 on page 5, and 0 on page 6; keep the explicit `pageSize=20` behavior available because the maximum remains 100.
6. Run the backend typecheck, lint, build, unit tests, and assets e2e suite, then the frontend typecheck, lint, format check, tests, and build.

## Acceptance criteria
- **Given** 45 matching assets, **When** page 1 is requested with no `pageSize`, **Then** the response has 10 items, `total=45`, `page=1`, and `pageSize=10`.
- **Given** the same 45 assets, **When** page 5 is requested, **Then** it returns the remaining 5 items; page 6 returns 0 items and `total=45`.
- **Given** the assets screen opens with no query parameters, **When** the list request runs, **Then** it sends `pageSize: 10`, renders 10 body rows, and shows `1–10 of 45` with pages 1–5.
- **Given** `/assets?page=5`, **When** the screen loads, **Then** it renders 5 body rows, shows `41–45 of 45`, marks page 5 current, and disables next.
- **Given** a search, category, or status change, **When** the request is rebuilt, **Then** it still sends `pageSize: 10` and resets to page 1.
- **Given** an explicit `pageSize=20` request, **When** it is sent, **Then** it still returns 20 items because only the default changed.
- **Given** a Viewer or a System Admin, **When** the asset list loads, **Then** their existing read and action behavior is unchanged.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** Do we add a browser e2e for the 45-asset, 10-row assets case?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Cover it with the asset-list unit test and the backend assets e2e only | ✅ | ✅ |
| B | Add an assets browser e2e for the 45-asset case | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/modules/assets/dto/list-assets-query.dto.ts` | Modified | Changed the default `pageSize` and Swagger default from 20 to 10; the maximum stays 100 (How step 1) |
| `frontend/src/features/assets/pages/AssetListPage.tsx` | Modified | Changed `DEFAULT_PAGE_SIZE` from 20 to 10 (How step 2) |
| `frontend/src/features/assets/api/assets.keys.ts` | Modified | Changed the normalized list-key fallback from 20 to 10 (How step 3) |
| `frontend/src/features/assets/pages/AssetListPage.test.tsx` | Modified | Updated mock defaults, request assertions, the 10-row first page, ranges, page 5, and the filtered 10-row request (How step 4) |
| `backend/test/assets.e2e-spec.ts` | Modified | Updated the default-page test and the 45-asset fixture for pages 1, 4, 5, and 6, plus explicit `pageSize=20` coverage (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | 45 matching assets on page 1 with no `pageSize` return 10 items, `total=45`, `page=1`, and `pageSize=10` | `assets.e2e-spec.ts > returns 10 items on page 1, 10 on page 4, 5 on page 5, and none over-range` | Pass |
| 2 | The same 45 assets return 5 items on page 5 and 0 on page 6 with `total=45` | Same assets e2e test | Pass |
| 3 | The assets screen sends `pageSize: 10`, renders 10 body rows, and shows `1-10 of 45` with pages 1-5 | `AssetListPage.test.tsx > shows 10 rows on the first page of 45 with five pages` | Pass |
| 4 | `/assets?page=5` renders 5 rows, shows `41-45 of 45`, marks page 5 current, and disables next | `... > shows the remaining five rows on the last page` | Pass |
| 5 | Search, category, and status changes still send `pageSize: 10` and reset to page 1 | `... > writes search and filters to the URL and resets to page 1` | Pass |
| 6 | An explicit `pageSize=20` request still returns 20 items | The explicit-request assertion in the 45-asset backend e2e test | Pass |
| 7 | Viewer and System Admin read/action behavior is unchanged | Existing assets e2e authorization scenarios and `AssetListPage.test.tsx > hides admin actions for a viewer` | Pass |

Commands run: `npm run typecheck`, `npm run format:check`, `npm run lint`, `npm test`, `npm run build`, and `npm run test:e2e -- assets.e2e-spec.ts` in `backend/`; the targeted default and 45-asset tests passed 2/2, backend unit tests passed 29/29, and the assets e2e suite had 30 passing tests plus the known unrelated newest-first failure at line 439. In `frontend/`, `npm run typecheck`, `npm run format:check`, `npm run lint`, `npm test`, and `npm run build` passed with 19 test files / 116 tests, including 11 `AssetListPage` tests.

### Deviations
None.

### Follow-ups
- `backend/test/assets.e2e-spec.ts > GET /api/v1/assets > returns a newest-first page with total, page, and pageSize` can still fail when the database has more than 100 newer assets than its fixed 2026-01 fixture; it is unrelated to this task and is not a task yet.
