# TASK-112: Management list regression checks

- **Status:** Superseded by [TASK-114](TASK-114-remove-all-testing-tooling-and-evidence.md)
- **Date:** 2026-12-27
- **Feature:** [FEAT-006](../features/FEAT-006-account-category-search.md)
- **Kind:** Build
- **Depends on:** [TASK-108](TASK-108-account-list-search-and-filter-api.md), [TASK-109](TASK-109-category-list-search-and-filter-api.md), [TASK-110](TASK-110-account-search-and-filter-toolbar.md), [TASK-111](TASK-111-category-search-and-filter-toolbar.md)
- **Blocked by:** None
- **Sources:** [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-061](../prds/PRD-061-category-count-description-filters.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-044](../tdrs/TDR-044-management-list-queries.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [visual design](../product-design/README.md)
- **Touches:** e2e/users.spec.ts, e2e/categories.spec.ts, e2e/fixtures/
- **Thread:** None
- **Issue:** [#221](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/221)

## What

Verify the complete management search flows and unaffected asset workflows using isolated end-to-end fixtures.

**Out of scope:** Changes to permissions, mutation contracts, category picker behavior, database schema or deployment.

## Why

Separate API and component checks cannot verify combined navigation, accessibility and picker isolation. See the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md).

## How

Cover the test matrix in the engineering plan with isolated records. Exercise keyboard, both directions, narrow screens and sorting. Verify unchanged map, asset list and form options. Record timing comparisons, browser results and any skipped required checks.

Follow the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) for query behavior, error handling and test conditions. Run the changed-scope checks from [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), including relevant tests, lint and type checks. Record results before completion.

## Acceptance criteria

