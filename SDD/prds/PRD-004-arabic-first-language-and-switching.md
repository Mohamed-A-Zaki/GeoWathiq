# PRD-004: Arabic-first language and switching

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-005](PRD-005-responsive-web-access.md)

## Context
GeoWathiq targets users in Saudi Arabia and must support Arabic and English. The interface must be Arabic-first with correct directionality and allow users to work in their preferred language.

## Options offered and your choice
**Question:** What is the default language and switching behavior?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Default Arabic; user can switch Arabic/English at any time and the choice is saved for the account/session | Yes | Yes |
| B | Default Arabic; switching available but not saved (resets to Arabic each visit) |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
The system default language is Arabic (RTL). The user can switch the interface between Arabic and English at any time. When the language is Arabic the layout direction is RTL; when English the layout direction is LTR. The user's language choice is saved and applied on their next visit/sign-in.

## Consequences
- All user-facing labels/content must be available in Arabic and English.
- Layout, alignment, and directional icons must follow the active language direction (details in the design system).
- Language preference persistence requires storing the preference per user (mechanism decided in TDRs/DB).

## Acceptance criteria
- **Given** a first-time user with no saved preference, **When** they open the system, **Then** the interface is shown in Arabic with RTL layout.
- **Given** a user viewing the system in Arabic, **When** they switch to English, **Then** the interface language becomes English and layout direction becomes LTR.
- **Given** a user who switched language and saved the preference, **When** they sign in again later, **Then** the system shows the interface in their last chosen language.
- **Given** any supported screen, **When** displayed in either language, **Then** content is readable and layout direction matches the active language.
