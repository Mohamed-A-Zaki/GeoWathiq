# Process record: business-first baseline reset (v2)

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (owner direction D-05: stage approvals, Product Design independence, parallel engineering, traceability/reuse, measurement); 2026-12-27 (owner written directive: all automated testing removed; no-testing policy in [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md))
- **ID:** PROC-001 (process record, outside the product ID series)
- **Owner:** Project owner
- **Branch:** `baseline/v2`
- **Archived baseline:** tag [`v1-baseline`](https://github.com/Mohamed-A-Zaki/GeoWathiq/tree/v1-baseline) (main at commit `d5ab97a`)
- **Related:** [BUSINESS-BRIEF.md](BUSINESS-BRIEF.md), [tracker.md](tracker.md), [ANSWERS-2026-12-16.md](open-questions/ANSWERS-2026-12-16.md), [BUSINESS-ANALYSIS.md](BUSINESS-ANALYSIS.md)

## Context

The v1 baseline was produced as a complete specification and implementation: 37 PRDs, 21 TDRs, 14 database decisions, 32 design-system decisions, 39 architecture decisions, and 92 tasks, all recorded as approved or done, with a working prototype in `backend/`, `frontend/`, and the v1 `e2e/` folder (the test tooling and evidence were later removed on 2026-12-27 under the no-testing policy below).

The project owner reviewed the process and found a **process defect, not a code-quality defect**: business decisions were proposed, recorded as approved, and implemented without a written confirmation from the client or the business owner. Several decisions went beyond the business brief (for example, the sign-in identifier, the forced initial password change, account deletion rules, the 50 m nearby-asset warning, 10-row pagination, and the role-based landing page). The records also stated that "all assumptions were confirmed", while no confirmation record existed. A recommendation made by the implementer was treated as a decision.

The consequence is that the prototype may contain behavior the client never asked for, while some business rules may be missing or wrong. Building more on that baseline would repeat the defect.

This record does not claim that every v1 decision is wrong. It claims that **none of them is confirmed by the client**, so every one of them is a candidate to be re-confirmed, changed, or dropped.

## Decisions taken to set up the reset

| # | Question | Options offered | Choice |
|---|---|---|---|
| 1 | How to record the reset and build the new baseline? | A) New branch + archive tag; B) a supersede chain on the same baseline; C) a new repository | **A** |
| 2 | What happens to the existing code during the reset? | A) Freeze it as a prototype and reconcile it later; B) keep changing it in parallel; C) delete it and rebuild | **A** |
| 3 | Who answers and approves the open questions? | A) The client/business owner for business decisions, the technical owner for technical decisions; B) the client approves everything; C) business first, technical later | **A** |
| 4 | What happens to the existing GitHub issues? | A) Archive them and create new issues for the new baseline; B) reuse them; C) stop using the tracker | **A** |

## The confirmation gate

1. Every decision has an **owner**: the client or business owner for business decisions, the technical owner for technical decisions.
2. A decision is `Approved` only when the owner's **written answer** is recorded: who answered, the date, the channel, and the answer itself. A recommendation from the agent, a summary in a chat, or silence is not a decision.
3. A decision that is not confirmed is `Not approved` (or `Blocked`), with its options, recommendation, and owner recorded. Nothing is implemented on top of it.
4. Open questions are recorded with an ID (`BQ-NNN` for business, `TQ-NNN` for technical), the question, the options, the recommended option and why, the owner, the status, and the answer once received.
5. Implementation starts only after every decision the tasks depend on is `Approved` and the business owner has signed off the feature's PRDs.

## Process adjustments — 2026-12-16 (owner direction D-05)

On 2026-12-16 the business owner recorded five process directions in the same message as the second answer batch (see [ANSWERS-2026-12-16.md](open-questions/ANSWERS-2026-12-16.md), row D-05):

