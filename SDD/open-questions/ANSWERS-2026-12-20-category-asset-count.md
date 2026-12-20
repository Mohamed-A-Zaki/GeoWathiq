# Owner answer - Category asset count clarification - 2026-12-20

- **Status:** Recorded
- **Date:** 2026-12-20
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report with a `/categories` screenshot, followed by a written choice answer in a structured choice prompt in the OpenCode session
- **Related:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [components.md](../design-system/components.md), [TASK-021](../tasks/TASK-021-categories-administration-frontend.md), [TASK-058](../tasks/TASK-058-category-asset-count-clarification.md), [Tasks](../tasks/README.md)
- **Baseline:** v2

> A recommendation is not a decision. The answers below are the technical owner's written choices for the reported category count problem. Application code changes happen one task at a time after the task is `Ready` and claimed.

## Reported problem

On 2026-12-20 the technical owner reported that `/categories` shows **1,010** in the assets count column with the "In use" badge for every category, while the visible assets per category are **1,000**, and asked for the number to be reviewed and verified.

## Verification

Live query of the local `geowathiq` demo database confirmed:

| Scope | Non-deleted (visible) assets | Soft-deleted assets | Total asset records |
|---|---:|---:|---:|
| Each of the 10 categories | 1,000 | 10 | 1,010 |
| All categories | 10,000 | 100 | 10,100 |

The backend `assetCount` in `categories.service.ts` counts every asset row in the category, including soft-deleted assets. This is deliberate so the "In use" badge and the delete block match [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), which requires a category with any asset record (including a soft-deleted asset) to remain in use and undeletable (also [PRD-018](../prds/PRD-018-asset-soft-deletion.md)). The count is therefore correct for the in-use rule, but the column label "Assets" / "عدد الأصول" does not explain that soft-deleted assets are included.

## Triage

| # | Finding | Route |
|---|---|---|
| 1 | `/categories` assets count includes soft-deleted assets (1,010 = 1,000 visible + 10 soft-deleted) while the column label does not say so | Works as specified for the in-use rule ([PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md)); the ambiguity is a wording/clarity gap. Planned as Fix task [TASK-058](../tasks/TASK-058-category-asset-count-clarification.md): keep the 1,010 total and deletion behavior, and explain on the Categories page that the count includes soft-deleted assets that still block deletion. No backend, API, or deletion-rule change. |

## Questions

1. **Handling of the reported 1,010 count:** what should be done with the category asset count?

## Options offered and your choice

### Q1 - Category asset count

| # | Option | Recommended | Your choice |
|---|---|---|:---:|
| A | Show only the non-deleted count (1,000) in the assets column while keeping the in-use badge and deletion block based on all records including soft-deleted assets, and explain hidden assets in the delete dialog; requires a Fix task and a [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) clarification | | |
| B | Keep the 1,010 total as specified by [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) and clarify its meaning in the UI and design-system wording, with no behavior change | yes | x |
| C | Exclude soft-deleted assets from both the count and the deletion block; would change [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) and needs a new decision | | |
| D | Not decided yet | | |

**Outcome:** Option B chosen by the technical owner in writing on 2026-12-20. Planned as [TASK-058](../tasks/TASK-058-category-asset-count-clarification.md). No PRD, TDR, database, API, or deletion behavior changes; [components.md](../design-system/components.md) wording is clarified to state that the category asset count includes soft-deleted assets per [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md).
