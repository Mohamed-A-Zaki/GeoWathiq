import {
  ASSISTANT_AGENT_DEFINITION,
  ASSISTANT_AGENT_ID,
  ASSISTANT_DISABLED_BUILTIN_TOOL_NAMES,
  type AssistantDisabledBuiltinToolName,
} from '../agent/assistant-agent.definition';
import {
  ASSISTANT_TOOL_ALLOWLIST,
  isAssistantToolName,
  validateAssistantToolCall,
  type AssistantToolName,
} from '../agent/assistant-agent.allowlist';
import {
  ASSISTANT_TOOL_CATALOG,
  ASSISTANT_TOOL_GROUPS,
  type AssistantToolCatalogEntry,
} from './assistant-tool-catalog';
import type {
  AssistantPromptInput,
  AssistantSessionInput,
  AssistantToolContext,
  AssistantToolDefinition,
} from '../groq/assistant-host.adapter';
import {
  createAssistantMemoryToolDefinitions,
  createAssistantMemoryToolHandlers,
  type AssistantMemoryToolHandlers,
  type AssistantMemoryToolService,
} from './assistant-memory.tools';
import {
  createAssistantReadToolDefinitions,
  createAssistantReadToolHandlers,
  type AssistantReadToolDependencies,
  type AssistantReadToolHandlers,
} from './assistant-read.tools';
import {
  createAssistantWriteProposalToolDefinitions,
  createAssistantWriteProposalToolHandlers,
  type AssistantWriteProposalToolDependencies,
  type AssistantWriteProposalToolHandlers,
} from './assistant-write-proposal.tools';
import {
  createAssistantTurnToolContext,
  runWithAssistantTurnContext,
  type AssistantTurnContextSource,
  type AssistantTurnToolContext,
} from './tool-context';

/**
 * Assistant tool bridge (TASK-071, TDR-027, TDR-032, ARCH-047 to ARCH-050).
 *
 * Enforcement layers, in order:
 * 1. This bridge accepts only the exact `ASSISTANT_TOOL_ALLOWLIST` names from
 *    the code-owned agent definition, fails fast before any registration when
 *    handlers/definitions differ, and rejects any other call name before a
 *    handler or the host can run. No confirm/cancel/execute/approve tool exists.
 * 2. The per-turn wrapper closes over the server-derived context created at
 *    turn start (and runs the handler inside an AsyncLocalStorage scope of the
 *    same context). The host/adapter-supplied context and model arguments are
 *    never trusted; identity fields are stripped from model input.
 * 3. `createSessionInput` always selects the locked-down `assistant` agent,
 *    whose definition in `agent/` disables every built-in/host tool. The
 *    Groq adapter sends only the catalog functions and loads no
 *    user/global plugin or tool config; this bridge never enables a built-in.
 * 4. Confirm/cancel/execute remains only in the server-side pending-action
 *    endpoints and can never be registered or invoked through this bridge.
 */

export type AssistantToolHandler = (
  input: unknown,
  context: AssistantToolContext,
) => unknown;

export type AssistantToolHandlerMap = Readonly<
  Record<string, AssistantToolHandler>
>;

export interface AssistantToolBridgeInput {
  readonly handlers: AssistantToolHandlerMap;
  readonly definitions: readonly AssistantToolDefinition[];
  /**
   * Test seam defaulting to the code-owned catalog. Production code never
   * supplies this: the catalog is static source code.
   */
  readonly catalog?: readonly AssistantToolCatalogEntry[];
}

/** Safe error envelope returned to the model instead of raw failures. */
export interface AssistantSafeToolError {
  readonly ok: false;
  readonly tool?: AssistantToolName;
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

export const ASSISTANT_TOOL_NOT_ALLOWED_MESSAGE =
  'This tool is not available to the GeoWathiq assistant.';

export const ASSISTANT_TOOL_FAILED_MESSAGE =
  'The tool could not complete the request.';

const SAFE_ERROR_CODE_PATTERN = /^[A-Z][A-Z0-9_]{0,63}$/;
const FORBIDDEN_TOOL_NAME_PATTERN = /(confirm|cancel|execute|approve|bypass)/i;

const BUILTIN_TOOL_NAMES: ReadonlySet<string> = new Set(
  ASSISTANT_DISABLED_BUILTIN_TOOL_NAMES,
);

/**
 * Identity/conversation overrides a model may try to smuggle into tool
 * arguments. The per-turn context is the only source of these values, so they
 * are removed before a handler validates or uses model arguments.
 */
const MODEL_CONTEXT_OVERRIDE_KEYS: ReadonlySet<string> = new Set([
  'userId',
  'user_id',
  'role',
  'userRole',
  'user_role',
  'actorId',
  'actor_id',
  'actorRole',
  'actor_role',
  'conversationId',
  'conversation_id',
  'turnId',
  'turn_id',
  'sessionId',
  'session_id',
]);

/** Fail-fast startup error with the mismatched names, never any secret data. */
export class AssistantToolBridgeConfigurationError extends Error {
  readonly code = 'ASSISTANT_TOOL_BRIDGE_INVALID';

