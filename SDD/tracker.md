# GitHub tracker

- **Enabled:** yes
- **Repo:** Mohamed-A-Zaki/GeoWathiq
- **Branch:** baseline/v2
- **Sub-issues:** native

## Notes

- Branch is `baseline/v2` for the v2 cycle; switch the tracker branch back to `main` at merge.
- Enabled on 2026-12-17 on the project owner's written direction to create [EPIC-001](epics/EPIC-001-geowathiq-v2-field-asset-registry.md), its four feature issues, and the 27 task issues linked under their features.
- Source of truth: the files in SDD/. GitHub mirrors them.
- Managed labels: sdd, type:*, kind:*, status:*, stage:*.
- The v1 issues (#1-#99) remain archived under the `v1-archive` label and are excluded from v2 tracker diffs: their SDD markers use the same FEAT/TASK numbers, so they must not be linked to v2 records.
- The v2 issues are #102-#163 (the first v2 issue is [EPIC-001](epics/EPIC-001-geowathiq-v2-field-asset-registry.md) #102; #152-#163 are the later Fix/Build tasks and follow-ups, ending with [TASK-057](tasks/TASK-057-asset-details-balanced-layout.md) #163). New v2 tasks reusing v1 numbers must still be matched by `v1-archive` exclusion: filter the fetched issue list to drop `v1-archive` issues before running `tracker-diff`.
- The three follow-up Fix tasks routed by [TASK-035](tasks/TASK-035-global-visual-check.md) are #149-#151: [TASK-043](tasks/TASK-043-asset-form-registration-date-hint.md) #149, [TASK-044](tasks/TASK-044-mobile-page-header-action-wrap.md) #150, and [TASK-045](tasks/TASK-045-mobile-topbar-user-chip.md) #151; all three are project-wide Fix tasks, answered in writing by the technical owner on 2026-12-19 (option A) and implemented and Done the same day, with the `asset-form`, `categories`, `accounts`, and nine authenticated shell cells recaptured.
- Closure 2026-12-19: all 45 tasks are Done, all four features ([EPIC-001](epics/EPIC-001-geowathiq-v2-field-asset-registry.md)) are Done, and the epic, feature, and task issues are closed in sync with the SDD records.
- Closure 2026-12-20 (evening): after the 2026-12-20 viewer details/photos/map-locate round and the details layout Fix, all 57 tasks are Done, all four features and [EPIC-001](epics/EPIC-001-geowathiq-v2-field-asset-registry.md) remain Done, and the epic, feature, and task issues are closed in sync with the SDD records ([TASK-057](tasks/TASK-057-asset-details-balanced-layout.md) #163).
- The seven visual-parity tasks added on 2026-12-18 are #135-#141: [TASK-029](tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-032](tasks/TASK-032-accounts-visual-parity.md) sit under [FEAT-001](features/FEAT-001-foundation-access.md) #103, [TASK-033](tasks/TASK-033-categories-visual-parity.md) under [FEAT-002](features/FEAT-002-asset-registry.md) #104, [TASK-034](tasks/TASK-034-map-foundation-visual-parity.md) under [FEAT-003](features/FEAT-003-geo-map.md) #105, and [TASK-035](tasks/TASK-035-global-visual-check.md) is project-wide with no feature parent.
- [FEAT-005](features/FEAT-005-ai-assistant.md) AI assistant added on 2026-12-24: feature issue [FEAT-005](features/FEAT-005-ai-assistant.md) #167 and 23 task issues [TASK-060](tasks/TASK-060-assistant-schema-migration-and-entities.md) to [TASK-082](tasks/TASK-082-assistant-e2e-ui-mechanics.md) #168-#190, all linked as sub-issues of #167 and in sync with the SDD files; #167 keeps `stage:planning` and the tasks have `status:ready`.
- Sync 2026-12-24 (after [TASK-060](tasks/TASK-060-assistant-schema-migration-and-entities.md), [TASK-061](tasks/TASK-061-assistant-config-and-env.md), and [TASK-074](tasks/TASK-074-assistant-design-tokens-and-i18n.md) became Done): [FEAT-005](features/FEAT-005-ai-assistant.md) #167 updated to `stage:building` and body; #168, #169, and #182 labeled `status:done`, commented with their Implementation records, and closed as completed.
- Sync 2026-12-24 (after [TASK-062](tasks/TASK-062-assistant-opencode-host-adapter.md) became Done): #170 labeled `status:done`, commented with its Implementation record, and closed as completed; [FEAT-005](features/FEAT-005-ai-assistant.md) remains `stage:building` with the rest of its tasks open.
