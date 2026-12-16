# Owner answers — additions — 2026-12-16

- **Status:** Recorded
- **Date:** 2026-12-16
- **Answered by:** Business owner (search relevance: BQ-039, BQ-040) and technical owner (quality matrix: TQ-013 to TQ-015; search relevance API contract: TQ-016, TQ-017), delivered in the OpenCode session
- **Channel:** Written answers to choice questions in the OpenCode session
- **Related:** [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md)
- **Baseline:** v2 additions after the 2026-12-16 [Business Analysis approval](APPROVALS-2026-12-16.md) and [Engineering Planning approval](APPROVALS-2026-12-16.md). The stage approvals are unchanged; these answers record three added decisions (one product decision and two technical decisions).

> A recommendation is not a decision. The answers below are the owners' written choices; each records the question ID, options offered, and the chosen option.

## 1. Business answers — search relevance (BQ-039, BQ-040)

| BQ | Question | Options offered | Answer |
|---|---|---|---|
| BQ-039 | How should search results be ordered by relevance? | A) Match-quality tiers: exact full match of asset name or asset number first, then prefix match, then partial match; ties newest registration first (recommended); B) Field priority only: name matches before asset-number matches, then newest first; C) Keep newest-first default and offer relevance as an explicit sort option; D) Not decided yet | **Option A** (recommended) |
| BQ-040 | When does relevance ordering apply? | A) Default while a search term is present and no column sort is chosen; choosing a column sort overrides it; clearing the search returns to newest first (recommended); B) Only as an explicit "Best match" sort option; C) Always when a search term is present, overriding a chosen column sort; D) Not decided yet | **Option A** (recommended) |

Recorded in: [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md).

## 2. Technical answers — quality matrix (TQ-013, TQ-014, TQ-015)

| TQ | Question | Options offered | Answer |
|---|---|---|---|
| TQ-013 | What does the quality matrix decide? | A) Risk-based checks by change type: matrix mapping change scope (specs/docs, copy/style, frontend behavior, backend/API, schema/data, cross-cutting) to minimum checks during editing, at task close, and at checkpoints (recommended); B) Document each feature/component's test layers without changing when checks run; C) One consolidated all-checks gate applied to every task/commit; D) Not decided yet | **Option A** (recommended) |
| TQ-014 | When does the full application suite run? | A) Only at defined checkpoints: feature completion or wave boundary and before trial delivery/acceptance, not on every edit or routine task (recommended); B) At the end of every task; C) On every edit/commit in the affected area; D) Not decided yet | **Option A** (recommended) |
| TQ-015 | What runs for a simple edit (copy or styling)? | A) Narrowest relevant check only: e.g. UI-only → affected component test + type-check/lint; specs/docs → no app tests (recommended); B) Fixed quick check (type-check + lint) on every edit; C) No checks while editing; all required checks at task close; D) Not decided yet | **Option A** (recommended) |

Recorded in: [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md).

## 3. Technical answers — search relevance API contract (TQ-016, TQ-017)

| TQ | Question | Options offered | Answer |
|---|---|---|---|
| TQ-016 | How should `GET /api/v1/assets` distinguish "no column sort chosen" from an explicit column sort? | A) Keep `sort` optional; omit it when no column is chosen and let the API apply relevance automatically while a search term is active and newest-first otherwise (recommended); B) Add a `relevance` value to the existing `sort` enum while keeping `created_at desc` as the default; the UI sends `sort=relevance` automatically while searching when no column sort is chosen; C) Add a separate boolean `relevance=true` parameter alongside `sort`/`order`; D) Not decided yet | **Option B** (`sort=relevance`) |
| TQ-017 | With `sort=relevance`, how should `order` be treated and what happens when there is no effective search text? | A) Ignore `order` when `sort=relevance`; with missing, empty, or whitespace-only search, fall back to `created_at desc` with 200 and no error (recommended); B) Ignore `order` when `sort=relevance`, but return 400 when there is no effective search text; C) Return 400 for `order` with `sort=relevance` and when there is no effective search text; D) Not decided yet | **Option A** (ignore `order` and fall back to newest-first) |

Recorded in: [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md). The TQ-016 and TQ-017 additions were answered after [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) was approved; they fix the API shape of the approved relevance ordering without changing its product rule.
