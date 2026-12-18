# TASK-028: Proxy frontend `/api/v1` requests to the local backend during Vite development

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md)
- **Blocked by:** None
- **Sources:** [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [ARCH-002](../ARCHITECTURE.md#arch-002), [ARCH-027](../ARCHITECTURE.md#arch-027)
- **Touches:** frontend/vite.config.ts, frontend/src/shared/config/env.test.ts
- **Thread:** None
- **Issue:** [#134](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/134)

## What

Make the frontend's default relative `/api/v1` requests reach the local NestJS API on port 3000 when the SPA is served by the Vite dev server on port 5173.

**Out of scope:** Serving the built production bundle and configuring a same-origin production/trial host, plus creating `frontend/.env.example`, belong to [TASK-024](TASK-024-local-trial-delivery-runbook.md). Changing `VITE_API_BASE_URL`'s `/api/v1` default, the approved `VITE_*` env contract, or backend CORS/CSRF rules is out of scope.

## Why

This is a defect in the local frontend setup delivered by [TASK-003](TASK-003-frontend-platform-foundation.md): step 6 makes `/api/v1` the default `VITE_API_BASE_URL`, while the documented local run starts Vite on `http://localhost:5173` and the API on `http://localhost:3000`, expecting same-origin API access through the Vite dev proxy ([TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), DELIVERY-AND-OPERATIONS). Because `frontend/vite.config.ts` configures no proxy, requests such as `GET /api/v1/auth/me` hit Vite on port 5173 and return SPA HTML or a 404, so session verification fails and the app cannot be used. The shared environment module remains the only place that reads the approved `VITE_*` variables ([ARCH-027](../ARCHITECTURE.md#arch-027)); the fix stays in the Vite dev-server configuration and its test.

## How

1. Add `server.proxy` with an `/api` entry to `frontend/vite.config.ts` targeting `http://localhost:3000` with `changeOrigin: true` and no path rewrite, so every `/api/v1/...` request made against the Vite dev server on `http://localhost:5173` is forwarded to the NestJS API on port 3000 with its path, cookies, authorization headers, and `Origin` preserved; leave the `/api/v1` default, the approved `VITE_*` contract, and production/preview settings unchanged.
2. Extend `frontend/src/shared/config/env.test.ts` with a test importing `frontend/vite.config.ts` and asserting that the dev-server `/api` proxy targets `http://localhost:3000`, sets `changeOrigin: true`, does not rewrite the `/api` path, and keeps the existing environment-configuration tests passing.
3. Verify the regression against the running local apps: with the API listening on `http://localhost:3000` and the Vite dev server on `http://localhost:5173`, request `http://localhost:5173/api/v1/auth/me` and confirm it returns the backend's `401` JSON error envelope (`UNAUTHORIZED`) rather than SPA HTML or a 404 from port 5173, while `http://localhost:3000/api/v1/health` remains `200`.
4. Run the affected checks and record the results in the implementation record: `yarn --cwd frontend vitest run src/shared/config/env.test.ts` during editing, then `yarn --cwd frontend test`, `yarn --cwd frontend typecheck`, `yarn --cwd frontend lint`, `yarn --cwd frontend format:check`, and `yarn --cwd frontend build` before `Done`; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the frontend dev server on `http://localhost:5173` and the NestJS API on `http://localhost:3000`, **When** a browser requests `/api/v1/auth/me` (or another `/api/v1/...` path) on port 5173 without a session, **Then** Vite forwards the request to `http://localhost:3000` without rewriting `/api`, and the browser receives the backend's `401` JSON error envelope instead of SPA HTML or a 404 from port 5173.
- **Given** the checked-in Vite configuration, **When** the frontend configuration tests run, **Then** a test asserts the `/api` dev-server proxy targets `http://localhost:3000` with `changeOrigin: true` and no path rewrite, and fails if the proxy entry is missing or retargeted.
- **Given** no `VITE_API_BASE_URL` override, **When** the frontend configuration loads, **Then** `env.apiBaseUrl` remains `/api/v1`, only the three approved `VITE_*` variables are read, and no absolute API URL or backend secret is added to the browser configuration.
- **Given** the original [TASK-003](TASK-003-frontend-platform-foundation.md) frontend criteria, **When** `yarn --cwd frontend test`, `yarn --cwd frontend typecheck`, `yarn --cwd frontend lint`, `yarn --cwd frontend format:check`, and `yarn --cwd frontend build` run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the reported frontend dev API routing defect (requests to `http://localhost:5173/api/v1/...` returning the SPA instead of reaching the API on port 3000) be routed and fixed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create a Fix task that adds a Vite dev-server proxy for `/api` to `http://localhost:3000` with a configuration test, implement it, and run the checks | ✅ | ✅ |
| B | Add only a local untracked `frontend/.env.local` with `VITE_API_BASE_URL=http://localhost:3000/api/v1` | | |
| C | Do both the local `.env.local` workaround and the Fix task | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the user in writing on 2026-12-18 (OpenCode session chat).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/vite.config.ts | Modified | Added `server.proxy['/api']` targeting `http://localhost:3000` with `changeOrigin: true` and no path rewrite; Prettier formatted the touched config (trailing commas only) (How step 1; AC1, AC2, AC3). |
| frontend/src/shared/config/env.test.ts | Modified | Added a node-environment directive and a regression test importing `frontend/vite.config.ts` to assert the `/api` proxy targets `http://localhost:3000`, sets `changeOrigin: true`, and declares no `rewrite`, alongside the existing environment-configuration tests (How step 2; AC2, AC3). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the frontend dev server on `http://localhost:5173` and the NestJS API on `http://localhost:3000`, When a browser requests `/api/v1/auth/me` (or another `/api/v1/...` path) on port 5173 without a session, Then Vite forwards the request to `http://localhost:3000` without rewriting `/api`, and the browser receives the backend's `401` JSON error envelope instead of SPA HTML or a 404 from port 5173. | Manual live check before fix: `GET http://localhost:5173/api/v1/auth/me` returned `200` SPA `index.html` (and `GET http://localhost:3000/api/v1/health` returned `200 {"status":"ok","database":"up"}`). After adding the proxy and Vite restarting, `curl -s -i http://localhost:5173/api/v1/auth/me` -> `HTTP/1.1 401 Unauthorized`, `content-type: application/json; charset=utf-8`, body `{"error":{"code":"UNAUTHORIZED","message":"Authentication required"}}` (same ETag as direct port 3000); `curl -s http://localhost:5173/api/v1/health` -> `{"status":"ok","database":"up"}`; `GET http://localhost:5173/api/v1/does-not-exist` -> backend `404 application/json`. | Pass |
| 2 | Given the checked-in Vite configuration, When the frontend configuration tests run, Then a test asserts the `/api` dev-server proxy targets `http://localhost:3000` with `changeOrigin: true` and no path rewrite, and fails if the proxy entry is missing or retargeted. | Regression test added first and run before the fix: `yarn --cwd frontend vitest run src/shared/config/env.test.ts` -> 1 failed (`expected undefined to match object { changeOrigin: true, target: 'http://localhost:3000' }`), confirming the defect; after the fix -> 5 tests passed. | Pass |
| 3 | Given no `VITE_API_BASE_URL` override, When the frontend configuration loads, Then `env.apiBaseUrl` remains `/api/v1`, only the three approved `VITE_*` variables are read, and no absolute API URL or backend secret is added to the browser configuration. | Existing tests in `frontend/src/shared/config/env.test.ts > frontend environment configuration` (`exposes only the approved non-secret defaults`, `reads only the three approved VITE_ variables across frontend runtime sources`, `declares only the approved VITE_ keys in the Vite env types`, `keeps the Vite default VITE_ env prefix so backend secrets are never exposed`) passed with the new test (`5 tests passed`). | Pass |
| 4 | Given the original [TASK-003](TASK-003-frontend-platform-foundation.md) frontend criteria, When `yarn --cwd frontend test`, `yarn --cwd frontend typecheck`, `yarn --cwd frontend lint`, `yarn --cwd frontend format:check`, and `yarn --cwd frontend build` run, Then all pass. | `yarn --cwd frontend test` -> 59 files / 483 tests passed; `typecheck` -> passed (`tsc -b --noEmit`); `lint` -> passed (`eslint .`); `format:check` -> passed (`prettier --check "src/**/*.{ts,tsx}"`), plus Prettier check on both touched files -> passed; `build` -> passed (`tsc -b && vite build`, 2738 modules; only the existing >500 kB chunk-size warning). | Pass |

Commands run: reproduce before fix via live `curl` -> 5173 returned SPA HTML for `/api/v1/auth/me` while 3000 returned 401 JSON; `yarn --cwd frontend vitest run src/shared/config/env.test.ts` before proxy -> failed as expected (new test only; existing 4 passed); after proxy -> 5 tests passed; `yarn --cwd frontend test` -> 59 files / 483 tests passed; `yarn --cwd frontend typecheck` -> passed; `yarn --cwd frontend lint` -> passed; `yarn --cwd frontend format:check` -> passed; `yarn --cwd frontend prettier --write vite.config.ts` -> applied (trailing commas); `yarn --cwd frontend prettier --check vite.config.ts src/shared/config/env.test.ts` -> passed; `yarn --cwd frontend build` -> passed; live checks after fix: `curl http://localhost:5173/api/v1/auth/me` -> 401 JSON, `curl http://localhost:5173/api/v1/health` -> 200 JSON, unknown `/api/v1/...` -> 404 JSON; `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` then `check` -> 0 errors, 0 warnings. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): Frontend behavior row - changed scope: frontend Vite dev-server proxy configuration and its shared configuration test; during editing ran the affected `src/shared/config/env.test.ts` Vitest suite plus typecheck/lint; before `Done` ran the full frontend unit suite (59 files / 483 tests), typecheck, lint, format check, production build, and live proxy regression, all pass; cross-browser E2E, accessibility, and performance checks remain for checkpoints.

### Deviations
- **Configuration test uses the node Vitest environment.** Importing `frontend/vite.config.ts` (as How step 2 requires) in the default jsdom environment fails before assertions because the config's `fileURLToPath(new URL('./src', import.meta.url))` receives a non-file URL (`TypeError: The URL must be of scheme file`). Adding `// @vitest-environment node` to `env.test.ts` lets the test import the real config; the existing environment-configuration tests do not use DOM APIs and pass unchanged.
- **Prettier formatted the touched Vite config.** `vite.config.ts` was not covered by the `format:check` glob and lacked trailing commas; running Prettier on the touched file added trailing commas to existing multiline literals along with the new `server` block (formatting only, no behavior change).

### Follow-ups
- The root `README.md` still documents `VITE_API_URL` with an absolute `http://localhost:3000/api/v1` default, while the approved frontend variable is `VITE_API_BASE_URL` with `/api/v1` and same-origin dev proxy routing ([TASK-003](TASK-003-frontend-platform-foundation.md), [ARCH-027](../ARCHITECTURE.md#arch-027)). Updating the runbook/environment documentation belongs to [TASK-024](TASK-024-local-trial-delivery-runbook.md) or a separate docs task via `task-planner`.
- The built bundle/preview server still has no configured same-origin proxy/host; that is explicitly out of scope here and belongs to [TASK-024](TASK-024-local-trial-delivery-runbook.md).
