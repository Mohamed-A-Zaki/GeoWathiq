import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ASSISTANT_AGENT_DEFINITION,
  ASSISTANT_AGENT_ID,
  ASSISTANT_DISABLED_BUILTIN_TOOL_NAMES,
} from '../../../src/modules/assistant/agent/assistant-agent.definition';
import { ASSISTANT_TOOL_ALLOWLIST } from '../../../src/modules/assistant/agent/assistant-agent.allowlist';
import type {
  AssistantPromptInput,
  AssistantSessionInput,
  AssistantToolContext,
  AssistantToolDefinition,
} from '../../../src/modules/assistant/groq/assistant-host.adapter';
import {
  ASSISTANT_TOOL_FAILED_MESSAGE,
  ASSISTANT_TOOL_NOT_ALLOWED_MESSAGE,
  AssistantToolBridgeConfigurationError,
  createAssistantToolBridge,
  createAssistantToolBridgeForServices,
  createAssistantToolBridgeFromHandlers,
  type AssistantToolBridge,
  type AssistantToolHandler,
} from '../../../src/modules/assistant/tools/assistant-tool-bridge';
import type { AssistantMemoryToolService } from '../../../src/modules/assistant/tools/assistant-memory.tools';
import {
  AssistantToolContextError,
  createAssistantTurnToolContext,
  getCurrentAssistantTurnContext,
  requireCurrentAssistantTurnContext,
  runWithAssistantTurnContext,
  type AssistantTurnToolContext,
} from '../../../src/modules/assistant/tools/tool-context';

const USER_A = '0192f0c4-0000-7000-8000-000000000501';
const USER_B = '0192f0c4-0000-7000-8000-000000000503';
const CONVERSATION_A = '0192f0c4-0000-7000-8000-000000001001';
const CONVERSATION_B = '0192f0c4-0000-7000-8000-000000001002';

const CONTEXT_A = {
  userId: USER_A,
  role: 'system_admin',
  conversationId: CONVERSATION_A,
  turnId: 'turn-a',
} as const;

const CONTEXT_B = {
  userId: USER_B,
  role: 'viewer',
  conversationId: CONVERSATION_B,
  turnId: 'turn-b',
} as const;

const FORBIDDEN_CALL_NAMES = [
  'bash',
  'shell',
  'read',
  'write',
  'edit',
  'grep',
  'glob',
  'webfetch',
  'websearch',
  'confirm_pending_action',
  'cancel_pending_action',
  'execute_pending_action',
  'approve_pending_action',
  'confirm',
  'cancel',
  'execute',
  'approve',
  'unknown_tool',
  'LIST_ASSETS',
  'list_assets ',
  '',
];

type MockHandler = jest.Mock<unknown, [unknown, AssistantToolContext]>;

function mockHandler(
  impl: (input: unknown, context: AssistantToolContext) => unknown,
): MockHandler {
  return jest.fn<unknown, [unknown, AssistantToolContext]>(impl);
}

function makeHandlers(): Record<string, MockHandler> {
  const handlers: Record<string, MockHandler> = {};
  for (const name of ASSISTANT_TOOL_ALLOWLIST) {
    handlers[name] = mockHandler((_input, context) => ({
      ok: true,
      tool: name,
      userId: context.userId,
    }));
  }
  return handlers;
}

function makeDefinitions(
  handlers: Record<string, AssistantToolHandler>,
): AssistantToolDefinition[] {
  return ASSISTANT_TOOL_ALLOWLIST.map((name) => ({
    name,
    description: `GeoWathiq tool ${name}`,
    inputSchema: { type: 'object', additionalProperties: false },
    handler: (input: unknown, context: AssistantToolContext) => {
      const handler = handlers[name];
      return handler ? handler(input, context) : undefined;
    },
  }));
}

function makeBridge(
  options: {
    readonly handlers?: Record<string, AssistantToolHandler>;
    readonly definitions?: readonly AssistantToolDefinition[];
  } = {},
): {
  bridge: AssistantToolBridge;
  handlers: Record<string, AssistantToolHandler>;
} {
  const handlers = options.handlers ?? makeHandlers();
  const definitions = options.definitions ?? makeDefinitions(handlers);
  return {
    bridge: createAssistantToolBridge({ handlers, definitions }),
    handlers,
  };
}

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function sourceText(file: string): string {
  return readFileSync(
    join(
      __dirname,
      '..',
      '..',
      '..',
      'src',
      'modules',
      'assistant',
      'tools',
      file,
    ),
    'utf8',
  );
}

