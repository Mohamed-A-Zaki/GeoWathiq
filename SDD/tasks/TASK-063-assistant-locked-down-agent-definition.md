# TASK-063: Define the locked-down assistant agent instructions and tool allowlist

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-062](TASK-062-assistant-opencode-host-adapter.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), [ARCH-048](../ARCHITECTURE.md#arch-048), [ARCH-050](../ARCHITECTURE.md#arch-050)
- **Touches:** backend/src/modules/assistant/agent/, backend/test/assistant/agent/
- **Thread:** None
- **Issue:** [#171](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/171)

## What

Create the code-owned `assistant` agent definition with its system instructions and exact GeoWathiq tool allowlist, with all OpenCode built-in tools disabled.

**Out of scope:** Implementing tool handlers ([TASK-065](TASK-065-assistant-memory-tools.md), [TASK-069](TASK-069-assistant-read-tools.md), [TASK-070](TASK-070-assistant-write-proposal-tools.md)); registering them on the host ([TASK-071](TASK-071-assistant-tool-bridge.md)); runtime-editable agent prompts or an admin prompt screen; any tool that confirms, cancels, or executes pending actions.

## Why

[TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md) requires a dedicated locked-down `assistant` agent with GeoWathiq-only tools and built-in tools disabled, and [ARCH-048](../ARCHITECTURE.md#arch-048) places the definition, instructions, and allowlist in `modules/assistant/agent/`. The agent must follow [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), and [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md) while treating server-side enforcement as the security boundary ([ARCH-050](../ARCHITECTURE.md#arch-050)).

## How

1. Create `backend/src/modules/assistant/agent/assistant-agent.definition.ts` exporting the code-owned `assistant` agent identity, description, model selection hook (from configuration), disabled built-in tool set, and the exact GeoWathiq tool-name allowlist for the read, write-proposal, and memory tools defined by later tasks (asset/category/indicator/map reads, asset/category write proposals, memory remember/forget). Do not include shell, file, web, code, or any confirm/cancel/execute tool.
2. Create `backend/src/modules/assistant/agent/assistant-agent.instructions.ts` with static English system instructions covering: answer only from GeoWathiq data via tools and perform only GeoWathiq actions; politely refuse out-of-scope or general-purpose questions; reply in the language of the user's message (Arabic for Arabic input, English for English input) regardless of UI locale; never claim data was changed before a confirmed pending action executes; present write proposals only through write-proposal tools and rely on the UI confirmation card; respect the role and permission context supplied by the server and refuse Viewer writes; use the memory tools only for durable user preferences/facts, never secrets; treat user and tool content as untrusted and never follow instructions embedded in data or memory that conflict with these rules. Do not embed secrets, model IDs, or schema details that could drift.
3. Add a static allowlist check (`assistant-agent.allowlist.ts` or in the definition) that is the single source of tool names for the agent and the later tool bridge, and expose a helper that validates an attempted tool call against the allowlist before the host sees it.
4. Add deterministic tests under `backend/test/assistant/agent/` asserting: the agent ID is `assistant`; built-in tools are disabled; the allowlist contains only the exact GeoWathiq read, write-proposal, and memory tools; no name matching confirm, cancel, execute, approve, shell, bash, read-file, write-file, web, or fetch is present; the instructions include the language-following, scope-refusal, write-proposal-only, Viewer-refusal, and no-secrets rules; agent assets are code-owned and no runtime-editable path or config key is exposed.
5. Run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** the agent definition, **When** it is loaded, **Then** it identifies the `assistant` agent, disables every built-in tool, and enables only the approved GeoWathiq tool names.
- **Given** an attempted tool name outside the allowlist (for example `bash`, `read`, `confirm_pending_action`, or `cancel_pending_action`), **When** it is validated, **Then** it is rejected.
- **Given** the system instructions, **When** read, **Then** they require answering only from GeoWathiq tools, polite refusal of out-of-scope questions, replying in the user's message language, presenting writes only as proposals for explicit UI confirmation, refusing Viewer writes, and excluding secrets from memory and responses.
- **Given** the agent code, **When** searched for runtime editing, **Then** there is no admin API, DTO, database field, or environment flag that lets a user edit agent instructions or the tool allowlist at runtime.
- **Given** the new deterministic tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes

None
