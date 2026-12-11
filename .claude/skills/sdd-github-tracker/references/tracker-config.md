# SDD/tracker.md (fixed structure)

````markdown
# GitHub tracker

- **Enabled:** yes
- **Repo:** owner/name
- **Branch:** main
- **Sub-issues:** native

## Notes
- Source of truth: the files in SDD/. GitHub mirrors them.
- Managed labels: sdd, type:*, kind:*, status:*, stage:*.
````

- **Enabled:** `yes` or `no`. When `no` (or the file is absent) nothing is synced and the checker does not warn about missing issues.
- **Repo:** `owner/name`, confirmed with the user.
- **Branch:** the default branch used for links to the record files (from `gh repo view`).
- **Sub-issues:** `native` (gh 2.94.0 or newer: `--parent`, `--add-sub-issue`), `api` (REST through `gh api`), or `tasklist` (checkbox list in the parent body; degraded).
