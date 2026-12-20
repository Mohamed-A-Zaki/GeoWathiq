# TDR-021: Linting and formatting with ESLint and Prettier

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md)

## Context
The codebase is maintained across tasks and threads, including AI-assisted implementation. Consistent lint, format, and type checks reduce defects and merge conflicts. The v1 repository already has ESLint and Prettier configured for both apps.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep ESLint and Prettier with type-aware rules and boundary enforcement | ✅ | ✅ |
| B | Formatting only, no lint rules |  | |
| C | Introduce a different toolchain |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep ESLint and Prettier in both apps, with TypeScript-aware rules, import boundary enforcement matching ARCHITECTURE.md, and formatting checks in the task verification commands. New code must pass lint, format check, and type-check before task completion.

## Options considered
### Option A: Keep ESLint and Prettier with type-aware rules and boundary enforcement (recommended)
- Pros: Detects defects and architecture boundary violations early; reuses v1 config; keeps diffs consistent.
- Cons: Tool configuration and lint runtime add overhead.
### Option B: Formatting only, no lint rules
- Pros: Less configuration.
- Cons: Missed defects and boundary violations.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Introduce a different toolchain
- Pros: Different conventions.
- Cons: Unnecessary churn and loss of working v1 configuration.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: consistent, reviewable code. Negative: lint fixes add implementation time. Follow-ups: root scripts for lint, format check, and type-check.

## Verification
Lint, format check, and type-check pass for both apps and fail on a deliberate boundary or type violation.

## Revisit when
Revisit if the toolchain becomes incompatible with a required dependency or adds excessive runtime.

## v1 traceability
v1 TDR-021; Reuse.
