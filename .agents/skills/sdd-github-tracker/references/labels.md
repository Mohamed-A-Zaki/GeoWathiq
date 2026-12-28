# Label scheme

Created once by `tracker setup` from `sdd_check.py labels` (name, color, description), with `gh label create "<name>" --color <color> --description "<description>" --force`. Labels with these prefixes are managed by the sync: `sdd`, `type:`, `kind:`, `status:`, `stage:`. Everything else (including `origin:*`, `bug`, and the user's own labels) is never removed by the sync.

| Label | Where | Meaning |
|---|---|---|
| `sdd` | every mirrored issue | Managed by the framework |
| `sdd:ignore` | any issue | Not part of the plan; intake skips it |
| `type:epic`, `type:feature`, `type:task` | the record kind | Hierarchy level |
| `kind:build`, `kind:fix`, `kind:refactor` | tasks | Task kind |
| `status:ready`, `status:in-progress`, `status:blocked`, `status:not-approved`, `status:done`, `status:superseded`, `status:cancelled` | tasks | Task status (exactly one) |
| `stage:planned-later`, `stage:specifying`, `stage:designing`, `stage:planning`, `stage:building`, `stage:done`, `stage:cancelled`, `stage:superseded`, `stage:active` | features and epics | Lifecycle stage (exactly one; `active` is for epics) |
| `origin:bug`, `origin:review`, `origin:refactor` | Fix and Refactor tasks | Where the work came from (added by the skill at creation); legacy `origin:test` may remain on historical test-era issues but is not used for new work under a no-testing policy |

Issue types (GitHub organization feature) are optional and not used by default; the labels carry the type so the scheme works on personal repositories too.
