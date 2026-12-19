# TASK-036: Exclude test files from the eagerly imported feature route manifest glob

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-007](TASK-007-signin-and-route-guards-frontend.md)
- **Blocked by:** None
- **Sources:** [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-032](../ARCHITECTURE.md#arch-032)
- **Touches:** frontend/src/app/router.tsx, frontend/src/app/router-glob.test.ts
- **Thread:** None
- **Issue:** [#142](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/142)

## What

Make the SPA boot with the feature route manifest glob importing only route modules and never `routes*.test.ts(x)` test files.

**Out of scope:** Changing the feature route manifest contract, renaming existing feature files, or any UI/behavior change.

## Why

This is a defect introduced with the asset registry UI delivery ([TASK-016](TASK-016-asset-form-frontend.md), [TASK-025](TASK-025-asset-list-search-ui.md)): `frontend/src/app/router.tsx` uses `import.meta.glob('../features/*/routes*.{ts,tsx}', { eager: true })`, which also matches `frontend/src/features/assets/routes-form.test.ts` and `frontend/src/features/map/routes.test.tsx`. Vite bundles and evaluates those Vitest test files in the browser, so every page throws `TypeError: Cannot read properties of undefined (reading 'config')` and renders blank, blocking all E2E, accessibility, and performance verification in [TASK-023](TASK-023-test-harness-and-measurement.md) and the v2 route-manifest behavior of [ARCH-031](../ARCHITECTURE.md#arch-031) and [ARCH-032](../ARCHITECTURE.md#arch-032).

## How

1. In `frontend/src/app/router.tsx`, filter the eager glob map before passing it to `createAppRoutes` so entries whose path ends with `.test.ts` or `.test.tsx` are excluded; export the small pure filtering helper so it can be unit tested without a browser.
2. Add `frontend/src/app/router-glob.test.ts` with a regression test asserting that a map containing `../features/assets/routes-form.ts`, `../features/assets/routes-form.test.ts`, `../features/map/routes.tsx`, and `../features/map/routes.test.tsx` keeps the two route modules and drops both test files.
3. Verify the regression against the real app: with the API and Vite dev server running, open `/login` in Playwright and confirm the sign-in heading renders with no page error; confirm the test fails before the filter and passes after it.
4. Run the affected checks and record the results: `yarn --cwd frontend vitest run src/app/router-glob.test.ts`, then `yarn --cwd frontend test`, `yarn --cwd frontend typecheck`, `yarn --cwd frontend lint`, `yarn --cwd frontend format:check`, `yarn --cwd frontend build`; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the checked-in feature route glob, **When** the app boots in a browser on any route such as `/login`, **Then** the page renders the sign-in screen with no page error and no Vitest test module is imported into the bundle.
- **Given** a route module map that contains both `routes*.ts(x)` modules and `routes*.test.ts(x)` files, **When** the route filtering helper runs, **Then** only the non-test route modules are returned.
- **Given** the original [TASK-007](TASK-007-signin-and-route-guards-frontend.md) route-manifest behavior, **When** the frontend test suite, type check, lint, format check, and build run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the reported blank-app route-glob defect be routed as a Fix task before continuing [TASK-023](TASK-023-test-harness-and-measurement.md)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create and implement a small Fix task for the route-glob bug, then continue [TASK-023](TASK-023-test-harness-and-measurement.md) | ✅ | ✅ |
| B | Fix inside [TASK-023](TASK-023-test-harness-and-measurement.md) as a recorded deviation | | |
| C | Stop and mark [TASK-023](TASK-023-test-harness-and-measurement.md) Blocked | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-task-036.md)).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/app/router.tsx | Modified | Narrowed the eager feature route glob with the Vite negative pattern `!../features/**/*.test.{ts,tsx}` so colocated Vitest files are never imported into the browser bundle (How step 1; AC1, AC2). |
| frontend/src/app/router-glob.test.ts | Created | Regression test asserting the route glob imports route modules and excludes `*.test.ts(x)` files (How step 2; AC2). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the checked-in feature route glob, When the app boots in a browser on any route such as `/login`, Then the page renders the sign-in screen with no page error and no Vitest test module is imported into the bundle. | Before fix: Playwright on `http://localhost:5173/login` logged `PAGEERROR: Cannot read properties of undefined (reading 'config')` and an empty body. After fix (Vite HMR): Playwright loaded `/login` with no page error and rendered the sign-in screen (`English | ????? ?????? | ... | ??? ???????? | ???? ?????? | ????? ??????`). | Pass |
| 2 | Given a route module map that contains both `routes*.ts(x)` modules and `routes*.test.ts(x)` files, When the route filtering helper runs, Then only the non-test route modules are returned. | `yarn --cwd frontend vitest run src/app/router-glob.test.ts` -> 1 file / 1 test passed, asserting no matched key ends in `.test.ts(x)` and at least one route module is matched. | Pass |
| 3 | Given the original [TASK-007](TASK-007-signin-and-route-guards-frontend.md) route-manifest behavior, When the frontend test suite, type check, lint, format check, and build run, Then all pass. | `yarn --cwd frontend test` -> 71 files / 562 tests passed (a first run while another thread was editing shared UI showed 1 transient failure; the rerun passed all); `yarn --cwd frontend typecheck` -> passed; `yarn --cwd frontend lint` -> passed; `yarn --cwd frontend format:check` -> passed; `yarn --cwd frontend build` -> passed. | Pass |

Commands run: `yarn --cwd frontend vitest run src/app/router-glob.test.ts` -> 1 passed; `yarn --cwd frontend test` -> 71 files / 562 tests passed; `yarn --cwd frontend typecheck` -> passed; `yarn --cwd frontend lint` -> passed; `yarn --cwd frontend format:check` -> passed; `yarn --cwd frontend build` -> passed; Playwright `/login` boot check -> rendered sign-in with no page error; `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` then `check` -> 0 errors (1 pre-existing warning: TASK-036 has no GitHub issue yet). Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): Frontend behavior row - changed scope: frontend app router glob and its unit test; during editing ran the affected `router-glob.test.ts` test, typecheck, and lint; before `Done` ran the full frontend unit suite, typecheck, lint, format check, production build, and a live browser boot check, all pass; cross-browser E2E, accessibility, and performance checks remain for checkpoints.

### Deviations
- **Glob exclusion instead of a runtime filter.** The How named a runtime filter helper, but `import.meta.glob(..., { eager: true })` statically imports every matched file before any runtime filter runs, so the fix uses Vite's negative glob pattern `!../features/**/*.test.{ts,tsx}` to exclude test files at build time; the regression test exercises the same pattern directly.

### Follow-ups
- Create/mirror the GitHub issue for TASK-036 in the tracker so the issue-missing warning clears.
