---
name: "sdd-github-tracker"
description: "Mirror the SDD hierarchy to GitHub with the GitHub CLI (gh): epics, features, and tasks as issues linked as sub-issues, kept in sync with the SDD files through the whole development cycle, with the issue numbers recorded in the project's files and README indexes. Also imports bugs, runtime failures, and review findings that appear as GitHub issues and tracks them against Fix and Refactor tasks. Use when the user says tracker, github, sync issues, create issues, or when SDD/tracker.md is enabled and the project state changed."
---

# SDD GitHub Tracker

Make GitHub show the same structure the project has in `SDD/`: **epics** contain **features**, features contain **tasks**, as issues and sub-issues, always up to date with the development cycle. The SDD files stay the source of truth; GitHub is a mirror that people can also use to report problems.

## Language

Talk to the user in the language they write in. Issue titles and bodies are in English (they come from the files).

## Principles

- **Files are the truth, GitHub mirrors.** Structure, titles, labels, status, and open/closed state come from `SDD/` records. Nothing in GitHub changes what a record says.
- **One issue per record.** Epic -> `EPIC-NNN`, feature -> `FEAT-NNN`, task (Build, Fix, Refactor) -> `TASK-NNN`. Each issue body starts with a hidden marker `<!-- sdd:id=... hash=... -->`, which is how the skill recognizes its issues and detects changes.
- **Hierarchy is real sub-issues:** task under its feature, feature under its epic.
- **Deterministic work is done by the checker**, not by reading files: it computes the desired issues (`tracker`), compares them with GitHub (`tracker-diff`), records issue numbers (`set-issue`), and prints the label scheme (`labels`).
- **Decisions are the user's.** The skill applies routine mirroring, but never closes, reopens, deletes, or re-links an issue against what a record says without asking.
- Never write secrets, tokens, or environment values into an issue. Never ask for a token in chat: authentication is `gh auth login`.

## Mapping

| SDD | GitHub |
|---|---|
| `EPIC-001` | Issue `[EPIC-001] <name>`, label `type:epic`, `stage:<status>` |
| `FEAT-001` | Sub-issue of its epic: `[FEAT-001] <name>`, `type:feature`, `stage:<status>` |
| `TASK-001` (Build, Fix, Refactor) | Sub-issue of its feature: `[TASK-001] <name>`, `type:task`, `kind:<kind>`, `status:<status>` |
| Done | Closed as completed |
| Cancelled, Superseded | Closed as not planned (comment which record replaced it) |
| Bug, runtime failure, review finding | A Fix task (label `origin:bug`, `origin:review`, or `origin:refactor`), or an imported issue linked to one |

The body of each issue is generated from the record: summary and scope (epics, features) or feature, kind, touches, sources, what, why, and the acceptance criteria as a checklist (checked when Done), plus a link to the record file in the repository. Labels and their colors: `references/labels.md`. Exact `gh` commands: `references/gh-commands.md`.

## Setup (`tracker setup`), once per project

1. **Check the tool.** `gh --version` must work; native sub-issue flags need gh 2.94.0 or newer (`gh issue create --help | grep -- --parent`). Otherwise use the `api` mode, then the `tasklist` mode as a last resort (see `references/gh-commands.md`), and say which one applies. `gh auth status` must succeed; if not, tell the user to run `gh auth login` and stop.
2. **Find the repository.** `gh repo view --json nameWithOwner,defaultBranchRef,hasIssuesEnabled,url`. If the project has no GitHub remote or Issues are disabled, say so and stop. Confirm the repository with the user as a choice (A: use `<owner/repo>` (Recommended); B: another repository (they type it); C: Not decided yet); never create a repository unless asked.
3. **Create the labels:** run `sdd_check.py labels` and create each label (`gh label create ... --force`, idempotent).
4. **Write `SDD/tracker.md`** from `references/tracker-config.md` (`Enabled`, `Repo`, `Branch`, `Sub-issues` mode). This is the only file this skill writes besides the `Issue` field and README column that `set-issue` maintains.
5. **Dry run.** Fetch the issues, run `tracker-diff`, and show the counts (how many to create). Ask one choice: A) create them now (Recommended); B) not yet; C) Not decided yet. Continue only on A.

## Sync (`tracker sync`)

1. **Fetch**: `gh issue list --state all --limit 1000 --json number,title,state,labels,body,url,stateReason,parent` into a temporary file outside the project (drop `parent` from the field list if this gh version rejects it).
2. **Diff**: `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py tracker-diff <file>`. It prints actions: `CREATE`, `UPDATE`, `LINK`, `PARENT`, `DRIFT`, `MISSING`, `ORPHAN`, `IMPORT`. With `--json` it gives the full data.
3. **Confirm when needed.** Routine actions (`CREATE`, `UPDATE`, `LINK`, `PARENT`) mirror changes the user already approved in SDD, so they are applied without asking, except the **first sync** and any sync that would create **more than ten issues**, which are confirmed first. `DRIFT`, `MISSING`, `ORPHAN`, and `IMPORT` always need a decision (below).
4. **Apply in order** (epics, then features, then tasks, so parents exist first):
   - `CREATE`: write the body to a temporary file, `gh issue create --title ... --body-file ... --label ... [--parent <n>]`, read the issue number from the printed URL, run `sdd_check.py set-issue <ID> <n>`, then refresh the plan (`tracker --json`) so children see their parent's number. A record whose state is closed is created and then closed (`gh issue close <n> --reason completed|"not planned"`).
   - `UPDATE`: `gh issue edit <n> --title ... --body-file ... --add-label ... --remove-label ...`; close when the record is Done, Cancelled, or Superseded. A Done task also gets one comment summarizing its Implementation record (result and the verification table) before closing.
   - `LINK`: `set-issue <ID> <n>`. `PARENT`: `gh issue edit <n> --parent <p>`.
   - Apply sequentially. If GitHub reports a rate limit, stop and report; re-running the sync is safe (it is idempotent).
