# Owner answer - Asset details page layout balance - 2026-12-20

- **Status:** Recorded
- **Date:** 2026-12-20
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report on `/assets/:id` desktop layout (Arabic and English), followed by written choice answers in structured choice prompts in the OpenCode session
- **Related:** [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-045](../design-system/README.md#ds-045), [components.md](../design-system/components.md), [TASK-055](../tasks/TASK-055-asset-details-view-page.md), [TASK-057](../tasks/TASK-057-asset-details-balanced-layout.md), [Tasks](../tasks/README.md)
- **Baseline:** v2

> A recommendation is not a decision. The answers below are the technical owner's written choices for the reported layout problem. Application code changes happen one task at a time after the task is `Ready` and claimed.

## Reported problem

On 2026-12-20 the technical owner reported that on `/assets/:id` the second column contains only the short Status card with a large empty area below it, while the first column is very long and the cards/fields appear stacked under one another. Live inspection of the running app at 1366x900 confirmed the same measurements in Arabic and English: the first column (Basic information + Location on the map + Photo and notes) is about 1114px tall while the second column (Status) is only about 123px tall, leaving roughly 990px empty and making the page about 1272px of scroll height.

## Triage

| # | Finding | Route |
|---|---|---|
| 1 | `/assets/:id` desktop two-column layout leaves the side column almost entirely empty and the main column long | Defect in the read-only details page layout reusing the asset form grid ([PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-045](../design-system/README.md#ds-045), [components.md](../design-system/components.md)); route as a Fix task [TASK-057](../tasks/TASK-057-asset-details-balanced-layout.md) under the current design decision with the balanced two-column layout chosen by the technical owner. No new design-system decision and no spec edit. |

## Questions

1. **Routing of the layout report:** how should the reported `/assets/:id` layout imbalance be routed?
2. **Desktop layout for `/assets/:id`:** which card distribution should the page use at desktop width while staying one column below 980px?

## Options offered and your choice

### Q1 - Routing of the layout report

| # | Option | Recommended | Your choice |
|---|---|---|:---:|
| A | Record a new design-system decision for the details-page layout adjustment, then plan a Fix task | yes | |
| B | Treat the imbalance as a defect under the current [DS-045](../design-system/README.md#ds-045) and plan a Fix task without a new design-system decision | | x |
| C | Not decided yet | | |

**Outcome:** Option B chosen by the technical owner in writing on 2026-12-20 (the recommended option A was not chosen). No new design decision or spec change is recorded.

### Q2 - Desktop layout for `/assets/:id`

| # | Option | Recommended | Your choice |
|---|---|---|:---:|
| A | Balanced two columns: the main column keeps Basic information + Location on the map; the side column holds Status + Photo and notes; one column below 980px | yes | x |
| B | One full-width column: all cards stacked, with status merged into Basic information | | |
| C | Full-width Basic information (status inside) above side-by-side Location on the map and Photo and notes | | |
| D | Not decided yet | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20. Planned as [TASK-057](../tasks/TASK-057-asset-details-balanced-layout.md).

### Q3 - Stale card distribution wording in components.md

After implementation, the code review found that [components.md](../design-system/components.md) still described the old main/side card distribution (media in the main column, status in the side column), contradicting Q2 option A. The technical owner chose in writing on 2026-12-20 to align that wording with the chosen layout without a new design-system decision.

| # | Option | Recommended | Your choice |
|---|---|---|:---:|
| A | Update the [components.md](../design-system/components.md) card distribution wording to Q2 option A under the current [DS-045](../design-system/README.md#ds-045), and record it in [TASK-057](../tasks/TASK-057-asset-details-balanced-layout.md); no new DS decision | yes | x |
| B | Record a new design-system decision that changes the card distribution, then update components.md | | |
| C | Leave the wording as is and note the contradiction | | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-20. [components.md](../design-system/components.md) now places the media card in the side column after status; no new design-system decision was recorded.
