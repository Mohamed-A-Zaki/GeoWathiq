# PRD-063: Topbar user menu and sign-out

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Related:** [PRD-006](PRD-006-username-and-authentication.md), [PRD-010](PRD-010-session-duration.md), [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-064](PRD-064-read-only-my-account-page.md)
- **Sources:** [Business owner answer Q10](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
The topbar currently shows a static user chip and a separate sign-out icon button, and hides the chip on mobile. Users need one predictable account menu that shows who is signed in and offers account and sign-out actions on every screen size.

## Options offered and your choice
**Question (Q10):** What should the topbar user menu and account page provide?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Topbar user dropdown with name, username, role, sign-out, and a link to a read-only "My account" page for both roles | ✅ | ✅ |
| B | Dropdown with user details and sign-out only, without an account page | | |
| C | Dropdown plus an account page allowing the user to edit their own details or password (requires new security PRDs) | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-27.

## Decision
The topbar shows one user-menu trigger for both roles at every supported screen width, including compact and mobile widths. Opening the menu shows the signed-in user's full name, username, and role, a sign-out action, and a link to the read-only "My account" page defined in [PRD-064](PRD-064-read-only-my-account-page.md).

The menu replaces the separate static user chip and standalone sign-out icon button. Signing out through the menu follows the existing session and sign-out rules in [PRD-006](PRD-006-username-and-authentication.md) and [PRD-010](PRD-010-session-duration.md) and sends the user to the sign-in page. The menu closes after an action, on Escape, or on an outside selection, and returns focus to its trigger. It never displays passwords or credential data.

## Consequences
- The user menu is available at mobile widths where the old chip was hidden.
- Viewer and System Admin see the same menu structure; the role label reflects the signed-in role.
- No user-management or admin-only action is added to the menu.
- Sign-out remains a single action with the existing session behavior; no new confirmation step is introduced.

## Acceptance criteria
- **Given** a signed-in user on any supported width, **When** the topbar renders, **Then** one user-menu trigger is available, including on a mobile viewport.
- **Given** the menu closed, **When** the user opens it, **Then** it shows the user's full name, username, role, a "My account" link, and a sign-out action.
- **Given** the menu open, **When** the user chooses sign-out, **Then** the session ends as defined in [PRD-006](PRD-006-username-and-authentication.md) and [PRD-010](PRD-010-session-duration.md) and the sign-in page is shown.
- **Given** the menu open, **When** the user presses Escape or selects outside it, **Then** the menu closes and focus returns to the trigger.
- **Given** a Viewer, **When** the menu is opened, **Then** no account-management or admin action is present.
- **Given** the menu, **When** it is inspected, **Then** no password or credential value is shown.