1. **Stage approvals, not per-question approval.** Do not require a separate approval for every question or routine action. Record the actual decisions as they are given and obtain the owner's approval for the major stages. This keeps the written-answer gate for decisions while avoiding unnecessary ceremony.
2. **Product Design is an independent stage.** Product Design begins after the business owner approves the Business Analysis stage. The 2026-12-16 answers approve the listed decisions, not the Business Analysis stage itself.
3. **Parallel engineering.** Engineering studies (TDRs and related technical work) may run in parallel with visual design review, provided the engineering approval required before implementation is not bypassed. No code is written until the required engineering and task gates are passed.
4. **Traceability and reuse.** Preserve traceability between earlier work and corrective tasks; do not lose history when archiving old tasks. Use impact analysis and reuse healthy components instead of rebuilding all specs or all code unnecessarily.
5. **Measurement.** Continue measuring actual time, tokens, cost, and rework, and evaluate the framework and skills during the correction cycle.

These directions adjust how the process is run; they do not change any approved product rule. The working method below is read with this section.

## No-testing policy — 2026-12-27 (owner written directive)

On 2026-12-27 the project owner directed in writing that all testing be removed from GeoWathiq end to end while the runtime application and product requirements stay intact ([answers record](open-questions/ANSWERS-2026-12-27-remove-all-testing.md), [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](prds/PRD-073-supported-browsers.md), [ARCH-077](ARCHITECTURE.md#arch-077) to [ARCH-081](ARCHITECTURE.md#arch-081)).

- No automated tests of any kind are created, kept, or required: no E2E, unit, integration, component, API, backend, database, accessibility, performance-harness, or live-model suites; no test folders, test files, fixtures, harnesses, test scripts, test-only dependencies, test configs, CI test jobs, or test evidence.
- Verification in every phase and task uses production builds, type checks, ESLint, Prettier where configured, the SDD checker (`linkify`, `index`, `check`) and Markdown review for specs/docs, and concise manual/runtime checks in the running application where feasible. Results and manual observations are recorded in the task Implementation record; a failed or not-run required check blocks `Done`.
- The page-load (≤3 s) and search/filter (≤2 s) performance targets and the current stable Chrome, Edge, Firefox, and Safari support remain product requirements, verified by documented manual observation rather than automated tools.
- Completed tasks, superseded decisions, and old answer records remain as history and are not rewritten; active guidance, tooling, and templates must not require tests.
- [TDR-020](tdrs/TDR-020-testing-strategy.md), [TDR-023](tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-043](tdrs/TDR-043-assistant-live-model-testing-groq-direct.md), [PRD-040](prds/PRD-040-performance-and-capacity-targets.md), and [PRD-041](prds/PRD-041-supported-browsers.md) are `Superseded`; `SDD/engineering-plan/TEST-SPEC.md` and `TEST-CONDITIONS.md` are removed. [TASK-114](tasks/TASK-114-remove-all-testing-tooling-and-evidence.md) removed the test tooling and evidence; [TASK-115](tasks/TASK-115-apply-no-testing-policy-to-sdd-docs-and-skills.md) applied this policy to SDD guidance and skills.

## Working method

| Phase | Work | Gate to the next phase |
|---|---|---|
| 0. Reset | This record, the archive tag, the branch, the business brief | The project owner confirms the reset record |
| 1. Business gaps | Read the brief, list gaps and ambiguities, write the client confirmation register | The register is complete and the project owner approves sending it |
| 2. Client answers | Collect written answers from the client/business owner; record who, when, and what | Every business question is answered or explicitly deferred |
| 3. Business analysis | Feature map, one PRD per decision, and the coverage/completeness analysis; each PRD cites its answer | The business owner approves the Business Analysis stage (stage approval, not per-question approval) |
| 4. Product Design and engineering | Product Design is an independent stage after Business Analysis approval. Engineering studies (TDRs, database, design system, architecture) may run in parallel with visual review; technical questions go to the technical owner | Visual design approved at its review; every technical decision `Approved` or explicitly deferred; the required engineering approval is passed before implementation |
| 5. Task reconciliation | Compare the prototype with the new specs; use impact analysis; classify each area Reuse, Adjust, Remove, or New; preserve traceability to earlier work and corrective tasks | The plan is complete and reviewed |
| 6. Implementation | Implement only the deltas on the existing code, reusing healthy components; verify with builds, type checks, lint, format, and concise manual/runtime checks (no automated tests) | Every task is done and verified |
| 7. Merge | Merge `baseline/v2` into `main`, update the README, re-enable the tracker | The project owner accepts the result |

Time, tokens, cost, and rework are recorded through these phases and used to evaluate the framework and skills during the correction cycle.

## What is wrong with the v1 process, specifically

1. **No recorded owner.** The PRDs said decisions were confirmed, but no record showed who confirmed them, when, or in which channel.
2. **Recommendation treated as decision.** An option recommended by the implementer was written as the chosen option without the client choosing it.
3. **Gaps filled by invention.** Where the brief was silent, the process produced a precise rule (a distance, a page size, a login identifier, a deletion policy) instead of an open question.
4. **Implementation before confirmation.** The prototype was built to completion on those records, so unconfirmed behavior became working code.
5. **No client-facing register.** The questions and their statuses lived only in chat summaries, not in a document the client could read, answer, and sign.

## What is kept

- The v1 specification set and task plan are archived at tag `v1-baseline`; they remain readable and are used as evidence in the gap analysis.
- The v1 prototype (`backend/`, `frontend/`) is kept on `main` and on `baseline/v2`. It is a **frozen reference**, not a specification. No new feature work is built on it until the new tasks are approved. (The v1 `e2e/` folder and test tooling were removed on 2026-12-27 under the no-testing policy.)
- Git history, pull requests, and the v1 GitHub issues are not deleted. The issues are archived (see [tracker.md](tracker.md)). Earlier work and corrective tasks stay traceable; history is not discarded when old tasks are archived.

## What is not allowed anymore

- Writing a PRD, TDR, database, design-system, architecture, or task record and marking it `Approved` without the owner's recorded answer.
- Treating an agent recommendation, a chat summary, or an implied preference as a decision.
- Starting implementation while a decision it depends on is unconfirmed.
- Editing an archived v1 record. If a new decision differs, it is a new record in the new baseline.

## Consequences

- The project slows down at the start, by design: the business answers come before the specs and the code.
- Some of the v1 prototype will be reused as is, some will be adjusted, and some will be removed. The classification happens in phase 5, not now.
- The final `main` carries the v2 baseline; the v1 baseline remains reachable through the `v1-baseline` tag.
- The GitHub tracker is paused until the new PRDs are approved; the v1 issues are archived, and new issues are created for the v2 baseline.

## Acceptance criteria

- **Given** the `baseline/v2` branch, **When** a reader opens `SDD/`, **Then** the only records present are the new baseline's records, and this file explains the reset and links the archive.
- **Given** a new spec record, **When** it is marked `Approved`, **Then** the record or its register line shows the owner, date, channel, and the exact answer.
- **Given** an unconfirmed question, **When** a task is planned, **Then** the task is `Not approved` or `Blocked`, never `Ready`.
- **Given** the `v1-baseline` tag, **When** a reader opens it, **Then** the complete v1 specs and prototype state are available.
- **Given** the Business Analysis stage, **When** the owner approves it, **Then** Product Design starts as an independent stage and engineering studies may run in parallel with visual review without bypassing the engineering approval required before implementation.
- **Given** the task reconciliation, **When** a component is classified, **Then** impact analysis and traceability to earlier work are recorded and healthy components are reused rather than rebuilt.
- **Given** a corrective cycle, **When** it closes, **Then** actual time, tokens, cost, and rework are recorded and the framework and skills are evaluated from them.
