# TASK-040: E2E suites run in band

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `backend/package.json`
- **Thread:** None
- **Issue:** [#44](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/44)

## What
The backend e2e script runs Jest in band, so a last-admin test cannot demote an admin used by another suite.

**Out of scope:** Changing the shared test database/schema strategy or the last-admin test semantics.

## Why
[TASK-013](TASK-013-users-backend-and-admin-guards.md) review finding #4. `users.e2e-spec.ts` temporarily demotes every System Admin in the shared dev database, including admins created by `guards.e2e-spec.ts`; with parallel suites, the other suite can receive 403 during that window. [TDR-020](../tdrs/TDR-020-testing-strategy.md) requires Supertest e2e tests and [ARCH-033](../ARCHITECTURE.md#arch-033) places them in `backend/test/`. Serializing the suites removes the shared-state race without changing production code.

## How
1. In `backend/package.json`, append `--runInBand` to the `test:e2e` script; keep the existing `--env-file-if-exists=.env`, `--experimental-vm-modules`, and `--config ./test/jest-e2e.json` flags.
2. Do not change `backend/test/users.e2e-spec.ts` or the test database.
3. Run `yarn test:e2e`; confirm all four suites and 36 tests pass and the suites execute sequentially.
4. Confirm the explicit `yarn test:e2e --runInBand` command still passes.

## Acceptance criteria
- **Given** the `test:e2e` script, **When** it is inspected, **Then** it passes `--runInBand` to Jest.
- **Given** `yarn test:e2e`, **When** it runs, **Then** all e2e suites pass sequentially and no suite changes another suite's admin role while it is running.
- **Given** the existing `yarn test:e2e --runInBand` verification, **When** it is rerun, **Then** it still passes.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should the e2e shared-admin race be removed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Run Jest in band with `--runInBand` | Yes | Yes |
| B | Give the users suite a separate database/schema | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in the task-list confirmation. It is the smaller test-infrastructure change; a separate database/schema would be a larger follow-up.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/package.json | Modified | Appended `--runInBand` to the `test:e2e` script, keeping `--env-file-if-exists=.env`, `--experimental-vm-modules`, and `--config ./test/jest-e2e.json` (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the `test:e2e` script, when inspected, then it passes `--runInBand` to Jest | Read `backend/package.json` line 23: `... --config ./test/jest-e2e.json --runInBand` | Pass |
| 2 | Given `yarn test:e2e`, when it runs, then all e2e suites pass sequentially and no suite changes another suite's admin role while it is running | `yarn test:e2e` : 5 suites, 48 tests passed; Jest `--runInBand` runs suites serially in one process | Pass |
| 3 | Given the existing `yarn test:e2e --runInBand` verification, when rerun, then it still passes | `yarn test:e2e --runInBand` : 5 suites, 48 tests passed | Pass |

Commands run: `yarn test:e2e` : 5 suites / 48 tests passed (7.8 s); `yarn test:e2e --runInBand` : 5 suites / 48 tests passed (8.5 s); `yarn typecheck` : pass; `yarn lint` : pass.

### Deviations
- How step 3 expected "four suites and 36 tests". The backend now has five e2e suites (app, auth, guards, users, categories) and 48 tests, so the planned counts are stale; all suites still pass and `--runInBand` keeps them sequential. No plan or spec change needed.

### Follow-ups
- None.