  constructor(problems: readonly string[]) {
    super(
      `Assistant tool bridge configuration is invalid: ${problems.join('; ')}.`,
    );
    this.name = 'AssistantToolBridgeConfigurationError';
  }
}

export interface AssistantLockedAgentConfiguration {
  readonly agentId: typeof ASSISTANT_AGENT_ID;
  readonly description: string;
  readonly instructions: string;
  readonly allowedTools: readonly AssistantToolName[];
  readonly disabledBuiltInTools: Readonly<
    Record<AssistantDisabledBuiltinToolName, false>
  >;
  readonly builtInToolsDisabled: true;
  readonly confirmationPolicy: 'never_auto_approved';
  readonly runtimeEditable: false;
}

export interface AssistantBoundTurn {
  readonly context: AssistantTurnToolContext;
  readonly toolNames: readonly AssistantToolName[];
  readonly tools: readonly AssistantToolDefinition[];
  callTool(name: string, input: unknown): Promise<unknown>;
}

export interface AssistantToolBridge {
  readonly allowedToolNames: readonly AssistantToolName[];
  readonly agentConfiguration: AssistantLockedAgentConfiguration;
  createSessionInput(input?: {
    readonly title?: string;
  }): AssistantSessionInput;
  createPromptInput(
    turn: AssistantBoundTurn,
    input: { readonly sessionId: string; readonly text: string },
  ): AssistantPromptInput;
  bindTurn(context: AssistantTurnContextSource): AssistantBoundTurn;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFunction(value: unknown): value is AssistantToolHandler {
  return typeof value === 'function';
}

function safeErrorResult(
  tool: AssistantToolName | undefined,
  code: string,
  message: string,
): AssistantSafeToolError {
  return {
    ok: false,
    ...(tool === undefined ? {} : { tool }),
    error: { code, message },
  };
}

function safeErrorCode(value: unknown, fallback: string): string {
  return typeof value === 'string' && SAFE_ERROR_CODE_PATTERN.test(value)
    ? value
    : fallback;
}

/**
 * Normalizes a thrown failure into a fixed safe error. The thrown message,
 * stack, SQL, provider payload, and any secret it contains are never copied.
 */
function toSafeThrownError(
  tool: AssistantToolName,
  error: unknown,
): AssistantSafeToolError {
  const code = safeErrorCode(
    isRecord(error) ? error.code : undefined,
    'TOOL_EXECUTION_FAILED',
  );
  return safeErrorResult(tool, code, ASSISTANT_TOOL_FAILED_MESSAGE);
}

/**
 * Normalizes a returned error result into a safe shape. Only a safe code is
 * preserved; messages, details, stack traces, and unknown fields are replaced
 * with the fixed safe message so no secret or other user's data leaks.
 */
function sanitizeHandlerResult(
  tool: AssistantToolName,
  result: unknown,
): unknown {
  if (result instanceof Error) {
    return toSafeThrownError(tool, result);
  }
  if (!isRecord(result) || result.ok !== false) {
    return result;
  }
  const rawCode = isRecord(result.error) ? result.error.code : undefined;
  return safeErrorResult(
    tool,
    safeErrorCode(rawCode, 'TOOL_EXECUTION_FAILED'),
    ASSISTANT_TOOL_FAILED_MESSAGE,
  );
}

/** Drops model-supplied identity/conversation overrides; other arguments stay. */
function stripModelContextOverrides(input: unknown): unknown {
  if (!isRecord(input)) {
    return input;
  }
  return Object.fromEntries(
    Object.entries(input).filter(
      ([key]) => !MODEL_CONTEXT_OVERRIDE_KEYS.has(key),
    ),
  );
}

function validateCatalogEntries(
  rawCatalog: unknown,
  problems: string[],
): AssistantToolCatalogEntry[] {
  if (!Array.isArray(rawCatalog)) {
    problems.push('catalog must be an array');
    return [];
  }

  const seen = new Set<string>();
  const validEntries: AssistantToolCatalogEntry[] = [];
  for (const raw of rawCatalog) {
    if (
      typeof raw !== 'object' ||
      raw === null ||
      typeof (raw as { name?: unknown }).name !== 'string' ||
      (raw as { name: string }).name.trim() === ''
    ) {
      problems.push('catalog contains an invalid entry');
      continue;
    }
    const entry = raw as AssistantToolCatalogEntry;
    const name = entry.name;
    if (seen.has(name)) {
      problems.push(`duplicate catalog entry: ${name}`);
      continue;
    }
    seen.add(name);

    if (BUILTIN_TOOL_NAMES.has(name)) {
      problems.push(`catalog exposes disabled built-in tool: ${name}`);
      continue;
    }
    if (FORBIDDEN_TOOL_NAME_PATTERN.test(name)) {
      problems.push(`catalog exposes a forbidden operation: ${name}`);
      continue;
    }

    let valid = true;
    if (!(ASSISTANT_TOOL_GROUPS as readonly string[]).includes(entry.group)) {
      problems.push(`catalog entry ${name} has an invalid group`);
      valid = false;
    }
    if (
      typeof entry.description !== 'string' ||
      entry.description.trim() === ''
    ) {
      problems.push(`catalog entry ${name} is missing a description`);
      valid = false;
    }
    if (!isRecord(entry.inputSchema)) {
      problems.push(`catalog entry ${name} is missing an input schema`);
      valid = false;
    }
    if (entry.handlerKey !== name) {
      problems.push(`catalog entry ${name} has an invalid handler key`);
      valid = false;
    }
    if (valid) {
      validEntries.push(entry);
    }
  }
  return validEntries;
}

function validateBridgeConfiguration(input: AssistantToolBridgeInput): {
  readonly definitions: Map<AssistantToolName, AssistantToolDefinition>;
  readonly expectedNames: readonly AssistantToolName[];
} {
  const problems: string[] = [];

  const catalogEntries = validateCatalogEntries(
    input.catalog ?? ASSISTANT_TOOL_CATALOG,
    problems,
  );
  const catalogNames = catalogEntries.map(
    (entry) => entry.name as AssistantToolName,
  );
  const catalogNameSet = new Set<string>(catalogNames);
  const allowlistNameSet = new Set<string>(ASSISTANT_TOOL_ALLOWLIST);
  const missingFromAllowlist = catalogNames.filter(
    (name) => !allowlistNameSet.has(name),
  );
  const unexpectedInAllowlist = ASSISTANT_TOOL_ALLOWLIST.filter(
    (name) => !catalogNameSet.has(name),
  );
  if (missingFromAllowlist.length > 0) {
    problems.push(
      `allowlist is missing tools: ${missingFromAllowlist.join(', ')}`,
    );
  }
  if (unexpectedInAllowlist.length > 0) {
    problems.push(
      `allowlist has unexpected tools: ${unexpectedInAllowlist.join(', ')}`,
    );
  }
  const allowlistOrderMismatch =
    missingFromAllowlist.length === 0 &&
    unexpectedInAllowlist.length === 0 &&
    (catalogNames.length !== ASSISTANT_TOOL_ALLOWLIST.length ||
      catalogNames.some(
        (name, index) => name !== ASSISTANT_TOOL_ALLOWLIST[index],
      ));
  if (allowlistOrderMismatch) {
    problems.push(
      `allowlist order does not match the catalog: ${catalogNames.join(', ')}`,
    );
  }
  if (problems.length > 0) {
    throw new AssistantToolBridgeConfigurationError(problems);
  }

  if (!isRecord(input.handlers)) {
    throw new AssistantToolBridgeConfigurationError(['handlers must be a map']);
  }
  if (!Array.isArray(input.definitions)) {
    throw new AssistantToolBridgeConfigurationError([
      'definitions must be an array',
    ]);
  }

  const handlers: AssistantToolHandlerMap = input.handlers;
  const definitions: readonly AssistantToolDefinition[] = input.definitions;
  const expectedNames = catalogNames;
  const expectedNameSet: ReadonlySet<string> = catalogNameSet;

  const handlerNames = Object.keys(handlers);
  const missingHandlers = expectedNames.filter(
    (name) => !isFunction(handlers[name]),
  );
  const unexpectedHandlers = handlerNames.filter(
    (name) => !expectedNameSet.has(name),
  );

  if (missingHandlers.length > 0) {
    problems.push(`missing handlers: ${missingHandlers.join(', ')}`);
  }
  if (unexpectedHandlers.length > 0) {
    problems.push(`unexpected handlers: ${unexpectedHandlers.join(', ')}`);
  }

  const definitionMap = new Map<AssistantToolName, AssistantToolDefinition>();
  for (const definition of definitions) {
    if (
      typeof definition !== 'object' ||
      definition === null ||
      typeof definition.name !== 'string'
    ) {
      problems.push('definitions contain an invalid entry');
      continue;
    }

    const name = definition.name;
    if (!expectedNameSet.has(name)) {
      if (BUILTIN_TOOL_NAMES.has(name)) {
        problems.push(`definition exposes disabled built-in tool: ${name}`);
      } else if (FORBIDDEN_TOOL_NAME_PATTERN.test(name)) {
        problems.push(`definition exposes a forbidden operation: ${name}`);
      } else {
        problems.push(`unexpected definition: ${name}`);
      }
      continue;
    }

    if (definitionMap.has(name as AssistantToolName)) {
      problems.push(`duplicate definition: ${name}`);
      continue;
    }
    if (
      typeof definition.description !== 'string' ||
      definition.description.trim() === ''
    ) {
      problems.push(`definition ${name} is missing a description`);
    }
    if (!isRecord(definition.inputSchema)) {
      problems.push(`definition ${name} is missing an input schema`);
    }
    if (!isFunction(definition.handler)) {
      problems.push(`definition ${name} is missing a handler`);
    }
    definitionMap.set(name as AssistantToolName, definition);
  }

  const missingDefinitions = expectedNames.filter(
    (name) => !definitionMap.has(name),
  );
  if (missingDefinitions.length > 0) {
    problems.push(`missing definitions: ${missingDefinitions.join(', ')}`);
  }

  if (problems.length > 0) {
    throw new AssistantToolBridgeConfigurationError(problems);
  }

  return { definitions: definitionMap, expectedNames };
}

function buildLockedAgentConfiguration(
  expectedNames: readonly AssistantToolName[],
): AssistantLockedAgentConfiguration {
  const definition = ASSISTANT_AGENT_DEFINITION;
  const allowedSet = new Set<string>(definition.allowedTools);
  const expectedSet = new Set<string>(expectedNames);
  const missingFromAgent = expectedNames.filter(
    (name) => !allowedSet.has(name),
  );
  const unexpectedInAgent = definition.allowedTools.filter(
    (name) => !expectedSet.has(name),
  );
  const orderMismatch =
    missingFromAgent.length === 0 &&
    unexpectedInAgent.length === 0 &&
    (definition.allowedTools.length !== expectedNames.length ||
      definition.allowedTools.some(
        (name, index) => name !== expectedNames[index],
      ));
  if (
    missingFromAgent.length > 0 ||
    unexpectedInAgent.length > 0 ||
    orderMismatch
  ) {
    const problems: string[] = [];
    if (missingFromAgent.length > 0) {
      problems.push(
        `agent allowlist is missing tools: ${missingFromAgent.join(', ')}`,
      );
    }
    if (unexpectedInAgent.length > 0) {
      problems.push(
        `agent allowlist has unexpected tools: ${unexpectedInAgent.join(', ')}`,
      );
    }
    if (orderMismatch) {
      problems.push(
        `agent allowlist order does not match the catalog: ${definition.allowedTools.join(', ')}`,
      );
    }
    throw new AssistantToolBridgeConfigurationError(problems);
  }
  if (definition.disabledBuiltInTools['*'] !== false) {
    throw new AssistantToolBridgeConfigurationError([
      'built-in tools are not disabled for the assistant agent',
    ]);
  }

  return Object.freeze({
    agentId: ASSISTANT_AGENT_ID,
    description: definition.description,
    instructions: definition.instructions,
    allowedTools: definition.allowedTools,
    disabledBuiltInTools: definition.disabledBuiltInTools,
    builtInToolsDisabled: true as const,
    confirmationPolicy: 'never_auto_approved' as const,
    runtimeEditable: false as const,
  });
}

/**
 * Builds a validated tool bridge from explicit handler maps and model-facing
 * definitions. Throws `AssistantToolBridgeConfigurationError` before creating
 * or registering anything when the two sources differ from the allowlist.
 */
export function createAssistantToolBridge(
  input: AssistantToolBridgeInput,
): AssistantToolBridge {
  const { definitions, expectedNames } = validateBridgeConfiguration(input);
  const handlers = input.handlers;
  const agentConfiguration = buildLockedAgentConfiguration(expectedNames);

  const bindTurn = (
    contextSource: AssistantTurnContextSource,
  ): AssistantBoundTurn => {
    const context = createAssistantTurnToolContext(contextSource);

    const invokeHandler = async (
      name: AssistantToolName,
      inputValue: unknown,
    ): Promise<unknown> => {
      const handler = handlers[name];
      if (!isFunction(handler)) {
        return safeErrorResult(
          name,
          'TOOL_EXECUTION_FAILED',
          ASSISTANT_TOOL_FAILED_MESSAGE,
        );
      }

      let result: unknown;
      try {
        result = await runWithAssistantTurnContext(context, () =>
          Promise.resolve(
            handler(stripModelContextOverrides(inputValue), context),
          ),
        );
      } catch (error) {
        return toSafeThrownError(name, error);
      }
      return sanitizeHandlerResult(name, result);
    };

    const callTool = async (
      name: string,
      inputValue: unknown,
    ): Promise<unknown> => {
      const validation = validateAssistantToolCall(name);
      if (!validation.allowed || !isAssistantToolName(name)) {
        return safeErrorResult(
          undefined,
          'ASSISTANT_TOOL_NOT_ALLOWED',
          ASSISTANT_TOOL_NOT_ALLOWED_MESSAGE,
        );
      }
      return invokeHandler(validation.name, inputValue);
    };

    const tools = Object.freeze(
      expectedNames.map((name) => {
        const definition = definitions.get(name)!;
        return Object.freeze({
          name,
          description: definition.description,
          inputSchema: definition.inputSchema,
          handler: (inputValue: unknown) => callTool(name, inputValue),
        });
      }),
    );

    return Object.freeze({
      context,
      toolNames: expectedNames,
      tools,
      callTool,
    });
  };

  return Object.freeze({
    allowedToolNames: expectedNames,
    agentConfiguration,
    createSessionInput(
      input: { readonly title?: string } = {},
    ): AssistantSessionInput {
      return {
        agent: ASSISTANT_AGENT_ID,
        ...(input.title === undefined ? {} : { title: input.title }),
      };
    },
    createPromptInput(
      turn: AssistantBoundTurn,
      input: { readonly sessionId: string; readonly text: string },
    ): AssistantPromptInput {
      return {
        sessionId: input.sessionId,
        text: input.text,
        tools: turn.tools,
        context: turn.context,
      };
    },
    bindTurn,
  });
}

export interface AssistantToolBridgeSources {
  readonly read: AssistantReadToolHandlers;
  readonly writeProposal: AssistantWriteProposalToolHandlers;
  readonly memory: AssistantMemoryToolHandlers;
}

/**
 * Builds the bridge from the real tool handler maps of TASK-065, TASK-069, and
 * TASK-070. Their definitions carry the model-facing descriptions/schemas; the
 * bridge supplies the per-turn wrapped handlers and enforces the allowlist.
 */
export function createAssistantToolBridgeFromHandlers(
  sources: AssistantToolBridgeSources,
): AssistantToolBridge {
  const definitions: AssistantToolDefinition[] = [
    ...createAssistantReadToolDefinitions(sources.read),
    ...createAssistantWriteProposalToolDefinitions(sources.writeProposal),
    ...createAssistantMemoryToolDefinitions(sources.memory),
  ];
  const handlers: AssistantToolHandlerMap = {
    ...sources.memory,
    ...sources.read,
    ...sources.writeProposal,
  };
  return createAssistantToolBridge({ handlers, definitions });
}

export interface AssistantToolBridgeServiceDependencies {
  readonly memoryService: AssistantMemoryToolService;
  readonly read: AssistantReadToolDependencies;
  readonly writeProposal: AssistantWriteProposalToolDependencies;
}

/** Convenience builder that binds the bridge to the existing module services. */
export function createAssistantToolBridgeForServices(
  dependencies: AssistantToolBridgeServiceDependencies,
): AssistantToolBridge {
  return createAssistantToolBridgeFromHandlers({
    read: createAssistantReadToolHandlers(dependencies.read),
    writeProposal: createAssistantWriteProposalToolHandlers(
      dependencies.writeProposal,
    ),
    memory: createAssistantMemoryToolHandlers(dependencies.memoryService),
  });
}
