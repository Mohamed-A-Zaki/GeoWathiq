/**
 * Single source of tool names for the locked-down `assistant` agent
 * (TDR-032, ARCH-048, ARCH-050). The agent definition and the later tool
 * bridge must use these groups rather than their own string literals.
 */

export const ASSISTANT_READ_TOOL_NAMES = [
  'list_assets',
  'get_asset',
  'list_categories',
  'get_dashboard_indicators',
  'list_map_assets',
] as const;

export const ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES = [
  'propose_asset_create',
  'propose_asset_update',
  'propose_asset_status_change',
  'propose_asset_soft_delete',
  'propose_category_create',
  'propose_category_update',
  'propose_category_delete',
] as const;

export const ASSISTANT_MEMORY_TOOL_NAMES = ['remember', 'forget'] as const;

/**
 * Exact GeoWathiq-only tool allowlist. It intentionally includes no
 * confirm/cancel/execute/approve operation and no built-in host tool.
 */
export const ASSISTANT_TOOL_ALLOWLIST = Object.freeze([
  ...ASSISTANT_READ_TOOL_NAMES,
  ...ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES,
  ...ASSISTANT_MEMORY_TOOL_NAMES,
] as const);

export type AssistantReadToolName = (typeof ASSISTANT_READ_TOOL_NAMES)[number];
export type AssistantWriteProposalToolName =
  (typeof ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES)[number];
export type AssistantMemoryToolName =
  (typeof ASSISTANT_MEMORY_TOOL_NAMES)[number];
export type AssistantToolName = (typeof ASSISTANT_TOOL_ALLOWLIST)[number];

export interface AssistantToolCallAllowed {
  readonly allowed: true;
  readonly name: AssistantToolName;
}

export interface AssistantToolCallRejected {
  readonly allowed: false;
  readonly name: string;
  readonly reason: 'not_allowlisted';
}

export type AssistantToolCallValidation =
  AssistantToolCallAllowed | AssistantToolCallRejected;

/** Safe fixed error raised when a tool call is not on the allowlist. */
export class AssistantToolNotAllowedError extends Error {
  readonly code = 'ASSISTANT_TOOL_NOT_ALLOWED';

  constructor() {
    super('This tool is not available to the GeoWathiq assistant.');
    this.name = 'AssistantToolNotAllowedError';
  }
}

const allowlistSet: ReadonlySet<string> = new Set(ASSISTANT_TOOL_ALLOWLIST);

/**
 * Validates an attempted tool name before the host sees it (ARCH-050).
 * Matching is exact and case-sensitive: any built-in, unknown, or
 * confirm/cancel/execute name is rejected.
 */
export function isAssistantToolName(name: string): name is AssistantToolName {
  return allowlistSet.has(name);
}

export function validateAssistantToolCall(
  name: string,
): AssistantToolCallValidation {
  if (isAssistantToolName(name)) {
    return { allowed: true, name };
  }
  return { allowed: false, name, reason: 'not_allowlisted' };
}

export function assertAssistantToolAllowed(name: string): AssistantToolName {
  if (!isAssistantToolName(name)) {
    throw new AssistantToolNotAllowedError();
  }
  return name;
}
