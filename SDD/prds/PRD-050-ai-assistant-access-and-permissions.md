# PRD-050: AI assistant access and permission boundaries

- **Status:** Approved
- **Date:** 2026-12-24
- **Baseline:** v2 (new addition)
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-006](PRD-006-username-and-authentication.md), [PRD-007](PRD-007-unauthorized-access-handling.md), [PRD-046](PRD-046-security-requirements-baseline.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-24-ai-assistant.md](../open-questions/ANSWERS-2026-12-24-ai-assistant.md) (Q2 option A, and the confirmed assumptions)

## Context
GeoWathiq has two roles, System Admin and Viewer ([PRD-001](PRD-001-user-roles-and-permissions.md)), and all data access and actions follow the signed-in user's permissions. An assistant that acts on the data could either be restricted to one role or serve both roles while staying inside each user's permissions. The owner chose to make the assistant available to both roles within their own permissions, without giving the assistant any privilege of its own.

## Options offered and your choice
**Question (2026-12-24, Q2):** Which roles may use the AI assistant?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Both roles (System Admin and Viewer) within their own permissions; the Viewer can ask and read only | ✅ | ✅ |
| B | System Admin only; the Viewer has no access to the agent | | |
| C | Both roles with the same abilities, including write actions for the Viewer | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

**Question (2026-12-24, assumed default confirmed in the summary):** What data and rules does the assistant respect when acting for a user?

**Outcome:** Approved: assumed default, confirmed by the user in the summary.

## Decision
Both roles (System Admin and Viewer) can use the AI assistant from their own account within the application's authenticated shell.

The assistant never has permissions of its own. Every read and every action it performs is evaluated against the signed-in user's role and permissions exactly as in [PRD-001](PRD-001-user-roles-and-permissions.md) and [PRD-006](PRD-006-username-and-authentication.md):
- The Viewer can use the assistant to ask and read only; the assistant refuses any write request for a Viewer and states that the action is not allowed for their role.
- The System Admin can use the assistant to read and to perform the asset and category write actions allowed by their role.
- The assistant follows the same validation and business rules as the existing screens (for example soft delete, category-in-use protection, required fields, and status rules) and reports failures instead of bypassing them.
- The assistant reads only data the signed-in user is allowed to see (non-deleted assets under the existing rules) and never reveals sensitive data such as password hashes or session data.
- An unauthenticated request cannot open the chats page or call assistant endpoints and follows [PRD-007](PRD-007-unauthorized-access-handling.md).

## Consequences
- Both roles get the AI assistant entry point in the authenticated shell; the Viewer's assistant is read-only.
- The assistant's backend tools reuse the existing authorization, validation, and business rules instead of duplicating or bypassing them.
- The feature depends on [FEAT-001](../features/FEAT-001-foundation-access.md) for accounts/sessions/roles and on [FEAT-002](../features/FEAT-002-asset-registry.md) for asset and category rules.
- No new role or permission is introduced.

## Acceptance criteria
- **Given** a signed-in System Admin or Viewer, **When** they open the AI assistant, **Then** the chats page of [FEAT-005](../features/FEAT-005-ai-assistant.md) opens for that user.
- **Given** a Viewer, **When** they ask the assistant to add, edit, change status of, soft-delete an asset, or manage categories, **Then** the assistant refuses, explains that the action is not allowed for their role, and changes no data.
- **Given** a System Admin, **When** they ask the assistant to perform an action allowed by their role, **Then** the assistant can prepare it under the same business rules as the existing screens.
- **Given** an unauthenticated request to the chats page or any assistant endpoint, **When** it is made, **Then** it is rejected as unauthorized per [PRD-007](PRD-007-unauthorized-access-handling.md).
- **Given** any assistant response or tool result, **Then** it never contains password hashes, session data, or data of another user's account.
