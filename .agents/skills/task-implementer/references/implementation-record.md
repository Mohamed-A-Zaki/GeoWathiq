# Implementation record (fixed structure)

Appended once, at the end of the task file, below "Spec changes". The task's original sections are never rewritten. When resuming, update this section in place (do not add a second one).

````markdown
## Implementation record

- **Started:** YYYY-MM-DD
- **Finished:** YYYY-MM-DD (or "Not finished")
- **Result:** Done | In progress (<reason, e.g. Awaiting verification: ...>) | Blocked (<exact blocker>)

### Files
| Path | Change | Purpose |
|---|---|---|
| src/features/auth/LoginForm.tsx | Created | Login form UI (How step 2) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given ..., When ..., Then ... | `LoginForm.test.tsx > blocks empty email` / manual: steps | Pass / Fail / Not run (why) |

Commands run: `<build / typecheck / lint / test commands>` : <observed outcome>

### Deviations
- <what differed from the plan, why, and the user's choice (options table if asked)>
(Or "None".)

### Follow-ups
- <issue or work found but not done; not a task yet>
(Or "None".)
````
