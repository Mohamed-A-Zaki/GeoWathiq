# Owner answer - TASK-023 performance fixes - 2026-12-19

- **Status:** Recorded
- **Date:** 2026-12-19
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written choice answer in the OpenCode session
- **Related:** [Tasks](../tasks/README.md), [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md), [TASK-041](../tasks/TASK-041-self-host-ibm-plex-fonts.md), [TASK-042](../tasks/TASK-042-reduce-search-debounce-latency.md)
- **Baseline:** v2

## Question

The [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) checkpoint performance run on the clean trial dataset measured two misses against the approved thresholds: `page-load-dashboard-cold` (median 3065.6 ms / p95 4898.99 ms against 3000 ms) is dominated by the render-blocking Google Fonts stylesheet, and `list-combined-filters` (median 1984.5 ms / p95 2034.77 ms against 2000 ms) has no timing headroom even though the API responds in 18-26 ms. How should these two performance defects be routed?

## Options offered and your choice

| # | Option | Your choice |
|---|---|---|
| A | Create Fix task(s) for the external font dependency and the combined-filter headroom, implement them, rerun the checkpoint, then close [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) (Recommended) | x |
| B | Record the two misses as documented exceptions and close [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) Done | |
| C | Leave [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) In progress and record the misses without app changes | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-19. This approves planning and implementing [TASK-041](../tasks/TASK-041-self-host-ibm-plex-fonts.md) and [TASK-042](../tasks/TASK-042-reduce-search-debounce-latency.md) as Fix tasks before the final [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) checkpoint rerun and close.
