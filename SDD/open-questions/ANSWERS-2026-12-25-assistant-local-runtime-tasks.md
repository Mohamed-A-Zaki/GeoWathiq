# Owner answer - AI assistant local runtime task planning - 2026-12-25

- **Status:** Recorded (task split, runtime path configuration, old-task handling, and [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) status answered; task files written)
- **Date:** 2026-12-25
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written choices in structured choice prompts in the OpenCode session after the architecture sync for the local OpenCode runtime was completed; final write confirmation was a written choice in the same session
- **Related:** [FEAT-005](../features/FEAT-005-ai-assistant.md), [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md), [ARCHITECTURE.md](../ARCHITECTURE.md), [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md), [TASK-082](../tasks/TASK-082-assistant-e2e-ui-mechanics.md), [TASK-086](../tasks/TASK-086-assistant-local-runtime-config-and-env.md), [TASK-087](../tasks/TASK-087-assistant-supervised-local-opencode-runtime.md), [TASK-088](../tasks/TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md), [TASK-089](../tasks/TASK-089-assistant-tool-catalog-and-loopback-bridge.md), [TASK-090](../tasks/TASK-090-assistant-opencode-tools-plugin-and-turn-token.md), [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md)
- **Baseline:** v2

> A recommendation is not a decision. The choices below are the technical owner's written answers to the task-planning questions for the approved local OpenCode runtime TDRs. They authorize writing the six planned task files and updating the task index; they do not start implementation.

## Context

The owner approved the local OpenCode runtime decisions in [ANSWERS-2026-12-25-assistant-local-opencode-runtime.md](ANSWERS-2026-12-25-assistant-local-opencode-runtime.md) and the architecture sync was completed on 2026-12-25. `TASK-081` remained `Blocked` on the external provider's HTTP 429 `provider.free-limit` response, and `TASK-082` remained `In progress` with its deterministic UI mechanics suite passing while its live-model browser flows could not be verified. Task planning was needed for the local-runtime replacement and for handling those old tasks.

## Questions and answers

### Q1 - Task split

**Question:** How should the local OpenCode runtime implementation be split into tasks?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Six tasks `TASK-086` to `TASK-091` as proposed: runtime configuration, supervised runtime, isolated home and locked-down agent, tool catalog and loopback bridge, plugin and per-turn token, and live-model verification (Recommended) | yes | x |
| B | Merge the work into four tasks | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 in a structured choice prompt. The six tasks and their scopes are recorded in [TASK-086](../tasks/TASK-086-assistant-local-runtime-config-and-env.md) to [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md).

### Q2 - Runtime executable and directory configuration

**Question:** Where should the backend find the `opencode` executable and the assistant runtime directory?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Optional `ASSISTANT_OPENCODE_BIN` (default `opencode` from `PATH`) and optional `ASSISTANT_RUNTIME_DIR` (unset means a backend-created isolated temporary directory per run) (Recommended) | yes | x |
| B | Require environment variables for both paths | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 in a structured choice prompt. Recorded in [TASK-086](../tasks/TASK-086-assistant-local-runtime-config-and-env.md).

### Q3 - Handling of the old live-test tasks

**Question:** What happens to `TASK-081` and `TASK-082` after the move to the supervised local OpenCode runtime?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Mark `TASK-081` `Superseded by TASK-091`; keep `TASK-082` `In progress` with its Sources updated to the new runtime, preserving the passing UI mechanics suite while live-model flows are owned by `TASK-091` (Recommended) | yes | x |
| B | Supersede both `TASK-081` and `TASK-082` | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 in a structured choice prompt. [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md) is `Superseded by TASK-091`; [TASK-082](../tasks/TASK-082-assistant-e2e-ui-mechanics.md) remains `In progress` with updated runtime Sources.

### Q4 - Status of `TASK-091`

**Question:** Should the live-model verification task be marked `Ready` with a documented external prerequisite or `Blocked` until the model/quota problem is resolved?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `Ready` with a documented external verification prerequisite | yes | |
| B | `Blocked` until the configured model/quota works | | x |
| C | Not decided yet | | |

**Outcome:** Approved: option B chosen in writing by the technical owner on 2026-12-25 in a structured choice prompt. [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) is `Blocked` by the configured provider's HTTP 429 `provider.free-limit` response and a missing working key/quota, and clears when the model/quota works or a new credential-source decision approves another provider path.

### Final write confirmation

**Question:** Confirm writing the task files and index changes with the above statuses?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Confirm: write the files (Recommended) | yes | x |
| B | Change something before writing | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 in a structured choice prompt. Task files [TASK-086](../tasks/TASK-086-assistant-local-runtime-config-and-env.md) to [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md), the updated [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md) and [TASK-082](../tasks/TASK-082-assistant-e2e-ui-mechanics.md) records, and the task and project indexes were written.

## Recorded outcomes

- `TASK-086` to `TASK-090` are `Ready` in this order: [TASK-086](../tasks/TASK-086-assistant-local-runtime-config-and-env.md) -> [TASK-087](../tasks/TASK-087-assistant-supervised-local-opencode-runtime.md) -> [TASK-088](../tasks/TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md) -> [TASK-089](../tasks/TASK-089-assistant-tool-catalog-and-loopback-bridge.md) -> [TASK-090](../tasks/TASK-090-assistant-opencode-tools-plugin-and-turn-token.md).
- [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md) is `Blocked` until the external model/provider quota or a working key/model with available quota exists; no live verification is claimed.
- [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md) is `Superseded by TASK-091`; its history and pre-flight implementation record are preserved.
- [TASK-082](../tasks/TASK-082-assistant-e2e-ui-mechanics.md) remains `In progress` with its deterministic mechanics suite preserved; live-model Playwright flows are owned by [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md).
- No decided spec was edited during this planning step. The implementation remains paused at the execution gate: only `Ready` tasks may start, one at a time, and none starts without the owner's instruction.
