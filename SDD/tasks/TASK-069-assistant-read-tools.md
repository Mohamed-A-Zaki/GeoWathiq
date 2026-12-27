# TASK-069: Implement the assistant read tools for assets, categories, dashboard, and map

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-063](TASK-063-assistant-locked-down-agent-definition.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-049](../ARCHITECTURE.md#arch-049), [ARCH-050](../ARCHITECTURE.md#arch-050)
- **Touches:** backend/src/modules/assistant/tools/assistant-read.tools.ts, backend/test/assistant/tools-read/
- **Thread:** None
- **Issue:** [#177](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/177)

## What

Implement the model-callable read-only tools that answer GeoWathiq data questions about assets, categories, dashboard indicators, and map assets by calling the existing exported `assets`, `categories`, and `dashboard` services with the server-injected user context.

**Out of scope:** Write-proposal tools ([TASK-070](TASK-070-assistant-write-proposal-tools.md)); memory tools ([TASK-065](TASK-065-assistant-memory-tools.md)); binding tools to the OpenCode host or per-turn context injection ([TASK-071](TASK-071-assistant-tool-bridge.md)); direct SQL, repository/entity imports, or new aggregation rules; photo upload/removal; soft-deleted asset restore or purge.

## Why

[PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md) requires the assistant to answer questions about assets, categories, map distribution, statuses, and dashboard indicators only from live GeoWathiq data, and [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md) requires every read to follow the signed-in user's permissions and the existing visibility rules. [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md) and [ARCH-049](../ARCHITECTURE.md#arch-049) require thin in-process handlers calling exported services rather than duplicating SQL or business rules.

## How

1. Create `backend/src/modules/assistant/tools/assistant-read.tools.ts` exposing tool definitions and handlers whose names match the read tool names in the [TASK-063](TASK-063-assistant-locked-down-agent-definition.md) allowlist. Cover at least: list/search/filter assets (using the existing asset list query contract, including Arabic-normalized search, status/category/date filters, sorting, and clamped pagination), get one asset's details by id or asset number, list categories with counts, dashboard indicators (total, per-category counts, per-status counts with zero filling), and map feed/filter queries.
2. Each handler takes the server-injected context `{ userId, role }` from the per-turn tool context and passes it to the existing exported services (`AssetsService`, `AssetsSearchService`, `CategoriesService`, `DashboardService`, or the exact exported methods they provide) without importing their repositories/entities or writing SQL. No handler accepts a user id, role, or permission override from model arguments.
3. Keep tool inputs small and validated (existing DTO/validation conventions and shared limits where applicable): unknown filters or invalid ids return a clear, safe tool error; no stack traces, SQL, file paths, password hashes, session data, or other users' data are returned. Tool results use compact structured data and clearly tell the model when zero results were found; no truncated result silently claims completeness.
4. Return non-deleted data only under the existing asset visibility rules and make sure Viewer and System Admin calls for the same query are evaluated against their role through the same service paths as the HTTP API; no assistant-specific visibility bypass exists.
5. Add deterministic unit tests under `backend/test/assistant/tools-read/` with mocked exported services (or the test database) verifying: each read tool delegates to the existing service with the server-injected user; model-supplied `userId`/`role` fields are ignored; search/filter/sort/pagination and zero-filled dashboard counts match the existing service contract; errors from services are mapped to safe tool errors; no repository, entity, or raw SQL imports exist in the tool file; no write method of any service is called.
6. Run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a signed-in user and a question about assets, **When** the model calls the asset read tools, **Then** results come from the existing asset services with the same search, filter, sort, pagination, and soft-delete visibility rules as the registry screen.
- **Given** a question about categories, dashboard indicators, or map assets, **When** the model calls the corresponding read tools, **Then** results match the existing category, dashboard (total, every category, all three statuses with zeros), and map feed contracts.
- **Given** a Viewer or System Admin, **When** either uses read tools, **Then** reads follow that user's permissions through the existing services and no assistant-specific bypass exists.
- **Given** model arguments containing another user's id or a role override, **When** a read tool runs, **Then** the supplied values are ignored and only the server-injected context is used.
- **Given** a tool handler, **When** its imports are inspected, **Then** it uses only exported module services and shared helpers, with no repository/entity imports, no duplicated SQL or aggregation logic, and no service write calls.
- **Given** an invalid argument or service error, **When** a read tool fails, **Then** it returns a safe tool error without internal details or sensitive data.
- **Given** the new deterministic tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes

None

## Implementation record

- **Started:** 2026-12-24
- **Finished:** 2026-12-24
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/tools/assistant-read.tools.ts | Created | Five read-only allowlisted tool definitions and handlers delegating to the existing `AssetsService.getAsset`, `AssetsSearchService.list`/`map`, `CategoriesService.listOptions`, and `DashboardService.getSummary` methods; validates inputs with the existing DTO rules, strips model-supplied identity fields, validates the server context, and maps failures to fixed safe errors and explicit zero-result flags (How steps 1–4) |
| backend/test/assistant/tools-read/jest.config.json | Created | Jest configuration for the deterministic read-tool suite (How steps 5–6) |
| backend/test/assistant/tools-read/assistant-read.tools.spec.ts | Created | Mocked-service tests for tool names/schemas, asset/category/dashboard/map delegation, clamped pagination and zero results, Viewer and System Admin shared service paths, identity-override ignoring, invalid/unknown arguments, invalid context, and safe error mapping (How step 5) |
| backend/test/assistant/tools-read/assistant-read-tools.boundaries.spec.ts | Created | Static source checks for allowed service-only imports, no repository/entity/SQL imports or queries, no write-method calls, and no confirm/cancel/execute/approve or memory/other tool names (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a signed-in user and a question about assets, When the model calls the asset read tools, Then results come from the existing asset services with the same search, filter, sort, pagination, and soft-delete visibility rules as the registry screen | `assistant-read.tools.spec.ts > delegates asset list queries to AssetsSearchService with the DTO contract, clamped pagination, and zero-result flag`; `gets one asset by id or exact asset number and reports a safe not-found error` | Pass |
| 2 | Given a question about categories, dashboard indicators, or map assets, When the model calls the corresponding read tools, Then results match the existing category, dashboard (total, every category, all three statuses with zeros), and map feed contracts | `assistant-read.tools.spec.ts > delegates categories with counts, dashboard indicators with all statuses and zeros, and the map feed`; `explicitly flags zero results for every list-style tool` | Pass |
| 3 | Given a Viewer or System Admin, When either uses read tools, Then reads follow that user's permissions through the existing services and no assistant-specific bypass exists | `assistant-read.tools.spec.ts > ignores model-supplied identity, role, and permission fields and evaluates both roles through the same service path`; `assistant-read-tools.boundaries.spec.ts > calls only read methods of the asset, category, and dashboard services` | Pass |
| 4 | Given model arguments containing another user's id or a role override, When a read tool runs, Then the supplied values are ignored and only the server-injected context is used | `assistant-read.tools.spec.ts > ignores model-supplied identity, role, and permission fields and evaluates both roles through the same service path`; `rejects an invalid or missing server context before calling any service` | Pass |
| 5 | Given a tool handler, When its imports are inspected, Then it uses only exported module services and shared helpers, with no repository/entity imports, no duplicated SQL or aggregation logic, and no service write calls | `assistant-read-tools.boundaries.spec.ts > is a thin adapter over the existing exported module services with no repository, entity, raw SQL, or normalizer imports`; `calls only read methods of the asset, category, and dashboard services` | Pass |
| 6 | Given an invalid argument or service error, When a read tool fails, Then it returns a safe tool error without internal details or sensitive data | `assistant-read.tools.spec.ts > returns clear validation errors for invalid or unknown arguments before calling any service`; `maps service exceptions to fixed safe tool errors without internal details` | Pass |
| 7 | Given the new deterministic tests, backend type check, lint on changed files, and format check, When they run, Then all pass | Jest read-tool suite: 2 suites / 12 tests passed; backend `tsc --noEmit`: passed; ESLint on changed TypeScript files: passed; Prettier check on changed files: passed | Pass |

Commands run: `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config test/assistant/tools-read/jest.config.json --runInBand` : 2 suites / 12 tests passed; `.\node_modules\.bin\tsc.cmd --noEmit` : passed; `.\node_modules\.bin\eslint.cmd src/modules/assistant/tools/assistant-read.tools.ts test/assistant/tools-read/assistant-read.tools.spec.ts test/assistant/tools-read/assistant-read-tools.boundaries.spec.ts` : passed; `.\node_modules\.bin\prettier.cmd --check src/modules/assistant/tools/assistant-read.tools.ts test/assistant/tools-read/assistant-read.tools.spec.ts test/assistant/tools-read/assistant-read-tools.boundaries.spec.ts` : passed; `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` : completed; `python .agents/skills/spec-driven-development/scripts/sdd_check.py check` : 0 errors.

### Deviations
- None. Exact asset-number lookup uses `AssetsSearchService.list({ search: assetNumber, sort: 'relevance' })` and requires an exact case-insensitive `assetNumber` match, because the existing asset service exposes no direct lookup-by-asset-number method and the relevance contract ranks exact asset-number matches first. No direct data access or new search rule was added.

### Follow-ups
- The new `backend/test/assistant/tools-read/` suite runs through its dedicated Jest config like the existing `backend/test/assistant/tools-memory/` suite; the default `yarn test` config only covers `src/`. A package script can be added later if desired.
