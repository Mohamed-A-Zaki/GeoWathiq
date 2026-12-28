# Owner answer — test specification presentation — 2026-12-16

- **Status:** Recorded
- **Date:** 2026-12-16
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written chat message in the OpenCode session
- **Related:** `TEST-SPEC.md`, `TEST-CONDITIONS.md`, [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md), [Engineering plan package index](../engineering-plan/README.md)
- **Baseline:** v2 additions after the 2026-12-16 [Business Analysis approval](APPROVALS-2026-12-16.md) and [Engineering Planning approval](APPROVALS-2026-12-16.md), and after the [additions answers](ANSWERS-2026-12-16-additions.md). Those approvals and answers are unchanged.

> A recommendation is not a decision. The answer below is the owner's written choice.

## Question

How should the approved test specification be presented for navigation, knowing that the test rules are currently distributed across `TEST-CONDITIONS.md`, the testing and quality-matrix TDRs, the project and feature technical specifications, [accessibility.md](../design-system/accessibility.md), and the task files?

## Options offered and your choice

| # | Option | Your choice |
|---|---|---|
| A | Add one derived, non-normative `TEST-SPEC.md` overview/index that links the unchanged approved test sources; approved sources, stage gates, and task statuses do not change | ✅ |
| Not decided yet | Leave the presentation choice open | |

**Exact written answer:** "هختار A بالنسبة للتست سبيسيفيكيشن."

**Outcome:** Option A chosen by the technical owner on 2026-12-16.

## Recorded direction and limits

- `TEST-SPEC.md` is created as a derived overview and navigation index only.
- The approved test sources remain authoritative and unchanged: `TEST-CONDITIONS.md`, [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md), [PROJECT-TECHNICAL-SPEC.md §7](../engineering-plan/PROJECT-TECHNICAL-SPEC.md), the feature technical specifications, [accessibility.md](../design-system/accessibility.md), and the task acceptance criteria.
- This direction adds no requirement, threshold, environment, coverage percentage, or gate. It records no test result and claims no target has been tested or met.
- All 27 tasks remain `Not approved` pending their own written Q1 planning answers and Done dependencies; the features remain `Planning`.
- Any future change to testing rules, thresholds, the quality matrix, or a code-coverage policy needs a new recorded decision through the SDD steps; it must not be made by editing `TEST-SPEC.md`.

## Later decision (2026-12-27)

The owner's written directive recorded in [ANSWERS-2026-12-27-remove-all-testing.md](ANSWERS-2026-12-27-remove-all-testing.md) removed all automated testing, `TEST-SPEC.md`, and `TEST-CONDITIONS.md` ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)). Links to those removed files in this historical record are kept as plain text.
