---
name: "database-designer"
description: Create a project's database design from its TDRs and PRDs as ONE single Markdown file (SDD/DATABASE.md), including an Entity Relationship Diagram for relational databases or the equivalent model diagram for non-relational ones (document, key-value, wide-column, graph), plus tables/collections, fields, constraints, indexes, and a decision log. Interviews the user with choose-an-option questions (recommended answer plus "Not decided yet"). Use after prd-writer and tdr-writer when the user wants a database design, schema, or data model.
---

# Database Designer

Turn approved product requirements (PRDs) and approved technical decisions (TDRs) into a concrete database design: what is stored, how it is structured, how the pieces relate, and which rule is enforced where. The design is written in **one single file, `SDD/DATABASE.md`**: a diagram of the data model, the detail of every table or collection, and a decision log that records the options the user was offered, what they chose, and whether each design decision is approved. The skill writes this one Markdown file only: it never creates SQL, migration, schema, ORM, seed, or config files, and never any code.

## Language

- Talk to the user in the language they write in (including dialects, e.g. Egyptian Arabic).
- Write the file in English unless the user asks otherwise.

## Scope

This skill decides the **data model**: entities, attributes, keys, relationships, constraints, indexes, data lifecycle (timestamps, soft delete, history), and where each business rule from the PRDs is enforced. It does not choose the database engine or ORM (that is `tdr-writer`), product behavior (that is `prd-writer`), or folder structure (that is `architecture-builder`). When a design decision needs a technology or product decision that does not exist yet, record it as **Blocked by TDR-0XX / PRD-0XX** instead of assuming it.

## The diagram depends on the database type

The kind of diagram is decided by the **Approved database TDR**, never by assumption:

| Database type (from the TDR) | Diagram and structure to produce |
|---|---|
| Relational (PostgreSQL, MySQL, SQLite, SQL Server, ...) | A Mermaid `erDiagram` (Entity Relationship Diagram) with entities, key columns, and relationship cardinalities, plus a table detail section per table. |
| Document (MongoDB, Firestore, ...) | A Mermaid `classDiagram` or `flowchart` of collections showing **embedded** vs **referenced** relationships, plus a collection detail section (document shape, embedded sub-documents, references, indexes). |
| Key-value / wide-column (Redis, DynamoDB, Cassandra, ...) | An **access-pattern table** (query → key design → items) and a key/partition/sort-key diagram, plus an item or table detail section. Design starts from the queries in the PRDs. |
| Graph (Neo4j, ...) | A Mermaid `flowchart` of node labels and relationship types with properties, plus a node/relationship detail section. |
| Mixed (e.g. relational + cache/search) | One diagram per store, and a short section saying which data lives where and how they sync. |
| **Not approved or unknown** | A technology-neutral **conceptual ER diagram** (entities and relationships only, no physical types) and mark every physical detail as **Blocked by TDR-0XX** or Not decided yet. |

State at the top of the file which type applies and which TDR decided it.

## Inputs

1. `SDD/tdrs/` is **required**. Read the README and every TDR. Only **Approved** TDRs are treated as facts: database engine/type, ORM or query builder, migration tool, ID strategy, how money and time are represented, soft delete, transactions, auth model, i18n/RTL. TDRs that are Not approved are open: do not assume their recommended option; mark every design decision that depends on them as Blocked.
2. `SDD/prds/` is **required**. Read the README and every PRD. Only **Approved** PRDs are treated as facts. The entities, attributes, roles, limits, fees, statuses, and lifecycle rules in the PRDs are the source of the data model. Anything stored must trace to a PRD.
3. `SDD/ARCHITECTURE.md`, if present: align naming conventions (tables, columns, collections, keys) with it instead of inventing new ones.
4. Existing code or an existing schema, if the project already has one: inspect it first and adapt; never propose a design that requires destructive changes without asking.
5. An existing `SDD/DATABASE.md`, if present: read it first and update it (see "Approving pending decisions later").

If `SDD/tdrs/` or `SDD/prds/` does not exist, or has no Approved items, stop and tell the user to run `tdr-writer` / `prd-writer` first (offer to list what is missing). If the database type is not Approved in any TDR, you may still continue with the technology-neutral conceptual model, but say so clearly.

## Workflow