5. **Verify**: run `tracker-diff` again; it should print "In sync" apart from pending decisions. Then `linkify`, `check`, `index`.
6. **Report** in two lines: counts (created, updated, closed, linked) and the links of new epics and features.

## Decisions the user makes (always as choices)

| Action | Meaning | Options |
|---|---|---|
| `DRIFT` | The issue is closed on GitHub, but the record says the work is not Done (often a merged PR closed it) | A) reopen the issue, the record is right (Recommended); B) the work is really done: verify it through `task-implementer`, which marks the task Done; C) Not decided yet |
| `MISSING` | A record's issue number no longer exists | A) recreate it (Recommended); B) clear the link (`set-issue <ID> --clear`); C) Not decided yet |
| `ORPHAN` | An issue carries a marker for a record that does not exist | A) close it as not planned with a comment (Recommended); B) leave it; C) Not decided yet |
| `IMPORT` | An open issue created outside SDD (a teammate, a tester, a user, CI) | Intake, below |

## Intake: issues that come from outside

Bugs, runtime failures, and review findings often arrive as GitHub issues, not as SDD records. For each `IMPORT` issue (read its title, body, and labels; keep it short):

1. Hand it to the **triage** of the `spec-driven-development` skill (Phase 3: defect, spec gap, works as specified, new requirement, structure problem). The user confirms the route as usual.
2. The route creates a record: a **Fix task** (defect), a spec change or new feature (change or addition flow), or a **Refactor task**. The planner puts the report in the task's **Why**, citing the issue (`#31`).
3. **Adopt the existing issue; do not create a duplicate.** Run `set-issue <TASK-ID> <n>`; the next sync rewrites its title, labels, and body from the record (the report text is kept through the task's Why) and places it under the right feature. Comment once on the issue: "Triaged as TASK-NNN (kind)".
4. Issues the user wants ignored get the label `sdd:ignore`; intake skips them.
5. Problems the user reports in chat, or failed builds, type checks, or CI runs found during development, follow the same triage; their Fix tasks get a new issue labeled `origin:bug` or `origin:review`, with a link to the task they relate to. Under a no-testing policy there are no test failures to import; legacy `origin:test` labels on historical issues stay as history.

## When the tracker runs in the lifecycle

When `SDD/tracker.md` has `Enabled: yes`, run a sync after each of these (the `spec-driven-development` skill triggers it after `index`):

| Event | Effect on GitHub |
|---|---|
| Feature map or epics created or changed | Epic and feature issues created or updated |
| A feature changes stage | `stage:*` label updated |
| Tasks planned | Task issues created as sub-issues of the feature |
| A task is claimed, started, blocked, or unblocked | `status:*` label updated |
| A task is Done | Comment with the verification summary; issue closed |
| A review or bug creates Fix or Refactor tasks | New task issues with an `origin:*` label |
| A spec change supersedes tasks | Old issues closed as not planned (comment: replaced by TASK-NNN, #M); new issues created |
| A feature or epic is Done | Issue closed |

Pull requests: name the branch `task-NNN-slug` and put `Closes #<issue>` (and `Part of #<feature issue>`) in the PR description when the user asks for a PR (`gh pr create`). When a PR merge closes an issue, the next sync reports it as `DRIFT` until the task is verified Done, which is the intended check.

## Status (`tracker status`, read-only)

Fetch and diff as in Sync, then report only counts and the decisions waiting; apply nothing. `sdd_check.py status` also shows how many records are linked to issues.

## What this skill never does

- Edit the content of specs, tasks, or features (only `SDD/tracker.md`, and, through `set-issue`, a record's `Issue` header line and the README `Issue` column).
- Delete issues, repositories, labels, or branches.
- Close, reopen, or re-parent an issue contrary to its record without a decision.
- Create issues for records that are not planned yet when the user has not enabled the tracker.

## Failure handling

- **Not authenticated:** tell the user to run `gh auth login`; stop.
- **No permission, Issues disabled, or no remote:** report the cause; stop.
- **A flag is rejected by an older gh:** switch the sub-issue mode (`api`, then `tasklist`), update `SDD/tracker.md`, and say so.
- **Rate limit:** stop, report how far it got; the sync can be re-run.
- **A record changed during the sync:** re-run `tracker-diff`; hashes make the sync idempotent.

## Token discipline

Use the checker's output; do not open records to build issue bodies. Fetch the issue list once per sync. Keep temporary files outside the project and delete them afterward.

## Stage approval rules (v2 process, owner directions D-05 / N-03)

- The written-answer gate applies to each decision, but **major stages are approved once per deliverable**, not per question, per record, or per routine action. Record the owner's written answers as given and request a written stage approval when the package is submitted (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications).
- **Product Design is an independent stage** after Business Analysis approval. **Engineering studies may run in parallel** with visual review, provided the engineering approval required before implementation is not bypassed.
- While a stage approval is pending, write proposed decisions as `Not approved` with their options, recommendation, owner, and verification. Never write `Approved` without the owner's recorded written answer.
- **Traceability and reuse:** link the v1 baseline or superseded decisions, classify affected parts as Reuse, Adjust, Remove, or New, and reuse healthy components and specs instead of rebuilding everything.
- **Measurement:** record actual time, tokens, cost, and rework separately where possible (human, AI, tool, total) in the project's measurement log.
- Stop and ask before moving from one major stage to the next, and run `sdd_check.py check` (0 errors) before advancing.
