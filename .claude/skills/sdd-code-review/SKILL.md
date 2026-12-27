---
name: "sdd-code-review"
description: "Spec-aware senior code review for projects built with the spec-driven development framework: reviews a task's changes, a feature, a diff, a PR, or files against the task's acceptance criteria, the architecture rules, TDRs, database design and design system, plus real bugs, security and performance risks. Every finding is proven with a concrete failure scenario and routed (fix task, spec change, or note). Read-only. Use after a task is implemented, before closing a feature, or when the user says review."
---

# SDD Code Review

Review code the way a careful senior engineer would, with one addition: in this framework the specs are the contract. Find the defects that would actually hurt users or the team, prove each one, say nothing you cannot back up, and tell the user where each finding must go (a fix task, a spec change, or just a note).

This skill is **read-only**. It never edits code, specs, or tasks. To act on the findings the user says "create fix tasks from this review", which goes to `task-planner` through the `spec-driven-development` skill.

## Language

Talk to the user in the language they write in. Findings and code references stay in English (paths, identifiers, spec IDs).

## Scope

Review what the user names:

- **`review TASK-NNN`**: the files in that task's Implementation record (the Files table) and their diff.
- **`review FEAT-NNN`**: the files of every Done task of the feature, once, together.
- **Files, a PR, or a commit range**: as named. For a GitHub PR, `gh pr diff <n>` and `gh pr view <n>` give the diff and the stated intent.
- **Nothing named**: the uncommitted and staged changes (`git diff HEAD`); if empty, the current branch against its base (`git diff $(git merge-base HEAD origin/HEAD)...HEAD`).

Read the diff in context: the surrounding functions, the callers of anything whose contract changed, and the checks or records that cover it (automated tests only where the approved verification policy keeps them). Most real bugs live where changed code meets unchanged code.

## Read the contract first (cheaply)

When the project has `SDD/`, read, in this order, and only what the review needs:

1. The task file (`SDD/tasks/TASK-NNN-*.md`): What, Out of scope, Touches, Acceptance criteria, Sources.
2. Only the spec items cited in Sources (follow their links or anchors; read the section, not the whole file), plus the `SDD/ARCHITECTURE.md` rules for the paths touched (placement, naming, dependency matrix).
3. For a feature review, the feature file and its tasks' README rows.

Skip generated files, lockfiles, and snapshots. If there is no `SDD/` folder, skip to the standard priorities and say the spec check was not possible.

## What to look for, in priority order

0. **Spec conformance** (this framework's first check):
   - Every acceptance criterion has code that implements it and a recorded check that would fail without it: build/type-check/lint/format output or concrete manual/runtime steps under a no-testing TDR, or an automated test only where the approved TDR keeps testing.
   - Nothing outside the task's What and Touches was changed (scope creep) and the Out-of-scope list is respected.
   - Architecture: files are where the placement rules say, names follow the conventions, imports respect the dependency matrix and public entry points.
   - TDRs: the chosen libraries, versions, and patterns are used; none were swapped.
   - Data: table, column, and enum names and constraints match `SDD/DATABASE.md`.
   - UI: design-system tokens and components are used; no hardcoded colors, spacing, or strings the system defines; RTL and accessibility rules are respected.
   - Numbers and rules from the PRDs are not duplicated or altered in code (limits, fees, durations come from their single source).
1. **Correctness.** Wrong results, unhandled paths, broken contracts with callers, missing `await`, race conditions, off-by-one, empty/null inputs, error handling that swallows failures, migrations that break existing data.
2. **Security.** Untrusted input reaching SQL, shell, HTML, file paths or URLs; missing authorization on a new route or action; secrets in code or logs; data exposed to the wrong user.
3. **Reliability and performance.** N+1 queries, unbounded queries or loops, work in hot paths, resource leaks, retries without backoff, missing timeouts on network calls.
4. **Verification.** New behavior with no recorded check (build/type-check/lint/format or manual/runtime observation), or, only when the approved TDR keeps automated testing, new behavior without a test, tests that cannot fail, tests that assert implementation instead of behavior. Under a no-testing policy (e.g. [TDR-045](../../../SDD/tdrs/TDR-045-no-automated-testing-policy.md)), a newly added or restored test file, fixture, harness, test-only dependency/config, or evidence folder is itself a finding: never recommend adding tests, recommend a check the policy allows.
5. **Design.** Only when it will cause real cost: logic in the wrong layer, duplication of an existing helper, a new dependency that is not needed.

Skip style and naming nits unless the user asks for them or the project has no formatter and the issue misleads readers.

## Verify before you report

For every candidate finding, write the concrete failure: the input or state, and the wrong output, crash, leak, or spec violation it produces. If you cannot construct one, drop the finding or label it a question. When a quick check settles it (running an approved build/type-check/lint command or a manual runtime check, grepping callers, reading the called function), do the check. One confirmed bug is worth more than ten plausible ones.

Separate issues the change introduces from issues that were already there. Pre-existing problems get a short mention, never a blocker.

## Route every finding

Decide where each finding must go, and say it:

- **Implementation defect** (the code does not do what an Approved spec says): `Fix task`.
- **Spec gap or conflict** (the code does what the spec says, but the spec is missing a rule, ambiguous, or contradicts another): `Spec change`, through the change flow. Never recommend working around a spec in code.
- **Structure problem with no behavior change** (duplication, nesting, naming): `Refactor task`.
- **Note** (low value, pre-existing): no action.

## Output

```
Code review: <what was reviewed> (<TASK-NNN / FEAT-NNN if any>)

Spec conformance
- AC1 <short> : covered (<command or manual/runtime check>) | not implemented | not verified
- Scope: <within Touches | outside: path>
- Architecture / TDR / data / design system: <ok | finding #n>

Blocking
1. [bug|spec|sec] <claim> (path:line)
   Failure: <input/state> -> <wrong result>
   Fix: <specific change>
   Route: Fix task | Spec change

Should fix
2. [perf|verify|sec|design] ... Route: ...

Pre-existing (not introduced here)
- ...

Verdict: Approve | Approve with fixes | Request changes
Next: say "create fix tasks from this review" to turn the findings into tasks.
```

Use `path:line` for every finding and the spec ID (as a link when you know the file) for every spec finding. If nothing survives verification, say so plainly and name what you checked; do not pad the review with praise or filler findings. Keep the report short: no restating of the diff, no listing of what is fine beyond the conformance lines.
