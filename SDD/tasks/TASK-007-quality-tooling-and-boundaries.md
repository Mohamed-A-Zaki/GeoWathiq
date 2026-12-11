# TASK-007: Both apps enforce lint, formatting, type checking, and import boundaries

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-001](TASK-001-normalize-layout-and-nestjs.md)
- **Blocked by:** None
- **Sources:** [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-007](../ARCHITECTURE.md#arch-007), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-034](../ARCHITECTURE.md#arch-034)
- **Touches:** `backend/eslint.config.mjs`, `backend/.prettierrc`, `backend/package.json`, `backend/tsconfig.json`, `frontend/eslint.config.js`, `frontend/.prettierrc`, `frontend/package.json`, `frontend/tsconfig*.json`
- **Thread:** None
- **Issue:** [#11](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/11)

## What
Each app has one command set for linting, formatting, type checking, and failing on forbidden cross-layer imports.

**Out of scope:** the unit and browser test runners ([TASK-018](TASK-018-test-foundations-and-auth-smoke.md)) and any source behavior change.

## Why
[TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md) chose ESLint and Prettier, and [ARCH-034](../ARCHITECTURE.md#arch-034) requires import boundaries to be enforced rather than reviewed by memory. Without this task the layer rules in [ARCH-007](../ARCHITECTURE.md#arch-007) and [ARCH-008](../ARCHITECTURE.md#arch-008) are not checked.

## How
1. Add a shared Prettier configuration to each app (same print width, single quotes, trailing commas) and `format`/`format:check` scripts.
2. Keep ESLint flat config per app; enable TypeScript, React hooks, and the existing recommended rules; add `lint` and `lint:fix` scripts.
3. Add `typecheck` scripts running `tsc --noEmit` (backend) and `tsc -b --noEmit` (frontend), and make `build` depend on type checking where the scaffold allows it.
4. Configure `eslint-plugin-boundaries` (or `import/no-restricted-paths`) for the frontend matrix app → features → shared/ui → shared/core/styles, and for the backend rule that a module imports another module only through its service/public entry; block `shared` → features and features → `app`.
5. Prove the rule fires with one intentionally forbidden import, record the error, then remove the probe.

## Acceptance criteria
- **Given** the current source, **When** `yarn lint`, `yarn format:check`, and `yarn typecheck` run in both apps, **Then** all pass.
- **Given** a file in `frontend/src/shared/` importing `frontend/src/features/assets`, **When** lint runs, **Then** it fails with an import-boundary error.
- **Given** a feature importing `frontend/src/app/router.tsx`, **When** lint runs, **Then** it fails with an import-boundary error.
- **Given** a backend module importing another module's entity directly, **When** lint runs, **Then** the configured boundary rule reports it.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/.prettierrc` | Modified | Added explicit `printWidth: 80` (How step 1) |
| `frontend/.prettierrc` | Created | Shared print width, single quotes, trailing commas; no semicolons to match the frontend source (How step 1) |
| `backend/package.json` | Modified | Added `format:check`, `lint:fix`, `typecheck`; `lint` no longer auto-fixes (How steps 1-3) |
| `frontend/package.json` | Modified | Added `prettier`, `eslint-plugin-boundaries`, `eslint-config-prettier`, and `format`/`format:check`/`lint:fix`/`typecheck` scripts (How steps 1-3) |
| `backend/eslint.config.mjs` | Modified | Loaded `eslint-plugin-boundaries` and defined the backend module layer policies plus a TypeScript-aware import resolver (How step 4) |
| `frontend/eslint.config.js` | Modified | Loaded `eslint-plugin-boundaries` and defined the frontend layer policies plus a TypeScript-aware import resolver and `eslint-config-prettier` (How step 4) |
| `backend/tsconfig.json` | Modified | Added `strictPropertyInitialization: false` to keep the NestJS scaffold behavior under TypeScript 6 so `tsc --noEmit` passes (How step 3) |
| `backend/.gitignore` | Modified | Ignore generated `*.tsbuildinfo` from the new incremental typecheck |
| `backend/yarn.lock`, `frontend/yarn.lock` | Modified | Lockfiles for the added dev dependencies |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the current source, When `yarn lint`, `yarn format:check`, and `yarn typecheck` run in both apps, Then all pass | backend: `yarn lint`, `yarn format:check`, `yarn typecheck`; frontend: `yarn lint`, `yarn format:check`, `yarn typecheck` | Pass (all exit 0) |
| 2 | Given a file in `frontend/src/shared/` importing `frontend/src/features/assets`, When lint runs, Then it fails with an import-boundary error | Temporary probe `src/shared/__boundary_probe__/shared-to-feature.ts` importing `../../features/__probe_feature__`; `yarn eslint` on the probe | Pass: `boundaries/dependencies` reported "There is no policy allowing dependencies from elements of type \"shared-core\" to elements of type \"features\"". Probe removed after the check. |
| 3 | Given a feature importing `frontend/src/app/router.tsx`, When lint runs, Then it fails with an import-boundary error | Temporary probe `src/features/__boundary_probe__/index.ts` importing `../../app/__probe_router__`; `yarn eslint` on the probe | Pass: `boundaries/dependencies` reported "There is no policy allowing dependencies from elements of type \"features\" ... to elements of type \"app\"". Probe removed after the check. |
| 4 | Given a backend module importing another module's entity directly, When lint runs, Then the configured boundary rule reports it | Temporary probes `src/modules/__probe_a__/entities/__probe_a__.entity.ts` and `src/modules/__probe_b__/__probe_b__.service.ts` importing it; `yarn eslint` on the service | Pass: `boundaries/dependencies` reported the cross-module `service` -> `entity` import (`module="__probe_b__"` -> `module="__probe_a__"`). Probes removed after the check. |

Commands run:
- `backend`: `yarn lint` -> exit 0; `yarn format:check` -> "All matched files use Prettier code style!"; `yarn typecheck` -> exit 0; `yarn build` -> Done.
- `frontend`: `yarn lint` -> exit 0; `yarn format:check` -> "All matched files use Prettier code style!"; `yarn typecheck` -> exit 0; `yarn build` -> Vite build succeeded.
- Boundary probes: `yarn eslint` on each probe exited 1 with the expected `boundaries/dependencies` error; probes were then deleted and both apps' full `yarn lint` passed again.

### Deviations
- **Frontend Prettier semicolons:** the frontend `.prettierrc` sets `semi: false` to match the existing frontend source (no semicolons), while the backend keeps Prettier's default semicolons. The required shared settings (print width 80, single quotes, trailing commas) are identical in both apps.
- **Backend `strictPropertyInitialization`:** TypeScript 6 reports TS2564 on the existing `EchoDto.name` (assigned by class-validator). Set `strictPropertyInitialization: false` in `backend/tsconfig.json` to restore the NestJS scaffold behavior instead of editing test code outside this task's scope.
- **TypeScript import resolution:** `eslint-plugin-boundaries` resolves imports with `eslint-module-utils`, which does not know `.ts`/`.tsx` by default. Configured the bundled `eslint-import-resolver-node` with TypeScript extensions rather than adding a new resolver dependency.
- **Backend file-category scope:** categories are limited to `src/modules/**` so platform wiring (`src/app.module.ts`, `src/health/`) and `test/` stay outside domain-module enforcement; those files are unknown elements and are skipped by the rule.
- **Backend `lint` vs `lint:fix`:** the scaffold's `lint` auto-fixed files. The task asked for both `lint` and `lint:fix`, so `lint` now only reports and `lint:fix` performs the fixes.
- **`.gitignore`:** added `*.tsbuildinfo` to `backend/.gitignore` (the follow-up recorded by [TASK-001](TASK-001-normalize-layout-and-nestjs.md)) because the new incremental `typecheck` generates it.

### Follow-ups
- `src/health/` and the root wiring are not part of the backend element map. If they should be governed by the matrix, add a `platform` element type in a later task.
- If `strictPropertyInitialization` is re-enabled later, DTO classes will need `declare`/definite-assignment (`name!: string`).
- The task listed `frontend/tsconfig*.json` in `Touches`, but no frontend tsconfig change was needed; only `backend/tsconfig.json` changed.
