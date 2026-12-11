# TASK-001: The scaffolds are normalized to the approved backend/ and frontend/ layout on NestJS v12

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-007](../tdrs/TDR-007-nestjs-v12.md), [TDR-010](../tdrs/TDR-010-repo-layout-separate-folders.md), [TDR-011](../tdrs/TDR-011-scaffolding-clis.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-002](../ARCHITECTURE.md#arch-002), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-034](../ARCHITECTURE.md#arch-034)
- **Touches:** `back-end/` → `backend/`, `front-end/` → `frontend/`, `backend/package.json`, `backend/nest-cli.json`, `backend/tsconfig*.json`, `frontend/package.json`, `frontend/vite.config.ts`, `backend/src/main.ts`
- **Thread:** None
- **Issue:** [#5](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/5)

## What
The existing scaffolds are normalized to the approved `backend/` and `frontend/` layout, with the backend on NestJS v12.

**Out of scope:** replacing the demo application code ([TASK-002](TASK-002-backend-platform-foundation.md), [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-008](TASK-008-design-tokens-theme-and-fonts.md) onward) and adding feature code.

## Why
`SDD/ARCHITECTURE.md` places every backend and frontend path under `backend/` and `frontend/` ([ARCH-002](../ARCHITECTURE.md#arch-002)), and [TDR-010](../tdrs/TDR-010-repo-layout-separate-folders.md) chose separate folders. The current `back-end/` and `front-end/` folders and the NestJS v11 packages do not match [TDR-007](../tdrs/TDR-007-nestjs-v12.md); every later task would otherwise target the wrong paths or a stale framework.

## How
1. Stop running dev servers, then use `git mv back-end backend` and `git mv front-end frontend` so file history follows the rename.
2. Update the two `package.json` names to `geowathiq-backend` and `geowathiq-frontend`; keep one lockfile per app under its new folder.
3. Upgrade the backend to NestJS v12: align every `@nestjs/*` package on the same v12 major, follow the official v12 migration notes, and use the TypeScript version supported by NestJS v12 (currently the v12 line with TypeScript 5.x). Run `yarn install`.
4. Update folder references in the app READMEs and ignore files; do not add a root package manager.
5. Verify `yarn build` and `yarn start` in `backend/`, and `yarn build` in `frontend/`; remove generated build output from the working tree.

## Acceptance criteria
- **Given** the repository root, **When** it is listed, **Then** `backend/` and `frontend/` exist and `back-end/` and `front-end/` do not.
- **Given** `backend/package.json`, **When** dependencies are installed and `yarn build` runs, **Then** the project compiles with the NestJS v12 packages and starts without a framework error.
- **Given** `git log --follow backend/src/main.ts`, **When** history is inspected, **Then** the scaffold commit is still reachable through the rename.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should the existing scaffolds be handled?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Normalize to `backend/`/`frontend/` and upgrade NestJS to v12 | Yes | Yes |
| B | Keep `back-end/`/`front-end/` and adapt the architecture |  |  |
| C | Delete and re-scaffold both apps |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/` (from `back-end/`) | Renamed | Approved folder layout (How step 1) |
| `frontend/` (from `front-end/`) | Renamed | Approved folder layout (How step 1) |
| `backend/package.json` | Modified | Name `geowathiq-backend`; NestJS 11→12 packages; TypeScript `~6.0.3`; `ts-loader ^9.5.4` (How steps 2–3) |
| `frontend/package.json` | Modified | Name `geowathiq-frontend` (How step 2) |
| `backend/tsconfig.json` | Modified | Removed deprecated `baseUrl`; added `types: ["node", "jest"]` for TypeScript 6 (How step 3) |
| `backend/tsconfig.build.json` | Modified | Added `rootDir: "./src"` and `include: ["src"]` for TypeScript 6 (How step 3) |
| `backend/yarn.lock` | Modified | Lockfile refreshed for NestJS v12 (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Repository root lists `backend/` and `frontend/`, and not `back-end/`/`front-end/` | `Get-ChildItem -Force -Name` at the repo root | Pass (only `backend/`, `frontend/` present) |
| 2 | `backend/package.json` installs and `yarn build` compiles with NestJS v12 and starts without a framework error | `yarn install` + `yarn build`; ran `node dist/main.js`, `GET http://127.0.0.1:3000` → `200 Hello World!`; log `Nest application successfully started` | Pass (Nest `@nestjs/core` 12.6.3, CLI 12.0.15, TypeScript 6.0.3) |
| 3 | `git log --follow backend/src/main.ts` still reaches the scaffold commit through the rename | `git log --follow --oneline -- backend/src/main.ts` → `b462d1e`, `bdb4325 add project setup` | Pass |

Commands run:
- `backend`: `yarn install` → success (lockfile saved); `yarn build` → `Done`; `node dist/main.js` → `Nest application successfully started`, `HTTP 200 Hello World!`
- `frontend`: `yarn build` → `tsc -b && vite build`, `built in 2.88s`, `Done`

### Deviations
- **TypeScript version:** the How said "currently ... TypeScript 5.x", but the NestJS v12 CLI 12.0.15 bundles/supports TypeScript `~6.0.x`; used `~6.0.3` (matching the frontend), per the task's own rule "the TypeScript version supported by NestJS v12".
- **Node upgrade during install:** the v12 toolchain (`@nestjs/schematics`/`@angular-devkit`) declares Node `^22.22.3 || ^24.15.0 || >=26`; this machine had 24.14.0. The user upgraded the local Node to LTS v26.15.0 (nvm), after which a plain `yarn install` succeeded (no `--ignore-engines`).
- **tsconfig edits:** TypeScript 6 required `rootDir`, explicit `types`, and removal of deprecated `baseUrl`; these files are within the task's `Touches`.
- `frontend/index.html` `<title>front-end</title>` left unchanged: demo application code is out of scope here.

### Follow-ups
- `backend/tsconfig.build.tsbuildinfo` is emitted by incremental TypeScript 6 builds and is not gitignored; consider adding `*.tsbuildinfo` to `backend/.gitignore` in [TASK-007](TASK-007-quality-tooling-and-boundaries.md) (quality tooling).
- `frontend/index.html` still sets `<title>front-end</title>`; the real product title belongs to [TASK-003](TASK-003-frontend-platform-foundation.md)/008.
