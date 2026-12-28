# PRD-040: Performance and capacity targets

- **Status:** Superseded by [PRD-072](PRD-072-performance-and-capacity-targets.md)
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (owner directions D-01 and D-02 recorded); 2026-12-27 superseded by [PRD-072](PRD-072-performance-and-capacity-targets.md) (performance targets kept, automated performance harness removed)
- **Baseline:** v2 (superseded by [PRD-072](PRD-072-performance-and-capacity-targets.md); kept for traceability)
- **Feature:** None (project-wide)
- **Related:** [PRD-005](PRD-005-responsive-web-access.md), [PRD-022](PRD-022-asset-search-and-filtering.md), [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-041](PRD-041-supported-browsers.md)

## Context
The business brief names 50 users and 10,000 assets at launch. The owner clarified on 2026-12-16 that these numbers describe the initial usage volume, not the maximum capacity of the system, and do not mean that 50 simultaneous users are required. The owner set clear user-facing performance targets: page load within 3 seconds and search/filter within 2 seconds, under clear and documented test conditions.

## Options offered and your choice
Provided by the owner in the 2026-12-16 directions (D-01 and D-02); no options were offered.

## Decision
**Performance targets:**

- **Page load:** a page loads within **3 seconds**.
- **Search and filtering:** search or filter results appear within **2 seconds**.

Both targets apply under clear, documented test conditions. The conditions — including environment, data volume, network assumption, measurement points, and warm or cold state — are defined and recorded in Engineering Planning and the test plan. The targets are measured against those documented conditions; an undocumented environment is not a valid basis for acceptance.

**Capacity:**

- **50 accounts** and **10,000 assets** describe the initial usage volume.
- They are **not** the maximum capacity of the system; the product does not impose a hard cap at 50 accounts or 10,000 assets.
- They do **not** require 50 concurrent users; no concurrency target is set by these numbers.

The non-functional coverage of validation rules, input limits, performance, and security is tracked in [BUSINESS-ANALYSIS.md](../BUSINESS-ANALYSIS.md).

## Consequences
- The page-load and search/filter targets become testable acceptance requirements once the test conditions are documented.
- Architecture, indexing, storage, and performance testing are Engineering Planning decisions guided by these targets.
- Initial-volume figures are used to size realistic test data, not to reject growth beyond them.
- No concurrency requirement is derived from the 50 accounts figure unless a later owner decision sets one.

## Acceptance criteria
- **Given** the documented test conditions, **When** a page is loaded, **Then** it completes within 3 seconds.
- **Given** the documented test conditions, **When** a search or a filter is applied to the asset list or the map, **Then** the results appear within 2 seconds.
- **Given** the documented test conditions, **When** they are recorded, **Then** they state the environment, data volume, network assumption, and measurement method.
- **Given** a dataset with 50 accounts and 10,000 assets, **When** it is used for testing, **Then** it represents the initial usage volume rather than a maximum-capacity limit.
- **Given** more than 50 accounts or more than 10,000 assets, **When** the system is inspected, **Then** no product rule rejects the data solely because it exceeds those figures.
- **Given** the 50 accounts figure, **When** the requirements are checked, **Then** no 50-simultaneous-user requirement is asserted.
