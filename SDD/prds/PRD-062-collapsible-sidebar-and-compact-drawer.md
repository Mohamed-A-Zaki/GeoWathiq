# PRD-062: Collapsible sidebar and compact-width navigation drawer

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md)
- **Related:** [PRD-005](PRD-005-responsive-web-access.md), [PRD-004](PRD-004-arabic-first-language-and-switching.md)
- **Sources:** [Business owner answer Q2](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
The sidebar currently occupies 228px on desktop and becomes a fixed 64px icon rail at 980px and below. Users on large screens need more workspace on demand, while compact-screen users need the content area instead of a permanent rail.

## Options offered and your choice
**Question (Q2):** How should the sidebar behave across screen sizes?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Collapsible on large screens (228px to 64px) with the choice remembered; at 980px and below a temporary drawer opened from a menu button instead of the fixed rail | ✅ | ✅ |
| B | Collapsible on large screens only, keeping the current 64px rail at compact widths | | |
| C | Keep the sidebar fixed as it is now | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-27.

## Decision
At widths above 980px, the sidebar starts expanded at 228px and the user can collapse it to 64px or expand it again. The user's expanded or collapsed choice is remembered on later visits. When collapsed, every navigation entry remains reachable with its icon, accessible label, and active-state cue, and the main content uses the freed width.

At widths of 980px and below, the persistent sidebar and 64px rail are replaced by a temporary navigation drawer opened from a menu button in the topbar. The drawer always starts closed, overlays the page without resizing it, and closes after choosing an entry, using its close control, pressing Escape, or selecting the area outside it. Focus returns to the menu button when the drawer closes.

Role-filtered navigation entries, permissions, and routes are unchanged.

## Consequences
- The shell layout rules in [DS-025](../design-system/README.md#ds-025) and the prototype page patterns in [DS-040](../design-system/README.md#ds-040) need new design-system decisions before implementation.
- The desktop preference does not control the compact-width drawer; the drawer always opens closed.
- The main area gains horizontal space in collapsed and compact states without horizontal page scrolling.
- Keyboard and assistive-technology users can operate both the collapse control and the drawer.

## Acceptance criteria
- **Given** a desktop viewport wider than 980px and the sidebar expanded, **When** the user activates collapse, **Then** the sidebar becomes a 64px icon rail and the main content expands into the freed width.
- **Given** the sidebar collapsed on desktop, **When** the user reloads or returns in the same browser, **Then** the collapsed state is restored; expanding and returning likewise restores the expanded state.
- **Given** a desktop viewport of exactly 980px, **When** the shell renders, **Then** no persistent sidebar or rail is shown and the menu button opens the temporary drawer.
- **Given** a mobile viewport with the drawer closed, **When** the user opens the drawer and chooses a navigation entry, **Then** the app navigates to that entry and the drawer closes.
- **Given** the drawer open, **When** the user presses Escape or activates the outside area, **Then** the drawer closes and focus returns to the menu button.
- **Given** a Viewer, **When** the sidebar is collapsed or the compact drawer is open, **Then** only the Viewer's permitted navigation entries are present.