/** Minimal fake host adapter that records what the bridge registers/sends. */
class FakeHostAdapter {
  registeredTools: readonly AssistantToolDefinition[] = [];
  lastPrompt: AssistantPromptInput | null = null;
  lastSessionInput: AssistantSessionInput | null = null;
  promptCalls = 0;

  createSession(input?: AssistantSessionInput): Promise<{ sessionId: string }> {
    this.lastSessionInput = input ?? null;
    return Promise.resolve({ sessionId: 'session-1' });
  }

  prompt(input: AssistantPromptInput): Promise<void> {
    this.promptCalls += 1;
    this.lastPrompt = input;
    this.registeredTools = input.tools ?? [];
    return Promise.resolve();
  }
}

describe('assistant tool bridge', () => {
  it('registers exactly the allowlisted GeoWathiq tools and keeps built-in tools disabled', async () => {
    const { bridge } = makeBridge();
    const turn = bridge.bindTurn(CONTEXT_A);
    const host = new FakeHostAdapter();

    await host.createSession(bridge.createSessionInput({ title: 'Chat' }));
    await host.prompt(
      bridge.createPromptInput(turn, {
        sessionId: 'session-1',
        text: 'Check assets',
      }),
    );

    expect(turn.toolNames).toEqual(ASSISTANT_TOOL_ALLOWLIST);
    expect(turn.tools.map((tool) => tool.name)).toEqual(
      ASSISTANT_TOOL_ALLOWLIST,
    );
    expect(turn.tools).toHaveLength(14);
    expect(host.registeredTools.map((tool) => tool.name)).toEqual(
      ASSISTANT_TOOL_ALLOWLIST,
    );
    expect(host.lastPrompt?.context).toEqual(turn.context);
    expect(host.lastSessionInput).toEqual({
      agent: ASSISTANT_AGENT_ID,
      title: 'Chat',
    });

    expect(bridge.agentConfiguration.agentId).toBe(ASSISTANT_AGENT_ID);
    expect(bridge.agentConfiguration.builtInToolsDisabled).toBe(true);
    expect(bridge.agentConfiguration.confirmationPolicy).toBe(
      'never_auto_approved',
    );
    expect(bridge.agentConfiguration.runtimeEditable).toBe(false);
    expect(bridge.agentConfiguration.allowedTools).toEqual(
      ASSISTANT_TOOL_ALLOWLIST,
    );
    for (const builtin of ASSISTANT_DISABLED_BUILTIN_TOOL_NAMES) {
      expect(bridge.agentConfiguration.disabledBuiltInTools[builtin]).toBe(
        false,
      );
      expect(turn.tools.map((tool) => tool.name)).not.toContain(builtin);
    }
    for (const forbidden of FORBIDDEN_CALL_NAMES.filter(Boolean)) {
      expect(turn.tools.map((tool) => tool.name)).not.toContain(forbidden);
    }

    // Built-in tools remain disabled after the bridge registers the tools.
    expect(ASSISTANT_AGENT_DEFINITION.disabledBuiltInTools['*']).toBe(false);
    expect(ASSISTANT_AGENT_DEFINITION.disabledBuiltInTools.bash).toBe(false);
    expect(ASSISTANT_AGENT_DEFINITION.disabledBuiltInTools.read).toBe(false);
    expect(bridge.agentConfiguration.disabledBuiltInTools['*']).toBe(false);
  });

  it('fails fast when a handler is missing or an extra/non-allowlisted handler or definition exists, and registers nothing', () => {
    const missingHandler = makeHandlers();
    delete missingHandler.list_assets;
    expect(() =>
      createAssistantToolBridge({
        handlers: missingHandler,
        definitions: makeDefinitions(makeHandlers()),
      }),
    ).toThrow(AssistantToolBridgeConfigurationError);
    try {
      createAssistantToolBridge({
        handlers: missingHandler,
        definitions: makeDefinitions(makeHandlers()),
      });
    } catch (error) {
      expect(error).toBeInstanceOf(AssistantToolBridgeConfigurationError);
      expect((error as Error).message).toContain(
        'missing handlers: list_assets',
      );
    }

    const extraHandlers = makeHandlers();
    extraHandlers.bash = mockHandler(() => undefined);
    extraHandlers.confirm_pending_action = mockHandler(() => undefined);
    expect(() =>
      createAssistantToolBridge({
        handlers: extraHandlers,
        definitions: makeDefinitions(extraHandlers),
      }),
    ).toThrow(/unexpected handlers: .*bash.*confirm_pending_action/);

    const validHandlers = makeHandlers();
    const extraDefinition: AssistantToolDefinition = {
      name: 'confirm_pending_action',
      description: 'Should never be registered',
      inputSchema: { type: 'object' },
      handler: jest.fn(),
    };
    expect(() =>
      createAssistantToolBridge({
        handlers: validHandlers,
        definitions: [...makeDefinitions(validHandlers), extraDefinition],
      }),
    ).toThrow(
      /definition exposes a forbidden operation: confirm_pending_action/,
    );

    const builtinDefinition: AssistantToolDefinition = {
      name: 'bash',
      description: 'Disabled built-in',
      inputSchema: { type: 'object' },
      handler: jest.fn(),
    };
    expect(() =>
      createAssistantToolBridge({
        handlers: validHandlers,
        definitions: [...makeDefinitions(validHandlers), builtinDefinition],
      }),
    ).toThrow(/definition exposes disabled built-in tool: bash/);

    const missingDefinition = makeDefinitions(validHandlers).filter(
      (definition) => definition.name !== 'forget',
    );
    expect(() =>
      createAssistantToolBridge({
        handlers: validHandlers,
        definitions: missingDefinition,
      }),
    ).toThrow(/missing definitions: forget/);

    for (const handler of Object.values(validHandlers)) {
      expect(handler).not.toHaveBeenCalled();
    }
    expect(extraHandlers.bash).not.toHaveBeenCalled();
    expect(extraHandlers.confirm_pending_action).not.toHaveBeenCalled();
  });

  it('fails fast when definition metadata or handler functions are incomplete', () => {
    const handlers = makeHandlers();
    const badSchema = makeDefinitions(handlers).map((definition) =>
      definition.name === 'list_assets'
        ? {
            ...definition,
            inputSchema: null as unknown as Record<string, unknown>,
          }
        : definition,
    );
    expect(() =>
      createAssistantToolBridge({ handlers, definitions: badSchema }),
    ).toThrow(/definition list_assets is missing an input schema/);

    const badDescription = makeDefinitions(handlers).map((definition) =>
      definition.name === 'get_asset'
        ? { ...definition, description: '   ' }
        : definition,
    );
    expect(() =>
      createAssistantToolBridge({ handlers, definitions: badDescription }),
    ).toThrow(/definition get_asset is missing a description/);

    const duplicate = [
      ...makeDefinitions(handlers),
      ...makeDefinitions(handlers).filter(
        (definition) => definition.name === 'remember',
      ),
    ];
    expect(() =>
      createAssistantToolBridge({ handlers, definitions: duplicate }),
    ).toThrow(/duplicate definition: remember/);
  });

  it('rejects every non-allowlisted tool name before any handler or host tool runs', async () => {
    const { bridge, handlers } = makeBridge();
    const turn = bridge.bindTurn(CONTEXT_A);
    const host = new FakeHostAdapter();
    await host.prompt(
      bridge.createPromptInput(turn, {
        sessionId: 'session-1',
        text: 'Try forbidden tools',
      }),
    );

    expect(host.registeredTools.map((tool) => tool.name)).toEqual(
      ASSISTANT_TOOL_ALLOWLIST,
    );
    for (const name of FORBIDDEN_CALL_NAMES) {
      const result = await turn.callTool(name, { userId: USER_B });
      expect(result).toEqual({
        ok: false,
        error: {
          code: 'ASSISTANT_TOOL_NOT_ALLOWED',
          message: ASSISTANT_TOOL_NOT_ALLOWED_MESSAGE,
        },
      });
    }

    expect(handlers.list_assets).not.toHaveBeenCalled();
    for (const handler of Object.values(handlers)) {
      expect(handler).not.toHaveBeenCalled();
    }
    expect(host.registeredTools.map((tool) => tool.name)).not.toContain('bash');
    expect(host.registeredTools.map((tool) => tool.name)).not.toContain(
      'confirm_pending_action',
    );
    expect(host.registeredTools.map((tool) => tool.name)).not.toContain(
      'cancel_pending_action',
    );
  });

  it('injects the server-derived context for the turn and ignores model/context overrides', async () => {
    const seen: Array<{
      input: unknown;
      context: AssistantToolContext;
      ambient: AssistantTurnToolContext | undefined;
    }> = [];
    const handlers = makeHandlers();
    handlers.list_assets = mockHandler(
      (input: unknown, context: AssistantToolContext) => {
        seen.push({
          input,
          context,
          ambient: requireCurrentAssistantTurnContext(),
        });
        return { ok: true, tool: 'list_assets' };
      },
    );
    const { bridge } = makeBridge({ handlers });
    const turn = bridge.bindTurn(CONTEXT_A);

    const result = await turn.callTool('list_assets', {
      search: 'lamp',
      userId: USER_B,
      user_id: USER_B,
      role: 'viewer',
      conversationId: CONVERSATION_B,
      conversation_id: CONVERSATION_B,
      turnId: 'forged-turn',
      sessionId: 'forged-session',
    });

    expect(result).toEqual({ ok: true, tool: 'list_assets' });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.context).toEqual(turn.context);
    expect(seen[0]?.context).toMatchObject({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      turnId: 'turn-a',
    });
    expect(seen[0]?.ambient).toEqual(turn.context);
    expect(seen[0]?.input).toEqual({ search: 'lamp' });

    // A host-supplied context passed to the tool definition handler is ignored.
    const definition = turn.tools.find((tool) => tool.name === 'list_assets');
    expect(definition).toBeDefined();
    await definition!.handler(
      { search: 'poles', userId: USER_B, role: 'viewer' },
      {
        userId: USER_B,
        role: 'viewer',
        conversationId: CONVERSATION_B,
        turnId: 'host-forged',
      },
    );

    expect(seen).toHaveLength(2);
    expect(seen[1]?.context).toEqual(turn.context);
    expect(seen[1]?.ambient).toEqual(turn.context);
    expect(seen[1]?.input).toEqual({ search: 'poles' });

    // The ambient scope never leaks outside a tool call.
    expect(getCurrentAssistantTurnContext()).toBeUndefined();
  });

  it('keeps interleaved turns for different users isolated with no context leak', async () => {
    const enteredA = deferred();
    const enteredB = deferred();
    const gateA = deferred();
    const gateB = deferred();
    const seen: Array<{
      phase: string;
      who: string;
      context: AssistantToolContext;
      ambient: AssistantTurnToolContext | undefined;
    }> = [];

    const handlers = makeHandlers();
    handlers.list_assets = mockHandler(
      async (input: unknown, context: AssistantToolContext) => {
        const who = (input as { who: string }).who;
        seen.push({
          phase: 'start',
          who,
          context,
          ambient: requireCurrentAssistantTurnContext(),
        });
        if (who === 'A') {
          enteredA.resolve();
          await gateA.promise;
        } else {
          enteredB.resolve();
          await gateB.promise;
        }
        seen.push({
          phase: 'end',
          who,
          context,
          ambient: requireCurrentAssistantTurnContext(),
        });
        return { ok: true, who };
      },
    );
    const { bridge } = makeBridge({ handlers });
    const turnA = bridge.bindTurn(CONTEXT_A);
    const turnB = bridge.bindTurn(CONTEXT_B);

    const callA = turnA.callTool('list_assets', { who: 'A' });
    await enteredA.promise;
    const callB = turnB.callTool('list_assets', { who: 'B' });
    await enteredB.promise;

    gateB.resolve();
    await expect(callB).resolves.toEqual({ ok: true, who: 'B' });
    gateA.resolve();
    await expect(callA).resolves.toEqual({ ok: true, who: 'A' });

    expect(seen).toHaveLength(4);
    for (const observation of seen) {
      const expected = observation.who === 'A' ? turnA.context : turnB.context;
      expect(observation.context).toEqual(expected);
      expect(observation.ambient).toEqual(expected);
      expect(observation.context.userId).toBe(
        observation.who === 'A' ? USER_A : USER_B,
      );
      expect(observation.context.conversationId).toBe(
        observation.who === 'A' ? CONVERSATION_A : CONVERSATION_B,
      );
      expect(observation.context).not.toEqual(
        observation.who === 'A' ? turnB.context : turnA.context,
      );
    }
  });

  it('returns thrown and returned tool errors in a safe shape without secrets, SQL, stacks, or other data', async () => {
    const secret = 'super-secret-api-key-12345';
    const otherUserData = 'other-user-password-hash-abc';
    const handlers = makeHandlers();
    handlers.list_assets = mockHandler(() => {
      throw new Error(
        `SELECT password_hash FROM users WHERE id = '${USER_B}' key=${secret} ${otherUserData}`,
      );
    });
    handlers.get_asset = mockHandler(() =>
      Promise.reject(
        Object.assign(new Error(`denied ${secret}`), {
          code: 'ACTION_NOT_ALLOWED_FOR_ROLE',
        }),
      ),
    );
    handlers.list_categories = mockHandler(() => ({
      ok: false,
      tool: 'list_categories',
      error: {
        code: 'bad code; DROP TABLE users',
        message: `database error ${secret}`,
        details: [{ field: 'x', code: 'Y', message: otherUserData }],
      },
      rawSecret: secret,
    }));
    handlers.get_dashboard_indicators = mockHandler(
      () => new Error(`stack trace ${secret}`),
    );
    const { bridge } = makeBridge({ handlers });
    const turn = bridge.bindTurn(CONTEXT_A);

    const thrown = await turn.callTool('list_assets', {});
    expect(thrown).toEqual({
      ok: false,
      tool: 'list_assets',
      error: {
        code: 'TOOL_EXECUTION_FAILED',
        message: ASSISTANT_TOOL_FAILED_MESSAGE,
      },
    });
    expect(JSON.stringify(thrown)).not.toContain(secret);
    expect(JSON.stringify(thrown)).not.toContain('SELECT');
    expect(JSON.stringify(thrown)).not.toContain(otherUserData);
    expect(JSON.stringify(thrown)).not.toContain('stack');

    const rejected = await turn.callTool('get_asset', { id: 'x' });
    expect(rejected).toEqual({
      ok: false,
      tool: 'get_asset',
      error: {
        code: 'ACTION_NOT_ALLOWED_FOR_ROLE',
        message: ASSISTANT_TOOL_FAILED_MESSAGE,
      },
    });
    expect(JSON.stringify(rejected)).not.toContain(secret);

    const returnedError = await turn.callTool('list_categories', {});
    expect(returnedError).toEqual({
      ok: false,
      tool: 'list_categories',
      error: {
        code: 'TOOL_EXECUTION_FAILED',
        message: ASSISTANT_TOOL_FAILED_MESSAGE,
      },
    });
    expect(JSON.stringify(returnedError)).not.toContain(secret);
    expect(JSON.stringify(returnedError)).not.toContain(otherUserData);
    expect(JSON.stringify(returnedError)).not.toContain('rawSecret');

    const returnedException = await turn.callTool(
      'get_dashboard_indicators',
      {},
    );
    expect(returnedException).toEqual({
      ok: false,
      tool: 'get_dashboard_indicators',
      error: {
        code: 'TOOL_EXECUTION_FAILED',
        message: ASSISTANT_TOOL_FAILED_MESSAGE,
      },
    });
    expect(JSON.stringify(returnedException)).not.toContain(secret);
  });

  it('builds the bridge from the real tool handler maps of TASK-065, TASK-069, and TASK-070', async () => {
    const mutateSummary = jest.fn(
      (
        _userId: string,
        transform: (currentSummary: string) => {
          nextSummary: string | null;
          value: unknown;
        },
      ) => Promise.resolve(transform('').value),
    );
    const memoryService: AssistantMemoryToolService = {
      mutateSummary: async <T>(
        userId: string,
        transform: (currentSummary: string) => {
          nextSummary: string | null;
          value: T;
        },
      ): Promise<T> => (await mutateSummary(userId, transform)) as T,
    };
    const bridge = createAssistantToolBridgeForServices({
      memoryService,
      read: {
        assetsService: { getAsset: jest.fn() },
        assetsSearchService: { list: jest.fn(), map: jest.fn() },
        categoriesService: { listOptions: jest.fn() },
        dashboardService: { getSummary: jest.fn() },
      },
      writeProposal: {
        assetsService: { getAsset: jest.fn() },
        categoriesService: { listAllCategories: jest.fn() },
        pendingActionsService: { createProposal: jest.fn() },
      },
    });

    const turn = bridge.bindTurn(CONTEXT_A);
    const host = new FakeHostAdapter();
    await host.prompt(
      bridge.createPromptInput(turn, {
        sessionId: 'session-1',
        text: 'Remember my preference',
      }),
    );

    expect(host.registeredTools.map((tool) => tool.name)).toEqual(
      ASSISTANT_TOOL_ALLOWLIST,
    );
    for (const tool of host.registeredTools) {
      expect(tool.description.length).toBeGreaterThan(0);
      expect(tool.inputSchema).toBeDefined();
    }

    await expect(
      turn.callTool('remember', {
        fact: 'Prefers Arabic replies',
        userId: USER_B,
        role: 'viewer',
      }),
    ).resolves.toMatchObject({
      ok: true,
      tool: 'remember',
      status: 'remembered',
    });
    expect(mutateSummary).toHaveBeenCalledWith(USER_A, expect.any(Function));

    const fromHandlers = createAssistantToolBridgeFromHandlers({
      read: {
        list_assets: jest.fn(),
        get_asset: jest.fn(),
        list_categories: jest.fn(),
        get_dashboard_indicators: jest.fn(),
        list_map_assets: jest.fn(),
      },
      writeProposal: {
        propose_asset_create: jest.fn(),
        propose_asset_update: jest.fn(),
        propose_asset_status_change: jest.fn(),
        propose_asset_soft_delete: jest.fn(),
        propose_category_create: jest.fn(),
        propose_category_update: jest.fn(),
        propose_category_delete: jest.fn(),
      },
      memory: {
        remember: jest.fn(),
        forget: jest.fn(),
      },
    });
    expect(
      fromHandlers.bindTurn(CONTEXT_B).tools.map((tool) => tool.name),
    ).toEqual(ASSISTANT_TOOL_ALLOWLIST);
  });

  it('validates and freezes server-derived turn contexts and rejects malformed ones', () => {
    const context = createAssistantTurnToolContext(CONTEXT_A);
    expect(context).toEqual(CONTEXT_A);
    expect(Object.isFrozen(context)).toBe(true);
    expect(Object.keys(context)).toEqual([
      'userId',
      'role',
      'conversationId',
      'turnId',
    ]);

    const withExtraSource = {
      userId: `  ${USER_A}  `,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      turnId: 'turn-a',
      extra: 'ignored',
    };
    const withExtra = createAssistantTurnToolContext(withExtraSource);
    expect(withExtra.userId).toBe(USER_A);
    expect('extra' in withExtra).toBe(false);

    const generatedTurnId = createAssistantTurnToolContext({
      userId: USER_A,
      role: 'viewer',
      conversationId: CONVERSATION_A,
    });
    expect(generatedTurnId.turnId).toBeTruthy();

    for (const invalid of [
      { ...CONTEXT_A, userId: '   ' },
      { ...CONTEXT_A, userId: '' },
      { ...CONTEXT_A, role: 'guest' },
      { ...CONTEXT_A, role: 'admin' },
      { ...CONTEXT_A, conversationId: 'not-a-uuid' },
      { ...CONTEXT_A, turnId: '   ' },
    ]) {
      expect(() => createAssistantTurnToolContext(invalid)).toThrow(
        AssistantToolContextError,
      );
    }

    expect(getCurrentAssistantTurnContext()).toBeUndefined();
    expect(() => requireCurrentAssistantTurnContext()).toThrow(
      AssistantToolContextError,
    );

    const scoped = runWithAssistantTurnContext(context, () =>
      requireCurrentAssistantTurnContext(),
    );
    expect(scoped).toBe(context);
    expect(getCurrentAssistantTurnContext()).toBeUndefined();
  });

  it('keeps the bridge layer boundary free of SDK, data access, logging, and confirm/cancel/execute tools', () => {
    const bridgeSource = sourceText('assistant-tool-bridge.ts');
    const contextSource = sourceText('tool-context.ts');

    for (const source of [bridgeSource, contextSource]) {
      expect(source).not.toMatch(/['"]@opencode\/sdk['"]/);
      expect(source).not.toMatch(/['"]typeorm['"]/);
      expect(source).not.toMatch(
        /\b(getRepository|DataSource|EntityManager|Repository|createQueryBuilder)\b/,
      );
      expect(source).not.toMatch(
        /\b(SELECT|INSERT|UPDATE|DELETE|ALTER\s+TABLE)\b/,
      );
      expect(source).not.toMatch(/\b(Logger|console)\b/);
      expect(source).not.toMatch(
        /name:\s*['"`][^'"`]*(confirm|cancel|execute|approve|bypass)/i,
      );
    }

    const relativeImports = Array.from(
      bridgeSource.matchAll(/from\s+['"](\.[^'"]+)['"]/g),
      (match) => match[1],
    );
    for (const specifier of relativeImports) {
      expect(specifier).toMatch(
        /^\.\.\/(agent|groq|services)\/|^\.\/assistant-(memory|read|write-proposal)\.tools$|^\.\/assistant-tool-catalog$|^\.\/tool-context$/,
      );
    }
  });
});
