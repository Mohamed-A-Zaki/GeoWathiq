# TASK-099: Prevent opposing pending-action lock orders

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** [TASK-098](TASK-098-assistant-action-eligibility.md)
- **Blocked by:** None
- **Sources:** [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [ARCH-052](../ARCHITECTURE.md#arch-052)
- **Touches:** backend/src/modules/assistant/services/assistant-pending-actions.service.ts, backend/test/assistant/pending-actions-confirm/assistant-pending-actions-confirm.e2e-spec.ts
- **Thread:** None
- **Issue:** [#206](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/206)

## What

Prevent opposing pending-action lock orders.

**Out of scope:** Changes to public APIs, schema, design tokens or unrelated behavior.

## Why

Proposal creation locks the conversation before updating pending rows. Cancellation and confirmation lock the action before touching the conversation, allowing a database deadlock.

## How

1. Exercise concurrent replacement and resolution with separate PostgreSQL connections. Lock the owned conversation before the pending row in each resolution transaction, matching creation. Check failure recording for the same ordering.

## Acceptance criteria

- **Given** the existing assistant contract, **When** the normal path runs, **Then** one valid serialized outcome is committed without deadlock for cancel and confirm.
- **Given** the existing assistant contract, **When** boundary and rejection cases run, **Then** superseded actions cannot execute and a missing conversation retains its error.
- **Given** the existing assistant contract, **When** verification runs, **Then** the integration suite verifies single execution and consistent transcript events.

## Blockers

None

## Open questions

None

## Planning decisions

Project owner, written project chat, 2026-12-27, answered "A" to confirm the full review and refactoring plan including separate Fix tasks. Derived from the listed sources and review evidence.

## Spec changes

None

## Implementation record

- **Started:** 2026-12-27
- **Finished:** 2026-12-27
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/services/assistant-pending-actions.service.ts | Changed | Added private `lockOwnedConversation(manager, userId, conversationId)` to lock the owned conversation before pending-row work; reused it in `createProposal`, and called it at the start of the `cancel`, `confirm`, and `recordExecutionFailure` transactions before locking or updating the pending row. |
| backend/test/assistant/pending-actions-confirm/assistant-pending-actions-confirm.e2e-spec.ts | Changed | Added PostgreSQL lock-hold/wait helpers and four regression tests covering cancellation, confirmation, and failure recording against a concurrent replacement proposal, plus superseded-action and missing-conversation boundary errors. |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the existing assistant contract, When the normal path runs, Then one valid serialized outcome is committed without deadlock for cancel and confirm. | Pre-fix reproduction: `assistant-pending-actions-confirm.e2e-spec.ts > serializes cancellation against a replacement proposal without deadlock`, `> serializes confirmation against a replacement proposal without deadlock`, and `> serializes failure recording against a replacement proposal without deadlock` failed with PostgreSQL deadlock (40P01). Post-fix: all three pass, together with the fourth new regression test (4 passed, 8 skipped in targeted run) and the full integration suite (24/24 suites, 293/293 tests). | Pass |
| 2 | Given the existing assistant contract, When boundary and rejection cases run, Then superseded actions cannot execute and a missing conversation retains its error. | `assistant-pending-actions-confirm.e2e-spec.ts > rejects superseded actions after a real replacement and keeps missing conversation errors` passes in the targeted run and full integration suite; the existing boundary tests also pass. | Pass |
| 3 | Given the existing assistant contract, When verification runs, Then the integration suite verifies single execution and consistent transcript events. | Full backend integration suite against isolated PostgreSQL 19 with PostGIS: 24/24 suites, 293/293 tests passed. The new tests assert one valid outcome per race, single pending/executed action state, and consistent transcript event kinds. | Pass |

Commands run: pre-fix reproduction targeted Jest run (3 deadlock failures, 1 pass); post-fix targeted Jest run `--config ./test/assistant/pending-actions-confirm/jest.config.json --runInBand -t "serializes|rejects superseded actions after"` : 4 passed, 8 skipped; full backend integration `node --env-file-if-exists=.env --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/jest-e2e.json --runInBand` : 24/24 suites, 293/293 tests passed; backend unit tests : 8/8 suites, 145/145 tests passed; `node ./node_modules/typescript/bin/tsc --noEmit` : passed; ESLint `node ./node_modules/eslint/bin/eslint.js "{src,apps,libs,test}/**/*.ts"` : passed; Prettier check on both changed files : passed.

### Deviations
- None.

### Follow-ups
- None.
