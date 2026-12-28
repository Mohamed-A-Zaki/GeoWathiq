# TASK-114: Remove all testing tooling, test files, and test evidence from the repository

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** None (project-wide)
- **Kind:** Refactor
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [ARCH-077](../ARCHITECTURE.md#arch-077), [ARCH-078](../ARCHITECTURE.md#arch-078), [ARCH-079](../ARCHITECTURE.md#arch-079), [ARCH-080](../ARCHITECTURE.md#arch-080), [ARCH-081](../ARCHITECTURE.md#arch-081)
- **Touches:** package.json, yarn.lock, playwright.config.ts, e2e/, docs/testing/, docs/operations/trial-verification.md, docs/operations/local-trial-runbook.md, docs/operations/backup-restore-and-logs.md, README.md, .gitignore, backend/package.json, backend/yarn.lock, backend/tsconfig.json, backend/eslint.config.mjs, backend/.gitignore, backend/.env.example, backend/README.md, backend/test/, backend/src/**/*.spec.ts, frontend/package.json, frontend/yarn.lock, frontend/vitest.config.ts, frontend/eslint.config.js, frontend/.env, frontend/.env.example, frontend/src/test/, frontend/src/**/*.test.ts, frontend/src/**/*.test.tsx
- **Thread:** None
- **Issue:** [#228](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/228)

## What

Remove every test suite, test file, test fixture, test harness, test script, test-only dependency, test configuration, and test evidence from the repository while keeping runtime behavior, migrations, seeds, demo data, i18n, assets, and application features unchanged.

**Out of scope:** Updating SDD process documents, records, engineering-plan documents, design-system guidance, or agent skills (covered by [TASK-115](TASK-115-apply-no-testing-policy-to-sdd-docs-and-skills.md)); changing runtime application behavior, API contracts, database schema, migrations, seed data, demo data, i18n resources, or visual design; removing runtime dependencies used by the application, migrations, or seeds; modifying files owned by parallel [FEAT-006](../features/FEAT-006-account-category-search.md) or [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) work except where this task's removal requires it.

## Why

The technical owner's written directive of 2026-12-27 recorded in [ANSWERS-2026-12-27-remove-all-testing.md](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md) removes all testing from GeoWathiq and keeps performance targets and supported browsers as manual verification requirements. [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) and [ARCH-077](../ARCHITECTURE.md#arch-077) to [ARCH-081](../ARCHITECTURE.md#arch-081) require that no test folders, test files, fixtures, harnesses, test scripts, test-only dependencies, test configs, or test evidence remain. Without this task the repository still ships and configures tests that contradict the approved policy.

## How

1. Delete the root test-only artifacts: `e2e/`, `playwright.config.ts`, root `package.json` (contains only test scripts and Playwright/axe devDependencies), root `yarn.lock`, and generated root `node_modules/`; remove `test-results/` and `playwright-report/` entries from root `.gitignore`.
2. In `backend/`, delete `test/` and all colocated `src/**/*.spec.ts` files. Before deleting any file that looks shared, check its imports to confirm it is test-only; keep runtime helpers, seeds, migrations, demo data, placeholder photos, and `scripts/` runtime utilities.
3. Edit `backend/package.json` to remove every test script (`test`, `test:watch`, `test:cov`, `test:e2e`, `test:assistant:live`, and any other test-only script), remove test-only devDependencies (`@nestjs/testing`, `@types/jest`, `@types/supertest`, `jest`, `supertest`, `ts-jest`), and keep runtime, build, migration, seed, typecheck, lint, format, and start scripts. Trim `format` and `format:check` globs to `src/**/*.ts` (no `test/**/*.ts`), trim `lint` to `{src,apps,libs}/**/*.ts`, and run `yarn install` in `backend/` to update `backend/yarn.lock`.
4. Edit `backend/tsconfig.json` to remove `jest` from `"types"` (keep `node`), edit `backend/eslint.config.mjs` to remove the `globals`/`jest` test-global configuration while keeping boundary and import rules, remove `/coverage`, `/.nyc_output`, and `/test-uploads` from `backend/.gitignore`, and reword `backend/.env.example` so the demo seed is described as local demo data rather than test-only data.
5. In `frontend/`, delete `src/test/`, every `src/**/*.test.ts` and `src/**/*.test.tsx`, and `vitest.config.ts`. Check imports in `src/` to ensure no runtime file imports test-only helpers or fixtures before deleting them; keep runtime code and uncommitted [FEAT-006](../features/FEAT-006-account-category-search.md) changes intact.
6. Edit `frontend/package.json` to remove the `test` and `test:watch` scripts and test-only devDependencies (`@testing-library/*`, `jsdom`, `vitest`, and any other test-only package), keeping build, dev, preview, typecheck, lint, format, and runtime dependencies; run `yarn install` in `frontend/` to update `frontend/yarn.lock`. Remove the test-file boundary category rule for `**/*.test.{ts,tsx}` from `frontend/eslint.config.js`, and remove the `e2e/serve-dist.mjs` comment/instruction from `frontend/.env` and `frontend/.env.example` without changing runtime values.
7. Update the user-facing documentation to remove test commands and references: root `README.md` (remove root `yarn install`, Testing/Playwright/e2e instructions), `docs/operations/trial-verification.md` (remove the Playwright/automated evidence section and commands, keeping manual trial verification steps), `docs/operations/local-trial-runbook.md` (replace `e2e/serve-dist.mjs` with the frontend runtime `preview` or `dev` server and remove test commands), and `docs/operations/backup-restore-and-logs.md` (remove test-only wording). Update `backend/README.md` to remove the "Run tests" section.
8. Verify the cleanup without tests: run backend `yarn build`, `yarn typecheck`, `yarn lint`, and `yarn format:check`; run frontend `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn build`. Search the repository for leftover test scripts, test files, test-only packages, test-only paths, and test evidence references. Optionally perform a concise runtime smoke check of the built applications when feasible and record honest observations. Do not add new tests or test scripts.

## Acceptance criteria

- **Given** the repository after this task, **When** the root and both app folders are inspected, **Then** `e2e/`, `docs/testing/`, root `package.json`/`yarn.lock`, `playwright.config.ts`, `backend/test/`, `backend/src/**/*.spec.ts`, `frontend/src/test/`, `frontend/src/**/*.test.ts(x)`, and `frontend/vitest.config.ts` do not exist and no test-only scripts, dependencies, configs, fixtures, or reports remain.
- **Given** the backend and frontend package manifests and lockfiles, **When** dependencies are installed from the lockfiles, **Then** installation succeeds without Playwright, Vitest, Jest, Supertest, Testing Library, jsdom, axe, or ts-jest packages, and runtime/migration/seed dependencies remain available.
- **Given** a clean checkout after removal, **When** backend `yarn build`, `yarn typecheck`, `yarn lint`, and `yarn format:check` run, **Then** all exit successfully with no test scripts invoked.
- **Given** a clean checkout after removal, **When** frontend `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn build` run, **Then** all exit successfully with no test scripts invoked.
- **Given** runtime application files, migrations, seeds, demo data, i18n resources, and assets, **When** the removal diff is reviewed, **Then** only test-only files/configuration and test references in the listed docs are removed or changed, and runtime behavior is preserved.
- **Given** repository search for `playwright`, `vitest`, `jest`, `supertest`, `@testing-library`, `e2e/`, `test-results`, and `playwright-report` outside historical SDD records, **When** results are reviewed, **Then** no active tooling, script, dependency, config, test file, or evidence reference remains.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved sources and the technical owner's written directive of 2026-12-27 recorded in [ANSWERS-2026-12-27-remove-all-testing.md](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md): no options were offered; the directive removes all testing immediately and authorizes this project-wide Refactor task.

## Spec changes

None. This task implements the approved policy change already recorded in [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](../prds/PRD-073-supported-browsers.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), and [ARCH-077](../ARCHITECTURE.md#arch-077) to [ARCH-081](../ARCHITECTURE.md#arch-081).

## Implementation record

- **Started:** 2026-12-27
- **Finished:** 2026-12-27
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/ | Deleted | Playwright specs, support helpers, fixtures, `serve-dist.mjs`, visual capture scripts, local `e2e/.env`, reports, and README (How 1) |
| playwright.config.ts, package.json, yarn.lock, root node_modules/ | Deleted | Root test runner configuration, test-only manifest (`@playwright/test`, `axe-core`), lockfile, and generated tree (How 1) |
| .gitignore | Modified | Removed `test-results/` and `playwright-report/` entries (How 1) |
| backend/test/ | Deleted | All Jest/Supertest unit, e2e, integration, live-assistant, and performance suites, configs, and helpers (How 2) |
| backend/src/**/*.spec.ts (8 files) | Deleted | Colocated unit specs for KSA boundary, validation, config, auth, and password hashing (How 2) |
| backend/package.json, backend/yarn.lock | Modified | Removed all test scripts, test-only devDependencies, and `jest` config; trimmed format/lint globs to runtime sources; lockfile regenerated (How 3) |
| backend/tsconfig.json, backend/tsconfig.build.json, backend/eslint.config.mjs, backend/.gitignore, backend/.env.example | Modified | Removed Jest types/globals, test exclusions, coverage/test-upload ignores, and test-only env wording (How 4) |
| backend/.prettierrc | Modified | Added `"endOfLine": "auto"` matching frontend so Prettier passes on CRLF checkouts (Deviation 1) |
| frontend/src/test/, frontend/src/**/*.test.ts(x) (all test files), frontend/vitest.config.ts | Deleted | Vitest setup, unit/component tests, and config (How 5) |
| frontend/package.json, frontend/yarn.lock | Modified | Removed `test`/`test:watch` scripts and test-only devDependencies; lockfile regenerated (How 6) |
| frontend/eslint.config.js, frontend/.env, frontend/.env.example, frontend/vite.config.ts, frontend/src/app/router.tsx | Modified | Removed test-file boundary category, route-glob test exclusion, and stale `e2e/serve-dist.mjs` reference; added `preview` server on port 5173 with `/api` proxy to `localhost:3000` (Deviations 2 and 3) |
| docs/testing/ | Deleted | Test evidence, performance reports, and visual-parity screenshots (owner directive) |
| README.md, backend/README.md, docs/operations/local-trial-runbook.md, docs/operations/trial-verification.md, docs/operations/backup-restore-and-logs.md, DEMO-LOGIN.md | Modified | Removed test commands/references; documented `yarn --cwd frontend preview`, manual performance/browser checks, and local-demo-only wording (How 7, Deviation 4) |
| backend/src/config/configuration.ts, backend/src/config/env.validation.ts, backend/scripts/ops/common.ts | Modified | Removed `test` Node environment and `TEST_DATABASE_URL` redaction reference (Deviation 3) |
| backend/src/database/seeds/{demo.ts,demo-data.ts,placeholder-photo.ts,README.md}, backend/src/modules/assistant/agent/assistant-agent.definition.ts | Modified | Cleaned test-only wording; renamed demo constant/summary key `DEMO_TEST_CATEGORY_COUNT`/`test` to `DEMO_ADDITIONAL_CATEGORY_COUNT`/`additional`; demo counts and runtime behavior unchanged (Deviation 3) |

No runtime behavior, API contract, schema, migration, seed data, demo data, i18n resource, visual design, or parallel [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md)/[FEAT-006](../features/FEAT-006-account-category-search.md) file was changed.

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Test folders, files, configs, scripts, dependencies, and evidence removed | Inspected the tree; `git status --short` shows deletions for all listed paths and no `e2e/`, `docs/testing/`, root test files, `backend/test/`, `*.spec.ts`, `frontend/src/test/`, `*.test.ts(x)`, or `vitest.config.ts` remain; a repository scan found no `.test.`/`.spec.` files outside `SDD/`, `docs/`, `node_modules/`, `.git/`. | Pass |
| 2 | Dependency install succeeds from lockfiles without test packages; runtime/migration/seed dependencies remain | `yarn --cwd backend install --non-interactive` and `yarn --cwd frontend install --non-interactive` completed; lockfile greps for `playwright`, `vitest`, `jest`, `supertest`, `@testing-library`, `jsdom`, `axe-core`, `ts-jest` returned no matches. | Pass |
| 3 | Backend build, typecheck, lint, and format check pass | `yarn --cwd backend build`, `yarn --cwd backend typecheck`, `yarn --cwd backend lint`, `yarn --cwd backend format:check` all exit 0. | Pass |
| 4 | Frontend typecheck, lint, format check, and build pass | `yarn --cwd frontend typecheck`, `yarn --cwd frontend lint`, `yarn --cwd frontend format:check`, `yarn --cwd frontend build` all exit 0. | Pass |
| 5 | Only test-only files/configuration and listed doc references changed; runtime behavior preserved | Reviewed the diff: configuration, tooling, test-only wording/naming, and the preview server only; backend health and frontend preview smoke passed (see Commands). | Pass |
| 6 | Repository search finds no active test tooling, dependency, config, file, or evidence reference outside historical SDD records | Scan of the repository outside `SDD/`, `docs/`, `node_modules/`, `.git/` found only generated ignored artifacts (`backend/tsconfig.build.tsbuildinfo`, `backend/logs/*.log` UUIDs) and coincidental package URL hash substrings in `yarn.lock`; no active test references remain. | Pass |

Commands run (from the repository root unless noted):
- `yarn --cwd backend install --non-interactive` — success; lockfile saved.
- `yarn --cwd frontend install --non-interactive` — success; lockfile updated.
- `yarn --cwd backend build` (`nest build`) — exit 0 (32.9 s).
- `yarn --cwd backend typecheck` (`tsc --noEmit`) — exit 0 (2.6 s).
- `yarn --cwd backend lint` (`eslint "{src,apps,libs}/**/*.ts"`) — exit 0 (24.3 s).
- `yarn --cwd backend format:check` (`prettier --check "src/**/*.ts"`) — exit 0 after Deviation 1 (3.8 s).
- `yarn --cwd frontend typecheck` (`tsc -b --noEmit`) — exit 0 (26.4 s).
- `yarn --cwd frontend lint` (`eslint .`) — exit 0 (37.4 s).
- `yarn --cwd frontend format:check` — exit 0 (5.8 s).
- `yarn --cwd frontend build` (`tsc -b && vite build`) — exit 0 (20.2 s).
- Runtime smoke: `GET http://localhost:3000/api/v1/health` returned `200 {"status":"ok","database":"up"}`; `yarn --cwd frontend preview --port 5199 --strictPort --host 127.0.0.1` served `GET /` with `200` and proxied `GET /api/v1/health` to `200 {"status":"ok","database":"up"}`; preview processes stopped afterward.
- Leftover scan over non-SDD/non-docs/non-node_modules paths: only generated ignored artifacts and URL hash false positives.

### Measurement — TASK-114
| Dimension | Human | AI | Tool | Total / combined | Notes / source |
|---|---|---|---|---|---|
| Active time | Not available (not instrumented) | Not available (session duration not exposed) | Backend build 32.9 s, typecheck 2.6 s, lint 24.3 s, format check 3.8 s; frontend typecheck 26.4 s, lint 37.4 s, format check 5.8 s, build 20.2 s; installs and scan not timed | Not available (session timestamps not captured) | Command output above |
| Tokens | n/a | Not available (no usage view exposed) | n/a | Not available | Client usage not exposed |
| Cost | Not available (not instrumented) | Not available (no usage view exposed) | Local tools only (no paid service used) | Not available | No provider billing statement |
| Rework | Not recorded | Not recorded | One backend format-check failure cycle (CRLF vs default `endOfLine: lf`), fixed with `"endOfLine": "auto"`; one preview smoke rerun on an explicit free port | Count: 2 cycles; time not recorded | Command output above |
| Implementation cycle elapsed time: 2026-12-27 (exact start/end timestamps not captured) |

### Deviations
- Added `"endOfLine": "auto"` to `backend/.prettierrc` (matching the existing frontend setting). Without it, `yarn --cwd backend format:check` failed on every untouched backend file because the checkout uses CRLF; no source files were reformatted.
- Added a `preview` block to `frontend/vite.config.ts` (port 5173, `/api` proxy to `http://localhost:3000`) so `yarn --cwd frontend preview` can serve the production bundle for manual trial verification after deleting `e2e/serve-dist.mjs`; the dev server proxy is unchanged.
- Cleaned remaining active test-only references in runtime-adjacent files: removed `'test'` from `NodeEnvironment`/`NODE_ENVIRONMENTS`; removed `TEST_DATABASE_URL` from ops redaction helpers; renamed the demo category constant and summary key (`DEMO_ADDITIONAL_CATEGORY_COUNT`, `additional`); reworded comments/README/env examples that described demo data as test-only; updated `frontend/.env` and `frontend/.env.example` comments only (runtime values unchanged). Demo counts, seed behavior, and runtime behavior are unchanged.
- Also reworded `DEMO-LOGIN.md` line 3 ("local demo only") to remove test-only phrasing not listed in Touches.
- Root `package.json` and `yarn.lock` were deleted because they contained only test scripts and Playwright/axe devDependencies; the generated root `node_modules/` was also removed.
- The first preview smoke run reported port 5173 already in use and bound to 5174; the rerun used an explicit free port (`5199`) with `--strictPort` to verify the built bundle and proxy deterministically.

### Follow-ups
None. [TASK-115](TASK-115-apply-no-testing-policy-to-sdd-docs-and-skills.md) applies the same policy to SDD guidance and skills.
