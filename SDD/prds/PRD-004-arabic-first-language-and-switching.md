# PRD-004: Arabic-first language and switching

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-005](PRD-005-responsive-web-access.md)

## Context
The business requires the interface in both Arabic and English. The default language and whether a user's choice is remembered affect first use, training, and daily work.

## Options offered and your choice
**Question (BQ-017):** What is the default interface language?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Arabic (v1) | ✅ | ✅ |
| B | English | | |
| C | The browser's language | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-15, with switching and saved preference (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
The default interface language is Arabic. The application uses RTL layout when Arabic is active and LTR layout when English is active. A user can switch between Arabic and English at any time. The choice is saved for the user and applied on their next visit or sign-in. All interface text, validation messages, and system-generated labels are available in both languages.

## Consequences
- Arabic is the first-use experience; English is available without changing the account.
- The saved preference belongs to the user account, not only to the current browser session.
- Layout direction changes with the language, including navigation, forms, tables, and directional controls.
- User-entered data such as asset names and notes is not translated automatically.

## Acceptance criteria
- **Given** a new user with no saved preference, **When** they open the system, **Then** the interface is Arabic and RTL.
- **Given** an Arabic interface, **When** the user switches to English, **Then** the interface becomes English and LTR without losing the current page or unsaved form data.
- **Given** a user who switched to English, **When** they sign out and sign in again, **Then** the interface is still English.
- **Given** an English interface, **When** the user switches back to Arabic, **Then** the interface becomes Arabic and RTL.
- **Given** an Arabic or English interface, **When** a validation error or system message is shown, **Then** it appears in the active language.
