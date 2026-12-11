# Decision checklist

Use this to find decisions the user did not mention. Skip categories that clearly do not apply to the business. Each hit becomes either a proposed PRD or an assumption listed for approval.

## Actors and access
- Which roles exist? What can each do, and what is explicitly forbidden?
- How are privileged roles (admin) created? Can a user change their own role?
- Can an account be disabled, deleted, or have its data anonymized? What happens to its history?

## Accounts and identity
- Registration fields and which are required; uniqueness rules (e.g. one account per email).
- Login method, failed-attempt behavior, session length, password rules, password reset.
- Email verification: required or not, and what an unverified user can do.

## Core entities
- What are the main objects and the difference between a catalog item and a physical/instance item (e.g. a book vs its copies)?
- Required attributes, uniqueness (e.g. ISBN), and which are editable after creation.
- Who creates, edits, and removes them; what removal means when the entity is in use.

## Core flows and lifecycle
- Every state an object can be in, and the allowed transitions between them.
- Who triggers each transition, and what must be true beforehand.
- Concurrency: two users acting on the last available unit at the same time.

## Limits and quotas
- Maximum counts per user, per time period, per item; what exactly happens when the limit is hit.
- Whether the same user can hold two units of the same item.

## Time rules
- Durations, when the clock starts and stops, how partial days count, time zone and the cutoff moment of a "day".
- Extensions/renewals: allowed or not, how many, under what conditions.

## Money and penalties
- Fee amount, currency, per-unit basis, cap (is there a maximum?), grace period.
- When the fee is calculated, how it is paid or recorded, waivers, and what unpaid fees block.

## Exceptions and edge cases
- Lost, damaged, or unreturned items; cancellations; reservations/waiting lists when nothing is available.
- Actions on behalf of a user by an admin; corrections of mistakes and their audit trail.

## Visibility and discovery
- What each role can see; search/filter/sort needs; what is shown for unavailable items.

## Notifications and communication
- Reminders before due, overdue notices, confirmations; channel and timing.

## Reporting and audit
- History a user can see; reports an admin needs; which actions must be logged.

## Data and compliance (business level)
- Retention of history, personal data handling, deletion requests, language/locale and RTL needs, currency display.
