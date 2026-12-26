/**
 * Tool names for the locked-down `assistant` agent (TDR-035, TDR-037,
 * ARCH-048, ARCH-050). Group names, the exact tool allowlist, and the derived
 * types come from the single code-owned catalog in
 * `tools/assistant-tool-catalog.ts`; no hand-written string list lives here.
 */

import {
  ASSISTANT_TOOL_CATALOG,
  type AssistantToolCatalogEntry,
  type AssistantToolGroup,
} from '../tools/assistant-tool-catalog';

type CatalogEntry = (typeof ASSISTANT_TOOL_CATALOG)[number];

export type AssistantToolName = CatalogEntry['name'];
export type AssistantReadToolName = Extract<
  CatalogEntry,
  { readonly group: 'read' }
>['name'];
export type AssistantWriteProposalToolName = Extract<
  CatalogEntry,
  { readonly group: 'write-proposal' }
>['name'];
export type AssistantMemoryToolName = Extract<
  CatalogEntry,
  { readonly group: 'memory' }
>['name'];

function namesForGroup(group: AssistantToolGroup): readonly string[] {
  return Object.freeze(
    ASSISTANT_TOOL_CATALOG.filter((entry) => entry.group === group).map(
      (entry) => entry.name,
    ),
  );
}

export const ASSISTANT_READ_TOOL_NAMES: readonly AssistantReadToolName[] =
  namesForGroup('read') as readonly AssistantReadToolName[];

export const ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES: readonly AssistantWriteProposalToolName[] =
  namesForGroup('write-proposal') as readonly AssistantWriteProposalToolName[];

export const ASSISTANT_MEMORY_TOOL_NAMES: readonly AssistantMemoryToolName[] =
  namesForGroup('memory') as readonly AssistantMemoryToolName[];

/**
 * Exact GeoWathiq-only tool allowlist derived from the catalog. It
 * intentionally includes no confirm/cancel/execute/approve operation and no
 * built-in host tool.
 */
export const ASSISTANT_TOOL_ALLOWLIST: readonly AssistantToolName[] =
  Object.freeze(
    ASSISTANT_TOOL_CATALOG.map(
      (entry: AssistantToolCatalogEntry) => entry.name as AssistantToolName,
    ),
  );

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
