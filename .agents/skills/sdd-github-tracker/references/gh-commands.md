# gh commands used

Verify the installed gh supports a flag before relying on it: `gh issue create --help | grep -- --parent`. Do not invent commands.

## Checks
```bash
gh --version
gh auth status
gh repo view --json nameWithOwner,defaultBranchRef,hasIssuesEnabled,url
```

## Labels (from `sdd_check.py labels`, tab-separated: name, color, description)
```bash
python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py labels | while IFS=$'\t' read -r name color desc; do
  gh label create "$name" --color "$color" --description "$desc" --force
done
```

## Fetch (once per sync)
```bash
gh issue list --state all --limit 1000 \
  --json number,title,state,labels,body,url,stateReason,parent > /tmp/sdd-issues.json
python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py tracker-diff /tmp/sdd-issues.json
```

## Create (body written to a temporary file)
```bash
gh issue create --title "[TASK-003] Loan form" --body-file /tmp/body-TASK-003.md \
  --label sdd --label type:task --label kind:build --label status:ready --parent <feature-issue-number>
# prints the new issue URL; the number is the last path segment
python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py set-issue TASK-003 <number>
```
The plan (`sdd_check.py tracker --json`) contains each entry's `title`, `labels`, `body`, `state`, `reason`, and `parent_issue`.

## Update, link, close
```bash
gh issue edit <n> --title "..." --body-file /tmp/body.md --add-label status:done --remove-label status:in-progress
gh issue edit <n> --parent <parent-number>
gh issue comment <n> --body-file /tmp/summary.md
gh issue close <n> --reason completed          # Done
gh issue close <n> --reason "not planned"      # Cancelled or Superseded
gh issue reopen <n>                            # only after a DRIFT decision
```

## Sub-issue modes
- **native** (gh 2.94.0 or newer): `--parent <n>` on create or edit; `gh issue edit <parent> --add-sub-issue <child>`; read relationships with `gh issue view <n> --json parent,subIssues,subIssuesSummary`.
- **api** (older gh, REST): get the child's numeric id, then add it under the parent.
  ```bash
  child_id=$(gh api repos/<owner>/<repo>/issues/<child> --jq .id)
  gh api -X POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=$child_id
  ```
  Verify with `gh api repos/<owner>/<repo>/issues/<parent>/sub_issues`. Creating or removing many sub-issues quickly can trigger secondary rate limits: go sequentially.
- **tasklist** (last resort): append `- [ ] #<child>` lines to the parent issue body with `gh issue edit <parent> --body-file ...`. Progress shows on the parent but there is no real hierarchy; tell the user it is degraded.

Relationships need GitHub.com or GitHub Enterprise Server 3.19 or newer.