Follow these phases in order. Never write the file before the user confirms the decisions.

### Phase 1: Read and propose the entity list and decision list

1. Extract from the PRDs: the **entities** (nouns that must be remembered), their **attributes**, **relationships** and cardinalities, **statuses/lifecycles**, **limits and calculated values** (e.g. maximum per user, late fees), **roles**, and **history/audit needs**. Extract from the TDRs: database type and engine, ORM, ID strategy, money/time representation, soft delete, migration approach.
2. Use `references/design-checklist.md` to find data-design topics nobody decided yet.
3. Show the user a compact **proposed model first**: the list of entities (each with its PRD sources and one-line purpose) and the relationships with cardinalities, written as plain text, so they can correct it before any question is asked.
4. Show a proposed list of **design decisions** (DB-001...): number, slug, one-line summary, and the **source** of each:
   - **Derived** (follows from an Approved TDR/PRD),
   - **Open** (needs a choice from the user),
   - **Default** (safe convention you can assume),
   - **Blocked** (waiting for a TDR/PRD decision, name it).

Group by theme (entities and relationships, keys and IDs, types and representations, constraints and rule enforcement, lifecycle, indexes, data volume and retention, security). One decision per item; an item containing "and" is probably two decisions. Flag any conflict between PRDs, TDRs, or existing schema as a question.

### Phase 2: Ask the questions as choices

Ask every open question as a **multiple-choice question** the user can answer with one tap or one letter.

For every question:

