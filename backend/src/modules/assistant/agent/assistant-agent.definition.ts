import type { AssistantConfig } from '../../../config/configuration';
import {
  ASSISTANT_MEMORY_TOOL_NAMES,
  ASSISTANT_READ_TOOL_NAMES,
  ASSISTANT_TOOL_ALLOWLIST,
  ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES,
  type AssistantToolName,
} from './assistant-agent.allowlist';
import { ASSISTANT_AGENT_INSTRUCTIONS } from './assistant-agent.instructions';

/**
 * Code-owned locked-down `assistant` agent definition (TDR-032, ARCH-048).
 * The instructions and tool allowlist are static source code: they are not
 * read from disk, environment flags, the database, or any admin API.
 */
export const ASSISTANT_AGENT_ID = 'assistant' as const;

export const ASSISTANT_AGENT_DESCRIPTION =
  'Locked-down GeoWathiq assistant restricted to GeoWathiq data tools and GeoWathiq write-proposal actions.';

/**
 * OpenCode built-in and host tools disabled for the assistant agent.
 * `*` disables every built-in tool by default; the explicit names keep the
 * locked-down intent readable for tests and configuration auditing.
 */
export const ASSISTANT_DISABLED_BUILTIN_TOOL_NAMES = Object.freeze([
  '*',
  'shell',
  'bash',
  'read',
  'write',
  'edit',
  'multiedit',
  'patch',
  'apply_patch',
  'grep',
  'glob',
  'list',
  'ls',
  'webfetch',
  'websearch',
  'web_fetch',
  'web_search',
  'task',
  'subtask',
  'skill',
  'lsp',
  'mcp',
  'codesearch',
  'todowrite',
  'todoread',
  'question',
] as const);

export type AssistantDisabledBuiltinToolName =
  (typeof ASSISTANT_DISABLED_BUILTIN_TOOL_NAMES)[number];

/** Every known built-in/host tool mapped explicitly to disabled (`false`). */
export const ASSISTANT_DISABLED_BUILTIN_TOOLS: Readonly<
  Record<AssistantDisabledBuiltinToolName, false>
> = Object.freeze(
  Object.fromEntries(
    ASSISTANT_DISABLED_BUILTIN_TOOL_NAMES.map((name) => [name, false] as const),
  ) as Record<AssistantDisabledBuiltinToolName, false>,
);

export type AssistantAgentModelConfig = Pick<AssistantConfig, 'model'>;

export type AssistantModelSelection = string | null;

/**
 * Model selection hook: reads the configured model name strictly from the
 * validated assistant configuration. No model identifier is hardcoded here.
 */
export type AssistantModelSelectionHook = (
  config: AssistantAgentModelConfig,
) => AssistantModelSelection;

export const selectAssistantAgentModel: AssistantModelSelectionHook = (
  config,
) => {
  const model = config.model.trim();
  return model === '' ? null : model;
};

export interface AssistantAgentDefinition {
  readonly id: typeof ASSISTANT_AGENT_ID;
  readonly description: string;
  readonly instructions: string;
  readonly selectModel: AssistantModelSelectionHook;
  readonly disabledBuiltInTools: Readonly<
    Record<AssistantDisabledBuiltinToolName, false>
  >;
  readonly allowedTools: readonly AssistantToolName[];
  readonly readTools: readonly (typeof ASSISTANT_READ_TOOL_NAMES)[number][];
  readonly writeProposalTools: readonly (typeof ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES)[number][];
  readonly memoryTools: readonly (typeof ASSISTANT_MEMORY_TOOL_NAMES)[number][];
  readonly runtimeEditable: false;
}

export const ASSISTANT_AGENT_DEFINITION: AssistantAgentDefinition =
  Object.freeze({
    id: ASSISTANT_AGENT_ID,
    description: ASSISTANT_AGENT_DESCRIPTION,
    instructions: ASSISTANT_AGENT_INSTRUCTIONS,
    selectModel: selectAssistantAgentModel,
    disabledBuiltInTools: ASSISTANT_DISABLED_BUILTIN_TOOLS,
    allowedTools: ASSISTANT_TOOL_ALLOWLIST,
    readTools: ASSISTANT_READ_TOOL_NAMES,
    writeProposalTools: ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES,
    memoryTools: ASSISTANT_MEMORY_TOOL_NAMES,
    runtimeEditable: false,
  });

export function isAssistantBuiltinToolDisabled(name: string): boolean {
  return (
    Object.prototype.hasOwnProperty.call(
      ASSISTANT_DISABLED_BUILTIN_TOOLS,
      name,
    ) &&
    ASSISTANT_DISABLED_BUILTIN_TOOLS[
      name as AssistantDisabledBuiltinToolName
    ] === false
  );
}
