# PRD-072: Performance and capacity targets

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** None (project-wide)
- **Related:** [PRD-040](PRD-040-performance-and-capacity-targets.md) (superseded), [PRD-005](PRD-005-responsive-web-access.md), [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-041](PRD-041-supported-browsers.md) (superseded), [PRD-073](PRD-073-supported-browsers.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)
- **Sources:** Owner written directive of 2026-12-27 recorded in [ANSWERS-2026-12-27-remove-all-testing.md](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md)

## Context
The business brief names 50 users and 10,000 assets at launch. The owner clarified on 2026-12-16 that these numbers describe the initial usage volume, not the maximum capacity of the system, and do not mean that 50 simultaneous users are required. The owner set user-facing performance targets: page load within 3 seconds and search/filter within 2 seconds, under clear and documented conditions. [PRD-040](PRD-040-performance-and-capacity-targets.md) tied those conditions to an automated test plan and performance harness. On 2026-12-27 the owner directed that all testing be removed from the project end to end. The performance and capacity targets remain product requirements; only the automated test requirement is removed.

## Options offered and your choice

The owner did not choose among agent-offered options; the written directive of 2026-12-27 fixed the outcome below. The table records that outcome against the available alternatives for traceability.

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep the 3-second page-load and 2-second search/filter targets and the capacity statements; verify them by manual observation under documented local conditions with no automated test harness | ✅ | ✅ |
| B | Drop the performance targets and capacity statements entirely | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A is the recorded result of the owner's written directive of 2026-12-27 ([answers record](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md)).

## Decision
**Performance targets:**

- **Page load:** a page loads within **3 seconds**.
- **Search and filtering:** search or filter results appear within **2 seconds**.

Both targets apply under clear, documented conditions: the local trial environment (hardware, database on loopback, and data volume of 50 accounts and 10,000 assets unless a different dataset is stated), with cold or warm cache state labeled. When a task changes a page-load, search, or filter path, the implementer observes the affected flow in the running application under those conditions and records the observation (environment, dataset, cold/warm state, and result) in the task record. Automated performance tests, performance harnesses, and test evidence trees are not required and are not part of the project ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)).

**Capacity:**

- **50 accounts** and **10,000 assets** describe the initial usage volume.
- They are **not** the maximum capacity of the system; the product does not impose a hard cap at 50 accounts or 10,000 assets.
- They do **not** require 50 concurrent users; no concurrency target is set by these numbers.

The non-functional coverage of validation rules, input limits, performance, and security is tracked in [BUSINESS-ANALYSIS.md](../BUSINESS-ANALYSIS.md).

## Consequences
- The page-load and search/filter targets remain user-facing acceptance requirements, verified by documented manual observation rather than automated tests.
- Architecture, indexing, and storage decisions remain guided by these targets; the opt-in local demo seed at the initial volume remains available for manual observation.
- Initial-volume figures describe realistic data, not a hard limit; no product rule rejects data that exceeds them.
- No concurrency requirement is derived from the 50 accounts figure unless a later owner decision sets one.
- No automated performance harness, script, or evidence folder is kept or created.

## Acceptance criteria
- **Given** the running local trial application and the 50-account, 10,000-asset initial volume, **When** a page is loaded, **Then** it completes within 3 seconds in the observed run, and the observation records environment, dataset, and cold/warm state.
- **Given** the running local trial application and that dataset, **When** a search or filter is applied to the asset list or the map, **Then** results appear within 2 seconds in the observed run, and the observation records environment, dataset, and cold/warm state.
- **Given** a more than 50-account or more than 10,000-asset dataset, **When** the system is inspected, **Then** no product rule rejects the data solely because it exceeds those figures.
- **Given** the 50-accounts figure, **When** the requirements are checked, **Then** no 50-simultaneous-user requirement is asserted.
- **Given** any verification activity, **When** the repository and records are inspected, **Then** no automated performance test or test harness is required or created.
