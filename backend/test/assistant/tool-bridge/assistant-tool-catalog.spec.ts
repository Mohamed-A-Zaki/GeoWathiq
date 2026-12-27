import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ASSISTANT_AGENT_DEFINITION,
  ASSISTANT_DISABLED_BUILTIN_TOOL_NAMES,
} from '../../../src/modules/assistant/agent/assistant-agent.definition';
import { ASSISTANT_TOOL_ALLOWLIST } from '../../../src/modules/assistant/agent/assistant-agent.allowlist';
import {
  ASSISTANT_TOOL_CATALOG,
  ASSISTANT_TOOL_CATALOG_BY_NAME,
  ASSISTANT_TOOL_GROUPS,
  getAssistantToolCatalogEntry,
  isAssistantCatalogToolName,
} from '../../../src/modules/assistant/tools/assistant-tool-catalog';
import type {
  AssistantToolContext,
  AssistantToolDefinition,
} from '../../../src/modules/assistant/groq/assistant-host.adapter';
import {
  AssistantToolBridgeConfigurationError,
  createAssistantToolBridge,
  type AssistantToolHandler,
} from '../../../src/modules/assistant/tools/assistant-tool-bridge';

const EXPECTED_NAMES = [
  'list_assets',
  'get_asset',
  'list_categories',
  'get_dashboard_indicators',
  'list_map_assets',
  'propose_asset_create',
  'propose_asset_update',
  'propose_asset_status_change',
  'propose_asset_soft_delete',
  'propose_category_create',
  'propose_category_update',
  'propose_category_delete',
  'remember',
  'forget',
] as const;

const EXPECTED_GROUPS: Record<(typeof EXPECTED_NAMES)[number], string> = {
  list_assets: 'read',
  get_asset: 'read',
  list_categories: 'read',
  get_dashboard_indicators: 'read',
  list_map_assets: 'read',
  propose_asset_create: 'write-proposal',
  propose_asset_update: 'write-proposal',
  propose_asset_status_change: 'write-proposal',
  propose_asset_soft_delete: 'write-proposal',
  propose_category_create: 'write-proposal',
  propose_category_update: 'write-proposal',
  propose_category_delete: 'write-proposal',
  remember: 'memory',
  forget: 'memory',
};

const FORBIDDEN_OR_BUILTIN_NAMES = [
  ...ASSISTANT_DISABLED_BUILTIN_TOOL_NAMES,
  'confirm_pending_action',
  'cancel_pending_action',
  'execute_pending_action',
  'approve_pending_action',
  'confirm',
  'cancel',
  'execute',
  'approve',
  'bypass_permissions',
  'upload_asset_photo',
  'remove_asset_photo',
  'photo_upload',
  'photo_removal',
];

const catalogSourcePath = join(
  __dirname,
  '..',
  '..',
  '..',
  'src',
  'modules',
  'assistant',
  'tools',
  'assistant-tool-catalog.ts',
);

function makeBridgeFor(
  handlers: Record<string, AssistantToolHandler>,
  definitions: readonly AssistantToolDefinition[],
) {
  return createAssistantToolBridge({ handlers, definitions });
}

function makeHandlers(): Record<string, jest.Mock> {
  const handlers: Record<string, jest.Mock> = {};
  for (const name of EXPECTED_NAMES) {
    handlers[name] = jest.fn(
      (_input: unknown, context: AssistantToolContext) => ({
        ok: true,
        tool: name,
        userId: context.userId,
      }),
    );
  }
  return handlers;
}

function makeDefinitions(
  handlers: Record<string, AssistantToolHandler>,
): AssistantToolDefinition[] {
  return EXPECTED_NAMES.map((name) => ({
    name,
    description: `GeoWathiq tool ${name}`,
    inputSchema: { type: 'object', additionalProperties: false },
    handler: (input: unknown, context: AssistantToolContext) =>
      handlers[name](input, context),
  }));
}