1. State the question in one short, concrete sentence.
2. Offer 2-3 mutually exclusive options with real trade-offs, tied to the Approved TDRs/PRDs and the project's size and team (not generic popularity). Put your **recommended option first**, marked "(Recommended)", with a short reason. Include the simplest credible option. If a TDR or PRD already fixes the answer, do not ask: it is Derived.
3. **Always add a last option: "Not decided yet"** (shown in the user's language when chatting, recorded as "Not decided yet" in the file). Each question therefore has at most 3 real options plus this one (4 in total).
4. The user can always type a different answer.

Delivery depends on available tools:
- **If an interactive choice tool exists** (e.g. `ask_user_input_v0` in Claude.ai, or any structured question/select tool), use it in rounds of up to 3 related questions, then wait for answers before the next round. Use multi-select only when several options can apply.
- **Otherwise**, print the questions in one message so the user can reply like "1A, 2B, 3C":

```
### Q1. <question>
- A) <recommended option> (Recommended): <short reason>
- B) <option>
- C) Not decided yet
```

Remember every question, its exact options (in order), which one was recommended, and which one the user picked: this goes into the decision log.

Typical questions: ID strategy (if no TDR fixed it), embed vs reference (document DBs), how to enforce a limit or rule (database constraint, transaction, application service), soft delete vs hard delete, whether to store a **snapshot** of values that can change later (e.g. a fee rate at the time of a transaction) or compute from current values, how to store history/audit, how to store derived values (compute on read vs store), enum/status implementation, indexing for the main queries, retention. Safe trivial defaults go in a short "Assumed unless you object" list.

### Phase 3: Confirm and wait

Summarize in a compact list: the final entities and relationships, each design decision with the option chosen, the assumed defaults, **which decisions are Not decided yet** (will be written as Not approved), and which are Blocked. Show the diagram source as it will appear (nothing is created in the project). Ask for one confirmation ("confirm" / "change something"). New questions raised by an answer are asked as choices again. Write nothing until the user confirms.

### Phase 4: Write the single database file

**Write exactly one file: `SDD/DATABASE.md`, and nothing else.** Do not create any other file or folder (no `.sql`, no migrations, no schema/ORM files, no seeds, no `.gitkeep`, no README, no config, no code), do not install anything, and do not touch existing project files.

Create `SDD/DATABASE.md` (inside the `SDD/` folder at the project root; create `SDD/` if it does not exist), using `references/database-template.md`. If it already exists, read it first, continue numbering after the highest DB number, and never overwrite decided items; propose superseding instead.

Structure of the file, in this order: purpose and inputs; database at a glance (type, engine, ORM from TDRs); **data model diagram** (per the table above); entities and relationships summary; **detail per table/collection** (fields, types, keys, constraints, indexes, PRD sources); relationships table; enumerations and lookup values; **business rules and where each is enforced**; conventions (naming, IDs, timestamps, money, soft delete); indexes and main queries; data lifecycle and retention; security and privacy of data; migrations and seed data policy (only what TDRs decided); **decision log**; pending (Not approved / Blocked).

Rules:
- Every table/collection, field, and relationship **traces to a PRD** (or to a Derived technical need such as a join table or an audit column, labeled as such). Never add an entity or field the PRDs and decisions do not justify.
- Each design decision carries a permanent ID in a `[DB-001]` tag in the place where it applies.
- Types are written in the engine's terms only if an Approved TDR fixed the engine; otherwise use neutral types (text, integer, decimal, boolean, date, timestamp, uuid) and mark the engine mapping as Blocked.
- The diagram and the detail sections must agree exactly (same names, same relationships).
- Decisions that are Not approved or Blocked appear in their place as "Not decided yet" or "Blocked by ..." with no invented design.
- Numbers are permanent. Never renumber or reuse one.

**Decision log.** One row per DB decision:

````markdown
| ID | Decision (one line) | Source | Status | Options offered (⭐ recommended, ✅ chosen) | Related | Date |
|---|---|---|---|---|---|---|
| DB-001 | Late fees are stored as a snapshot per loan | Open | Approved | A ⭐✅ Store snapshot; B Compute on read; C Not decided yet | PRD-005, TDR-003 | YYYY-MM-DD |
````

Fill it by source:
- **Open (asked as a question):** the exact options offered, in order, with the recommended and the chosen one marked. Status Approved.
- **Derived (from a TDR/PRD):** "Derived from TDR-0XX / PRD-0XX; no options were offered". Status Approved.
- **Default (confirmed in the summary):** "Assumed default, confirmed by the user". Status Approved.
- **Not decided yet:** all options listed, "Not decided yet" as the choice. Status **Not approved**, with the recommended option named. The design text stays "Not decided yet. Recommended: <option>. To be approved later."
- **Blocked:** Status Not approved, "Blocked by TDR-0XX (Not approved) / PRD-0XX".
- **More than one question for one decision:** each question's options in the same cell, labeled Q1, Q2.
- **Superseded / Rejected:** keep the row, set Status to `Superseded by DB-0XX` or `Rejected`.

Never invent a choice, a recommendation, or design text the user did not give.

### Phase 5: Self-check before presenting

Verify the file against `references/quality-checklist.md` and fix problems silently. Then give the user a short summary: the database type and diagram produced, the list of tables/collections, the main relationships, how many decisions are Approved vs Not approved vs Blocked, the pending list, and the path of the file written. Show the diagram inline in the chat as well if the interface can render Mermaid.

Run the checker when it is available (`spec-driven-development/scripts/sdd_check.py`, installed next to this skill): from the project root run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py linkify`, then `check`. Fix every reported error in the files you wrote before presenting; clickable references and the rules are verified by `check`, not by eye. See `references/linking.md`. If the script is not available, verify links and rules manually against the quality checklist.

## Feature scope

For a big project this skill runs once per feature, not once for the whole project. When it is invoked for a feature (FEAT-NNN), or the project has features:

1. Read the feature file and the PRDs whose `Feature:` is that feature, plus the project-wide PRDs (`Feature: None (project-wide)`). Do not read other features' PRDs unless a feature dependency requires it.
2. Reuse what is already Approved in this output and ask only about decisions the feature needs that do not exist yet. Add the tables, columns, enumerations, and constraints the feature needs; reference existing tables by their IDs instead of redefining them. If the feature needs nothing new, say so in one line and write nothing.
3. New records continue the numbering and list the feature's PRDs in **Related**; that is how the checker ties a record to its feature.
4. A new decision that changes or conflicts with an existing one is recorded as a new decision that supersedes the old one (never edit history); flag the other features that reference the old one.
5. Stay inside this output; a decision that belongs to another output goes to its own skill.

## Pausing mid-step

The user may need to stop before the step is finished (a new session, a break, limited context). Nothing is written until the confirmation, so unsaved answers would be lost. Mention once, at the start of Phase 2, that they can say "stop and save" at any time.

When the user wants to stop before the confirmation:

1. Ask one choice question: A) Save what we decided so far, then stop (Recommended); B) Stop without saving (the interview for this step restarts next time); C) Keep going; D) Not decided yet (treated as C).
2. If A: show the Phase 3 confirmation summary for the items decided so far and list every item not asked yet as pending. After the user confirms, write the files (Phase 4): decided items exactly as usual; every item not asked yet becomes a decision-log row with Status **Not approved** and the options cell "Not asked yet. Prepared options: A ⭐ ...; B ...; C Not decided yet"; it also appears in the pending section with its question and the recommended option. No content section is written for it.
3. Assumed defaults the user has not confirmed are never written as decisions. List them in the "Not approved (pending)" section under "Unconfirmed defaults".
4. Tell the user exactly what was saved and what was not, and that the next session continues from the pending list through "Approving pending decisions later".

## Approving pending decisions later

When the user comes back to a `SDD/DATABASE.md` with Not approved decisions, or asks to approve a specific one:

1. Read the file.
2. Re-check the TDRs and PRDs: a Blocked decision may now be unblocked, and a changed PRD may change the model. Re-ask the saved question as a choice (same options, recommendation first, plus "Not decided yet"), updating the recommendation if inputs changed, unless the user already states their choice.
3. Update only what that decision affects: its text in the right section, its decision-log row (choice, Status Approved, date), the diagram, and the pending list, keeping diagram and details in sync.
4. If the choice affects other decisions or existing data, say which ones and propose changes; do not edit them silently.

## Writing principles

- **Derive, don't invent:** every entity, field, and rule traces to an Approved PRD, an Approved TDR, a user choice, or a confirmed default.
- **Model the business, then the technology:** start from PRD entities and rules; apply TDR choices (engine, IDs, money/time) after.
- **Right model for the database type:** normalize and constrain for relational; design around access patterns and embed/reference choices for document and key-value stores; never force a relational model onto a non-relational engine or the reverse.
- **Enforce rules where they are safest:** for each PRD rule (limits, uniqueness, availability, fees) state whether the database enforces it (constraint, unique index, transaction) or the application does, and why. Rules that need concurrency safety (e.g. the last available copy) must name the mechanism chosen in the TDRs.
- **Money, dates, and statuses are explicit:** state the type and unit of every money value, the time zone rule for dates, and the allowed values and transitions of every status.
- **History is a decision:** for values that can change over time (prices, fees, addresses), decide between snapshot, history table, or compute-on-read, and record it.
- **Honest trade-offs:** note what each decision costs (write cost, complexity, query speed).
- **Faithful record:** the decision log shows exactly what was offered and chosen; never edit it to look tidier.
- **Skimmable single file:** tables for fields, relationships, rules, and indexes; short prose only where a table does not fit.

## Changing decisions later

Do not edit history. Add a new DB decision (next number), set the old one's decision-log row to `Superseded by DB-0XX`, update the affected sections and the diagram, and add a short migration note (what changes, what data must be converted) under the new decision if existing data would be affected. Do not touch project files.

After any change, keep the project in sync: run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py impact <old ID>` to list every record that references the old decision, show that list to the user, and either update the dependents through their own skills or record them as pending. Never leave stale references silently. When this skill runs under the `spec-driven-development` skill, the change flow there performs the downstream updates.

## Stage approval rules (v2 process, owner directions D-05 / N-03)

- The written-answer gate applies to each decision, but **major stages are approved once per deliverable**, not per question, per record, or per routine action. Record the owner's written answers as given and request a written stage approval when the package is submitted (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications).
- **Product Design is an independent stage** after Business Analysis approval. **Engineering studies may run in parallel** with visual review, provided the engineering approval required before implementation is not bypassed.
- While a stage approval is pending, write proposed decisions as `Not approved` with their options, recommendation, owner, and verification. Never write `Approved` without the owner's recorded written answer.
- **Traceability and reuse:** link the v1 baseline or superseded decisions, classify affected parts as Reuse, Adjust, Remove, or New, and reuse healthy components and specs instead of rebuilding everything.
- **Measurement:** record actual time, tokens, cost, and rework separately where possible (human, AI, tool, total) in the project's measurement log.
- Stop and ask before moving from one major stage to the next, and run `sdd_check.py check` (0 errors) before advancing.