- **Given** the completed changes, **When** the required quality checks run, **Then** all required results pass and the task records contain evidence. Any required failure or missing result prevents completion.
- **Given** 23 matching rows, **When** paging then reducing the result to two, **Then** pages show 10, 10 and 3 before returning to page one with two results.
- **Given** a failed request, **When** retrying, **Then** the error is distinguishable from zero results and the valid filters survive.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) and [owner approval](../open-questions/ANSWERS-2026-12-27-account-category-search.md#design-and-engineering-approval) on 2026-12-27. TQ-020 option A requires sequential delivery. Estimated effort including tests: 3-5 h. No execution authorized by planning approval.

## Spec changes

- 2026-12-27 supersession: the technical owner's written directive recorded in [ANSWERS-2026-12-27-remove-all-testing.md](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md) approved [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) superseding [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), and [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md), and approved [ARCH-077](../ARCHITECTURE.md#arch-077) to [ARCH-081](../ARCHITECTURE.md#arch-081) removing all test files, tooling, and evidence. This task's deliverables (`e2e/` regression specs and test evidence) are removed by [TASK-114](TASK-114-remove-all-testing-tooling-and-evidence.md); its Done history is preserved below.

## Implementation record

- **Started:** 2026-12-27
- **Finished:** 2026-12-27
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/users.spec.ts | Modified | Account search, filter, paging, error/retry and privacy flows (How) |
| e2e/categories.spec.ts | Modified | Category search, count, description, zero-result intersection and paging flows (How) |
| e2e/fixtures/ | Unchanged | Isolated records used by the flows; no fixture change was needed |

No file outside `TASK-112` `Touches` was changed by this task. The five stale test/harness files that blocked the first checkpoint attempt were changed by the separate project-wide Fix task [TASK-113](TASK-113-align-stale-e2e-specs-and-performance-harness.md) under the owner's written routing answer ([ANSWERS-2026-12-27-test-harness-alignment.md](../open-questions/ANSWERS-2026-12-27-test-harness-alignment.md)).

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | **Given** the completed changes, **When** the required quality checks run, **Then** all required results pass and the task records contain evidence. Any required failure or missing result prevents completion. | Final-tree [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) checkpoint: full four-browser E2E matrix 164/164; accessibility manual + axe 28/28 with 16 scans per browser and 0 violations; mobile responsive 1/1; performance harness 21/21 scenarios; touched-file typecheck/lint/format exit 0; `sdd_check.py check` 0 errors. See Commands run for details. | Pass |
| 2 | **Given** 23 matching rows, **When** paging then reducing the result to two, **Then** pages show 10, 10 and 3 before returning to page one with two results. | `e2e/categories.spec.ts > category search pages 23 matches and intersects missing descriptions and zero assets` and `e2e/users.spec.ts` account paging flows, across four browsers in the full matrix | Pass |
| 3 | **Given** a failed request, **When** retrying, **Then** the error is distinguishable from zero results and the valid filters survive. | `e2e/users.spec.ts > account filters retain valid choices across errors and keep the search text private` and `e2e/categories.spec.ts` error/zero-result flows, across four browsers in the full matrix | Pass |

Commands run (2026-12-27, repository root unless noted; all evidence logs under `C:\Users\Lenovo\AppData\Local\Temp\gw-feat006-verify\`):
- Earlier while scoping this task: users API 27/27, categories API 26/26, accounts frontend 88/88, categories frontend 81/81; typecheck, ESLint, Prettier and builds passed for each completed [TASK-108](TASK-108-account-list-search-and-filter-api.md) to [TASK-111](TASK-111-category-search-and-filter-toolbar.md). Feature-scoped E2E 20/20 across Chromium, Edge, Firefox, WebKit; unaffected asset/map/dashboard/responsive E2E 13/13.
- Final-tree full desktop matrix: `E2E_NO_WEBSERVER=1 E2E_PROJECTS=chromium,edge,firefox,webkit E2E_APP_URL=http://localhost:56520 E2E_API_URL=http://localhost:36518/api/v1 node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env ./node_modules/@playwright/test/cli.js test --reporter=line` against the isolated production build (`serve-dist.mjs` port 56520, compiled backend port 36518) and the `geowathiq_demo` database — **164 passed (7.6m, 456.4 s)**; log `task113-full-matrix.log`. This includes [FEAT-006](../features/FEAT-006-account-category-search.md) flows in `e2e/users.spec.ts` and `e2e/categories.spec.ts`, unaffected asset/map/dashboard/responsive/auth/shell/assistant specs, and axe accessibility specs across all four browsers.
- Mobile: `E2E_PROJECTS=mobile-chromium-375 ... test e2e/responsive.spec.ts --reporter=line` — **1 passed**; log `task113-mobile-responsive.log`.
- Accessibility: `E2E_PROJECTS=chromium,edge,firefox,webkit ... E2E_A11Y_REPORT=<axe-final> test e2e/a11y-manual.spec.ts e2e/accessibility.spec.ts --reporter=line` — **28 passed (1.8m)**; axe reports `axe-final/axe-{chromium,edge,firefox,webkit}.json`: 16 scans per browser, **0 violations, 0 serious/critical**; log `task113-a11y.log`.
- Performance: `E2E_APP_URL=http://localhost:56522 E2E_API_URL=http://localhost:36519/api/v1 DATABASE_URL=...:56521/geowathiq_perf PERF_OUT=<perf-final> node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env ./backend/node_modules/ts-node/dist/bin.js --project backend/tsconfig.json backend/test/performance/run.ts` — **21 scenarios, 0 failed (98.5 s)**; evidence `perf-final/{environment.json,raw.json,raw.csv,summary.md}`, log `task113-perf-run.log`. This run used the real repository `backend/test/performance/run.ts` (no temporary copy).
- Performance dataset (`geowathiq_perf` on PostgreSQL 19 port 56521, queried by the harness at capture): 50 accounts (40 active, 10 inactive; 10 System Admins, 40 Viewers), 10 categories, 10,000 non-deleted assets (6,000 good, 2,500 needs maintenance, 1,500 out of service), 100 soft-deleted assets, 500 assets with photos; seed revision 1. Environment: Windows 11 Pro build 26300, Intel Core i7-13620H (16 logical cores), 15.7 GiB RAM, Node v26.15.0, yarn 1.22.22, Playwright Chromium 160.0.8195.19, production frontend build + compiled backend on loopback, map tiles mocked, 5 repetitions per scenario.
- Performance comparison with the 2026-12-19 baseline summary (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)) (median / p95 ms; target 3000 ms page loads, 2000 ms search/filter):
  - Dashboard cold 326.61 / 415.04 (baseline 296.57 / 303.12); warm 236.86 / 254.53 (baseline 174.24 / 190.55).
  - Asset list cold 371.09 / 430.81 (baseline 303.67 / 384.65); warm 215.96 / 252.5 (baseline 190.33 / 220.63).
  - Map cold 627.41 / 842.51 (baseline 599.06 / 630.34); warm 469.34 / 506.53 (baseline 428.15 / 433.07).
  - Accounts list navigation 204.59 / 249.51 (baseline 169.29 / 184.93); Categories list navigation 205.9 / 235 (baseline 164.28 / 190.82).
  - `list-combined-filters` 1903.27 / 1917.8 (baseline 1654.25 / 1668.26), API p95 34 ms (baseline 20 ms): all 21 scenarios passed, with the combined filter closest to the 2000 ms target.
  - Date filters now select through the real popover: `list-date-range` 566.51 / 582 (baseline 251.69 / 265.33), `list-date-from-only` 233.38 / 252.62, `list-date-to-only` 313.33 / 330.91.
  - Arabic-normalized list search improved: median 326.48 / p95 344.81 (baseline 421.16 / 469.36), API p95 52 ms (baseline 171 ms).
- Static checks on the final tree: `yarn --cwd frontend typecheck` exit 0; from `backend`, `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/eslint/bin/eslint.js test/performance/run.ts`, and `node node_modules/prettier/bin/prettier.cjs --check test/performance/run.ts` all exit 0; `python .agents/skills/spec-driven-development/scripts/sdd_check.py check` reached 0 errors.
- Environment/dataset note: the verification stack used an isolated production build and `geowathiq_demo` (seeded 50 accounts / 10 categories / 10,000 non-deleted assets / 100 soft-deleted / 500 photos before testing). E2E runs create isolated fixtures and clean up through the API; cleanup skips logged 404/409 on records no longer present or still referenced. Post-run counts on `geowathiq_demo` were 74 accounts, 80 categories, 10,000 non-deleted assets, 242 soft-deleted assets, 500 photos. Performance evidence used the untouched `geowathiq_perf` dataset verified above.

### Measurement — TASK-112
| Dimension | Human | AI | Tool | Total / combined | Notes / source |
|---|---|---|---|---|---|
| Active time | Not available (not instrumented) | Not available (session duration not exposed) | Final-tree runs: E2E 456.4 s, axe/a11y ~1.8 m, mobile 2.8 s, performance 98.5 s; earlier scoped runs not timed in this record | Not available (session timestamps not captured) | Command logs; full matrix `elapsed_seconds=456.4` |
| Tokens | n/a | Not available (no usage view exposed) | n/a | Not available | Client usage not exposed |
| Cost | Not available (not instrumented) | Not available (no usage view exposed) | Local tools only (no paid service used) | Not available | No provider billing statement |
| Rework | Not recorded (count 1 routing answer) | Not recorded | Targeted/repeated E2E reruns caused by stale specs and transient Edge sidebar failure, resolved in [TASK-113](TASK-113-align-stale-e2e-specs-and-performance-harness.md) | Count: 1 routed Fix cycle + 1 Edge repeat rerun; time not recorded | [TASK-113](TASK-113-align-stale-e2e-specs-and-performance-harness.md), `task113-targeted.log`, `task113-edge-sidebar-stable.log` |
| Implementation cycle elapsed time: 2026-12-27 (exact start/end timestamps not captured) |

### Deviations
- The first checkpoint attempt found failures only in unchanged out-of-scope test/harness files (`e2e/auth.spec.ts` details route, `e2e/assets-search.spec.ts` and `backend/test/performance/run.ts` custom date picker, `e2e/shell-scroll.spec.ts` Firefox CSSOM thin scrollbar, `e2e/assistant.spec.ts` WebKit Tab focus) plus a transient Edge sidebar active-state failure. The owner answered in writing on 2026-12-27 choosing option A: create a narrowly scoped project-wide Fix task, implement it, then finish `TASK-112` and close [FEAT-006](../features/FEAT-006-account-category-search.md) ([answer](../open-questions/ANSWERS-2026-12-27-test-harness-alignment.md)).
- [TASK-113](TASK-113-align-stale-e2e-specs-and-performance-harness.md) is now Done (test/harness-only; no application code changed) and also fixed the racy Edge sidebar background comparison so the matrix is deterministic (Edge sidebar repeat 10/10).
- The initial performance baseline comparison for `TASK-112` used a temporary patched copy of `run.ts`; the final-tree performance evidence uses the real repository harness and is the result recorded above.
- No remaining blockers.

### Follow-ups
None. All five [FEAT-006](../features/FEAT-006-account-category-search.md) tasks are Done.