describe('assistant tool catalog', () => {
  it('is exactly the 14 allowlisted read, write-proposal, and memory tools in order', () => {
    expect(ASSISTANT_TOOL_CATALOG).toHaveLength(14);
    expect(ASSISTANT_TOOL_CATALOG.map((entry) => entry.name)).toEqual([
      ...EXPECTED_NAMES,
    ]);
    expect(ASSISTANT_TOOL_GROUPS).toEqual(['read', 'write-proposal', 'memory']);
    for (const entry of ASSISTANT_TOOL_CATALOG) {
      expect(entry.group).toBe(EXPECTED_GROUPS[entry.name]);
    }
    expect(
      ASSISTANT_TOOL_CATALOG.filter((entry) => entry.group === 'read'),
    ).toHaveLength(5);
    expect(
      ASSISTANT_TOOL_CATALOG.filter(
        (entry) => entry.group === 'write-proposal',
      ),
    ).toHaveLength(7);
    expect(
      ASSISTANT_TOOL_CATALOG.filter((entry) => entry.group === 'memory'),
    ).toHaveLength(2);
    expect(
      new Set(ASSISTANT_TOOL_CATALOG.map((entry) => entry.name)).size,
    ).toBe(14);
    expect(Object.isFrozen(ASSISTANT_TOOL_CATALOG)).toBe(true);
    for (const entry of ASSISTANT_TOOL_CATALOG) {
      expect(Object.isFrozen(entry)).toBe(true);
      expect(entry.handlerKey).toBe(entry.name);
      expect(entry.description.trim().length).toBeGreaterThan(0);
      expect(entry.inputSchema).toBeDefined();
      expect(typeof entry.inputSchema).toBe('object');
      expect(Object.isFrozen(entry.inputSchema)).toBe(true);
    }
    expect(ASSISTANT_TOOL_CATALOG_BY_NAME.size).toBe(14);
    for (const name of EXPECTED_NAMES) {
      expect(isAssistantCatalogToolName(name)).toBe(true);
      expect(getAssistantToolCatalogEntry(name)?.name).toBe(name);
    }
  });

  it('matches the allowlist, agent definition, bridge allowlist, definitions, and handler map', () => {
    expect(ASSISTANT_TOOL_ALLOWLIST).toEqual([...EXPECTED_NAMES]);
    expect(ASSISTANT_AGENT_DEFINITION.allowedTools).toEqual([
      ...EXPECTED_NAMES,
    ]);

    const handlers = makeHandlers();
    const definitions = makeDefinitions(handlers);
    const bridge = makeBridgeFor(handlers, definitions);
    expect(bridge.allowedToolNames).toEqual([...EXPECTED_NAMES]);
    expect(bridge.agentConfiguration.allowedTools).toEqual([...EXPECTED_NAMES]);
    expect(Object.keys(handlers).sort()).toEqual([...EXPECTED_NAMES].sort());
    expect(definitions.map((definition) => definition.name)).toEqual([
      ...EXPECTED_NAMES,
    ]);
    for (const definition of definitions) {
      const entry = getAssistantToolCatalogEntry(definition.name);
      expect(entry).toBeDefined();
      expect(definition.name).toBe(entry!.name);
    }
  });

  it('contains no built-in host tool, confirm/cancel/execute/approve operation, or photo upload/removal tool', () => {
    const names: readonly string[] = ASSISTANT_TOOL_CATALOG.map(
      (entry) => entry.name,
    );
    for (const name of FORBIDDEN_OR_BUILTIN_NAMES) {
      expect(names).not.toContain(name);
      expect(isAssistantCatalogToolName(name)).toBe(false);
      expect(getAssistantToolCatalogEntry(name)).toBeUndefined();
    }
    for (const name of names) {
      expect(name).not.toMatch(/confirm|cancel|execute|approve|bypass/i);
      expect(name).not.toMatch(/photo/i);
    }
  });

  it('stays free of NestJS, TypeORM, database, and Node-only imports for the plugin build', () => {
    const source = readFileSync(catalogSourcePath, 'utf8');
    expect(source).not.toMatch(/from\s+['"]@nestjs\//);
    expect(source).not.toMatch(/from\s+['"]typeorm['"]/);
    expect(source).not.toMatch(/from\s+['"]node:/);
    expect(source).not.toMatch(/require\s*\(/);
    expect(source).not.toMatch(
      /\b(getRepository|DataSource|EntityManager|Repository|createQueryBuilder|InjectRepository)\b/,
    );
    expect(source).not.toMatch(
      /\b(SELECT|INSERT|UPDATE|DELETE|ALTER\s+TABLE)\b/,
    );
  });

  it('fails fast at construction when the catalog drifts from the allowlist, naming only the affected tools', () => {
    const handlers = makeHandlers();
    const definitions = makeDefinitions(handlers);

    const catalogMissingForget = ASSISTANT_TOOL_CATALOG.filter(
      (entry) => entry.name !== 'forget',
    );
    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: catalogMissingForget,
      }),
    ).toThrow(AssistantToolBridgeConfigurationError);
    try {
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: catalogMissingForget,
      });
    } catch (error) {
      expect(error).toBeInstanceOf(AssistantToolBridgeConfigurationError);
      expect((error as Error).message).toContain(
        'allowlist has unexpected tools: forget',
      );
    }

    const extraCatalogEntry = {
      name: 'delete_everything',
      group: 'read' as const,
      description: 'Not allowlisted',
      inputSchema: { type: 'object' },
      handlerKey: 'delete_everything',
    };
    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: [...ASSISTANT_TOOL_CATALOG, extraCatalogEntry],
      }),
    ).toThrow(/allowlist is missing tools: delete_everything/);

    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: [...ASSISTANT_TOOL_CATALOG, { ...ASSISTANT_TOOL_CATALOG[0] }],
      }),
    ).toThrow(/duplicate catalog entry: list_assets/);

    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: [
          ...ASSISTANT_TOOL_CATALOG,
          {
            name: 'execute_pending_action',
            group: 'write-proposal',
            description: 'Forbidden',
            inputSchema: { type: 'object' },
            handlerKey: 'execute_pending_action',
          },
        ],
      }),
    ).toThrow(/catalog exposes a forbidden operation: execute_pending_action/);

    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: [
          ...ASSISTANT_TOOL_CATALOG,
          {
            name: 'bash',
            group: 'read',
            description: 'Built-in host tool',
            inputSchema: { type: 'object' },
            handlerKey: 'bash',
          },
        ],
      }),
    ).toThrow(/catalog exposes disabled built-in tool: bash/);

    const invalidEntryCatalog = [
      ...ASSISTANT_TOOL_CATALOG.map((entry) =>
        entry.name === 'remember'
          ? { ...entry, group: 'admin' as never }
          : entry,
      ),
    ];
    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: invalidEntryCatalog,
      }),
    ).toThrow(/catalog entry remember has an invalid group/);

    const reorderedCatalog = [
      ...ASSISTANT_TOOL_CATALOG.slice(0, 12),
      ASSISTANT_TOOL_CATALOG[13],
      ASSISTANT_TOOL_CATALOG[12],
    ];
    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: reorderedCatalog,
      }),
    ).toThrow(/allowlist order does not match the catalog/);

    for (const handler of Object.values(handlers)) {
      expect(handler).not.toHaveBeenCalled();
    }
  });

  it('fails fast when a catalog entry carries invalid metadata', () => {
    const handlers = makeHandlers();
    const definitions = makeDefinitions(handlers);
    const withBadDescription = ASSISTANT_TOOL_CATALOG.map((entry) =>
      entry.name === 'get_asset' ? { ...entry, description: '   ' } : entry,
    );
    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: withBadDescription,
      }),
    ).toThrow(/catalog entry get_asset is missing a description/);

    const withBadHandlerKey = ASSISTANT_TOOL_CATALOG.map((entry) =>
      entry.name === 'get_asset'
        ? { ...entry, handlerKey: 'other_tool' }
        : entry,
    );
    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: withBadHandlerKey,
      }),
    ).toThrow(/catalog entry get_asset has an invalid handler key/);

    const withBadSchema = ASSISTANT_TOOL_CATALOG.map((entry) =>
      entry.name === 'get_asset'
        ? { ...entry, inputSchema: null as unknown as Record<string, unknown> }
        : entry,
    );
    expect(() =>
      createAssistantToolBridge({
        handlers,
        definitions,
        catalog: withBadSchema,
      }),
    ).toThrow(/catalog entry get_asset is missing an input schema/);
  });
});
