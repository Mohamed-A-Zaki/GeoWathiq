import {
  BadRequestException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import {
  ASSISTANT_READ_TOOL_NAMES,
  ASSISTANT_TOOL_ALLOWLIST,
} from '../../../src/modules/assistant/agent/assistant-agent.allowlist';
import type { AssistantToolContext } from '../../../src/modules/assistant/opencode/assistant-host.adapter';
import {
  createAssistantReadToolDefinitions,
  createAssistantReadToolHandlers,
  createAssistantReadTools,
  type AssistantReadToolDefinition,
  type AssistantReadToolDependencies,
  type AssistantReadToolHandlers,
} from '../../../src/modules/assistant/tools/assistant-read.tools';

const CATEGORY_ID = '0192f0c4-0000-7000-8000-000000000301';
const ASSET_ID = '0192f0c4-0000-7000-8000-000000000401';
const OTHER_ASSET_ID = '0192f0c4-0000-7000-8000-000000000402';
const USER_A = '0192f0c4-0000-7000-8000-000000000501';
const USER_B = '0192f0c4-0000-7000-8000-000000000502';
const USER_C = '0192f0c4-0000-7000-8000-000000000503';
const CONVERSATION_A = '0192f0c4-0000-7000-8000-000000001001';
const CONVERSATION_B = '0192f0c4-0000-7000-8000-000000001002';
const ASSET_NUMBER = 'AST-000123';

const CONTEXT_ADMIN: AssistantToolContext = {
  userId: USER_A,
  role: 'system_admin',
  conversationId: CONVERSATION_A,
};

const CONTEXT_VIEWER: AssistantToolContext = {
  userId: USER_C,
  role: 'viewer',
  conversationId: CONVERSATION_B,
};

type ReadToolName = keyof AssistantReadToolHandlers;

function makeAsset(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: ASSET_ID,
    assetNumber: ASSET_NUMBER,
    name: 'Light pole 14',
    category: {
      id: CATEGORY_ID,
      nameAr: 'أعمدة الإنارة',
      nameEn: 'Light poles',
    },
    status: 'good',
    location: { latitude: 24.7136, longitude: 46.6753 },
    photoUrl: '/api/v1/photos/asset-photo.jpg',
    notes: 'Near the north gate',
    createdByUserId: USER_A,
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    ...overrides,
  };
}

function makeCategory(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: CATEGORY_ID,
    nameAr: 'أعمدة الإنارة',
    nameEn: 'Light poles',
    description: null,
    assetCount: 4,
    createdAt: '2026-12-16T08:00:00.000Z',
    updatedAt: '2026-12-16T08:00:00.000Z',
    ...overrides,
  };
}

function makeMapAsset(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: ASSET_ID,
    assetNumber: ASSET_NUMBER,
    name: 'Light pole 14',
    status: 'good',
    categoryId: CATEGORY_ID,
    latitude: 24.7136,
    longitude: 46.6753,
    ...overrides,
  };
}

function makeListResult(
  items: Record<string, unknown>[] = [makeAsset()],
  meta: Record<string, unknown> = {},
): { items: Record<string, unknown>[]; meta: Record<string, unknown> } {
  return {
    items,
    meta: {
      page: 1,
      pageSize: 10,
      total: items.length,
      totalPages: items.length === 0 ? 0 : 1,
      ...meta,
    },
  };
}

function makeSummary(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    total: 5,
    byCategory: [
      {
        categoryId: CATEGORY_ID,
        nameAr: 'أعمدة الإنارة',
        nameEn: 'Light poles',
        count: 5,
      },
      {
        categoryId: '0192f0c4-0000-7000-8000-000000000302',
        nameAr: 'الأشجار',
        nameEn: 'Trees',
        count: 0,
      },
    ],
    byStatus: [
      { status: 'good', count: 3 },
      { status: 'needs_maintenance', count: 0 },
      { status: 'out_of_service', count: 2 },
    ],
    ...overrides,
  };
}

function createHarness(): {
  assetsService: { getAsset: jest.Mock };
  assetsSearchService: { list: jest.Mock; map: jest.Mock };
  categoriesService: { listOptions: jest.Mock };
  dashboardService: { getSummary: jest.Mock };
  dependencies: AssistantReadToolDependencies;
  handlers: AssistantReadToolHandlers;
  definitions: readonly AssistantReadToolDefinition[];
} {
  const assetsService = { getAsset: jest.fn() };
  const assetsSearchService = { list: jest.fn(), map: jest.fn() };
  const categoriesService = { listOptions: jest.fn() };
  const dashboardService = { getSummary: jest.fn() };
  const dependencies = {
    assetsService,
    assetsSearchService,
    categoriesService,
    dashboardService,
  } as unknown as AssistantReadToolDependencies;
  const handlers = createAssistantReadToolHandlers(dependencies);
  const definitions = createAssistantReadToolDefinitions(handlers);
  return {
    assetsService,
    assetsSearchService,
    categoriesService,
    dashboardService,
    dependencies,
    handlers,
    definitions,
  };
}

describe('assistant read tools', () => {
  it('exposes only the allowlisted read tool names with compact, safe input schemas', () => {
    const harness = createHarness();
    const { definitions, handlers, dependencies } = harness;

    expect(definitions.map((definition) => definition.name)).toEqual([
      ...ASSISTANT_READ_TOOL_NAMES,
    ]);
    expect(Object.keys(handlers).sort()).toEqual(
      [...ASSISTANT_READ_TOOL_NAMES].sort(),
    );
    expect(
      createAssistantReadTools(dependencies).map(
        (definition) => definition.name,
      ),
    ).toEqual([...ASSISTANT_READ_TOOL_NAMES]);

    for (const definition of definitions) {
      expect(ASSISTANT_TOOL_ALLOWLIST).toContain(definition.name);
      expect(definition.name).not.toMatch(
        /confirm|cancel|execute|approve|shell|bash|web|fetch/i,
      );
      expect(typeof definition.handler).toBe('function');
      expect(definition.description.length).toBeGreaterThan(0);
      expect(Object.isFrozen(definition)).toBe(true);

      const schema = definition.inputSchema as {
        type?: unknown;
        additionalProperties?: unknown;
        properties?: Record<string, unknown>;
      };
      expect(schema.type).toBe('object');
      expect(schema.additionalProperties).toBe(false);
      expect(Object.keys(schema.properties ?? {})).not.toEqual(
        expect.arrayContaining([
          'userId',
          'role',
          'permissions',
          'conversationId',
          'sessionId',
        ]),
      );
    }

    const listSchema = harness.definitions[0].inputSchema as {
      properties: Record<string, unknown>;
    };
    expect(Object.keys(listSchema.properties)).toEqual([
      'search',
      'categoryId',
      'status',
      'from',
      'to',
      'sort',
      'order',
      'page',
    ]);

    const getSchema = harness.definitions[1].inputSchema as {
      properties: Record<string, unknown>;
    };
    expect(Object.keys(getSchema.properties)).toEqual(['id', 'assetNumber']);

    const mapSchema = harness.definitions[4].inputSchema as {
      properties: Record<string, unknown>;
    };
    expect(Object.keys(mapSchema.properties)).toEqual([
      'search',
      'categoryId',
      'status',
      'from',
      'to',
    ]);
    expect(Object.keys(mapSchema.properties)).not.toEqual(
      expect.arrayContaining(['sort', 'order', 'page']),
    );
  });

  it('delegates asset list queries to AssetsSearchService with the DTO contract, clamped pagination, and zero-result flag', async () => {
    const harness = createHarness();
    const { assetsSearchService, handlers } = harness;
    const result = makeListResult([makeAsset()], {
      page: 2,
      pageSize: 10,
      total: 23,
      totalPages: 3,
    });
    assetsSearchService.list.mockResolvedValue(result);

    const query = {
      search: '  أعمدة الإنارة  ',
      categoryId: CATEGORY_ID,
      status: 'needs_maintenance',
      from: '2026-03-01',
      to: '2026-03-05',
      sort: 'name',
      order: 'asc',
      page: 2,
    };
    const success = await handlers.list_assets(
      { ...query, page: '2' },
      CONTEXT_ADMIN,
    );
    expect(assetsSearchService.list).toHaveBeenCalledWith(query);
    expect(success).toEqual({
      ok: true,
      tool: 'list_assets',
      data: result,
      isEmpty: false,
    });

    const clampedResult = makeListResult([makeAsset()], {
      page: 2,
      pageSize: 10,
      total: 12,
      totalPages: 2,
    });
    assetsSearchService.list.mockResolvedValueOnce(clampedResult);
    const clamped = await handlers.list_assets({ page: 99 }, CONTEXT_ADMIN);
    expect(assetsSearchService.list).toHaveBeenLastCalledWith({ page: 99 });
    expect(clamped).toEqual({
      ok: true,
      tool: 'list_assets',
      data: clampedResult,
      isEmpty: false,
    });

    const emptyResult = makeListResult([], {
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
    });
    assetsSearchService.list.mockResolvedValueOnce(emptyResult);
    const empty = await handlers.list_assets({}, CONTEXT_ADMIN);
    expect(empty).toEqual({
      ok: true,
      tool: 'list_assets',
      data: emptyResult,
      isEmpty: true,
      message: 'No assets matched the criteria.',
    });

    assetsSearchService.list.mockResolvedValueOnce(result);
    await handlers.list_assets(undefined, CONTEXT_ADMIN);
    expect(assetsSearchService.list).toHaveBeenLastCalledWith({});
  });

  it('gets one asset by id or exact asset number and reports a safe not-found error', async () => {
    const harness = createHarness();
    const { assetsService, assetsSearchService, handlers } = harness;
    const asset = makeAsset();

    assetsService.getAsset.mockResolvedValue(asset);
    const byId = await handlers.get_asset({ id: ASSET_ID }, CONTEXT_ADMIN);
    expect(assetsService.getAsset).toHaveBeenCalledWith(ASSET_ID);
    expect(byId).toEqual({
      ok: true,
      tool: 'get_asset',
      data: { asset },
      isEmpty: false,
    });

    assetsSearchService.list.mockResolvedValueOnce(
      makeListResult([
        makeAsset({
          id: OTHER_ASSET_ID,
          assetNumber: 'AST-0001234',
          name: 'Different pole',
        }),
        asset,
      ]),
    );
    const byNumber = await handlers.get_asset(
      { assetNumber: '  AST-000123  ' },
      CONTEXT_VIEWER,
    );
    expect(assetsSearchService.list).toHaveBeenCalledWith({
      search: ASSET_NUMBER,
      sort: 'relevance',
    });
    expect(byNumber).toEqual({
      ok: true,
      tool: 'get_asset',
      data: { asset },
      isEmpty: false,
    });
    expect(assetsService.getAsset).toHaveBeenCalledTimes(1);

    assetsSearchService.list.mockResolvedValueOnce(
      makeListResult([
        makeAsset({
          id: OTHER_ASSET_ID,
          assetNumber: 'AST-0001234',
          name: 'Different pole',
        }),
      ]),
    );
    const missing = await handlers.get_asset(
      { assetNumber: ASSET_NUMBER },
      CONTEXT_VIEWER,
    );
    expect(missing).toEqual({
      ok: false,
      tool: 'get_asset',
      error: {
        code: 'ASSET_NOT_FOUND',
        message: 'Asset not found.',
      },
    });
  });

  it('delegates categories with counts, dashboard indicators with all statuses and zeros, and the map feed', async () => {
    const harness = createHarness();
    const {
      categoriesService,
      dashboardService,
      assetsSearchService,
      handlers,
    } = harness;

    const categories = {
      items: [
        makeCategory(),
        makeCategory({ id: OTHER_ASSET_ID, assetCount: 0 }),
      ],
    };
    categoriesService.listOptions.mockResolvedValue(categories);
    const categoriesResult = await handlers.list_categories({}, CONTEXT_VIEWER);
    expect(categoriesService.listOptions.mock.calls[0]).toEqual([]);
    expect(categoriesResult).toEqual({
      ok: true,
      tool: 'list_categories',
      data: categories,
      isEmpty: false,
    });

    const summary = makeSummary();
    dashboardService.getSummary.mockResolvedValue(summary);
    const dashboardResult = await handlers.get_dashboard_indicators(
      undefined,
      CONTEXT_VIEWER,
    );
    expect(dashboardService.getSummary.mock.calls[0]).toEqual([]);
    expect(dashboardResult).toEqual({
      ok: true,
      tool: 'get_dashboard_indicators',
      data: summary,
      isEmpty: false,
    });
    const dashboardData = (dashboardResult as { data: Record<string, unknown> })
      .data;
    expect(dashboardData.byStatus).toEqual([
      { status: 'good', count: 3 },
      { status: 'needs_maintenance', count: 0 },
      { status: 'out_of_service', count: 2 },
    ]);
    expect(dashboardData.byCategory).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ categoryId: CATEGORY_ID, count: 5 }),
        expect.objectContaining({ count: 0 }),
      ]),
    );

    const mapItems = {
      items: [
        makeMapAsset(),
        makeMapAsset({ id: OTHER_ASSET_ID, status: 'out_of_service' }),
      ],
    };
    assetsSearchService.map.mockResolvedValue(mapItems);
    const mapQuery = {
      search: 'pole',
      categoryId: CATEGORY_ID,
      status: 'good',
      from: '2026-12-01',
      to: '2026-12-31',
    };
    const mapResult = await handlers.list_map_assets(mapQuery, CONTEXT_ADMIN);
    expect(assetsSearchService.map).toHaveBeenCalledWith(mapQuery);
    expect(mapResult).toEqual({
      ok: true,
      tool: 'list_map_assets',
      data: mapItems,
      isEmpty: false,
    });
  });

  it('explicitly flags zero results for every list-style tool', async () => {
    const harness = createHarness();
    const {
      assetsSearchService,
      categoriesService,
      dashboardService,
      handlers,
    } = harness;

    const emptyList = makeListResult([], {
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
    });
    assetsSearchService.list.mockResolvedValueOnce(emptyList);
    expect(await handlers.list_assets({}, CONTEXT_ADMIN)).toEqual({
      ok: true,
      tool: 'list_assets',
      data: emptyList,
      isEmpty: true,
      message: 'No assets matched the criteria.',
    });

    const emptyCategories = { items: [] };
    categoriesService.listOptions.mockResolvedValueOnce(emptyCategories);
    expect(await handlers.list_categories({}, CONTEXT_ADMIN)).toEqual({
      ok: true,
      tool: 'list_categories',
      data: emptyCategories,
      isEmpty: true,
      message: 'No categories found.',
    });

    const zeroSummary = {
      total: 0,
      byCategory: [
        {
          categoryId: CATEGORY_ID,
          nameAr: 'أعمدة الإنارة',
          nameEn: 'Light poles',
          count: 0,
        },
      ],
      byStatus: [
        { status: 'good', count: 0 },
        { status: 'needs_maintenance', count: 0 },
        { status: 'out_of_service', count: 0 },
      ],
    };
    dashboardService.getSummary.mockResolvedValueOnce(zeroSummary);
    expect(await handlers.get_dashboard_indicators({}, CONTEXT_ADMIN)).toEqual({
      ok: true,
      tool: 'get_dashboard_indicators',
      data: zeroSummary,
      isEmpty: true,
      message: 'No active assets exist; all indicator counts are zero.',
    });

    const emptyMap = { items: [] };
    assetsSearchService.map.mockResolvedValueOnce(emptyMap);
    expect(await handlers.list_map_assets({}, CONTEXT_ADMIN)).toEqual({
      ok: true,
      tool: 'list_map_assets',
      data: emptyMap,
      isEmpty: true,
      message: 'No map assets matched the criteria.',
    });
  });

  it('ignores model-supplied identity, role, and permission fields and evaluates both roles through the same service path', async () => {
    const observed: unknown[] = [];

    for (const context of [CONTEXT_ADMIN, CONTEXT_VIEWER]) {
      const harness = createHarness();
      const {
        assetsService,
        assetsSearchService,
        categoriesService,
        dashboardService,
        handlers,
      } = harness;
      const overrides = {
        userId: USER_B,
        user_id: USER_B,
        role: context.role === 'viewer' ? 'system_admin' : 'viewer',
        userRole: 'system_admin',
        actorId: USER_B,
        permissions: ['write'],
        accountStatus: 'inactive',
        conversationId: 'fake-conversation',
        sessionId: 'fake-session',
      };

      const listResult = makeListResult();
      assetsSearchService.list.mockResolvedValue(listResult);
      const listQuery = {
        search: 'أعمدة',
        categoryId: CATEGORY_ID,
        status: 'good',
        from: '2026-12-01',
        to: '2026-12-31',
        sort: 'name',
        order: 'asc',
        page: 2,
      };
      const listOutput = await handlers.list_assets(
        { ...listQuery, ...overrides },
        context,
      );
      expect(assetsSearchService.list).toHaveBeenCalledTimes(1);
      expect(assetsSearchService.list).toHaveBeenCalledWith(listQuery);
      expect(listOutput).toEqual({
        ok: true,
        tool: 'list_assets',
        data: listResult,
        isEmpty: false,
      });
      const serializedList = JSON.stringify(listOutput);
      expect(serializedList).not.toContain(USER_B);
      expect(serializedList).not.toContain('fake-conversation');
      expect(serializedList).not.toContain('fake-session');

      const asset = makeAsset();
      assetsService.getAsset.mockResolvedValue(asset);
      const getOutput = await handlers.get_asset(
        { id: ASSET_ID, ...overrides },
        context,
      );
      expect(assetsService.getAsset).toHaveBeenCalledTimes(1);
      expect(assetsService.getAsset).toHaveBeenCalledWith(ASSET_ID);
      expect(getOutput).toEqual({
        ok: true,
        tool: 'get_asset',
        data: { asset },
        isEmpty: false,
      });

      const categories = { items: [makeCategory()] };
      categoriesService.listOptions.mockResolvedValue(categories);
      const categoryOutput = await handlers.list_categories(
        { ...overrides },
        context,
      );
      expect(categoriesService.listOptions.mock.calls[0]).toEqual([]);
      expect(categoryOutput).toEqual({
        ok: true,
        tool: 'list_categories',
        data: categories,
        isEmpty: false,
      });

      const summary = makeSummary();
      dashboardService.getSummary.mockResolvedValue(summary);
      const dashboardOutput = await handlers.get_dashboard_indicators(
        { ...overrides },
        context,
      );
      expect(dashboardService.getSummary.mock.calls[0]).toEqual([]);
      expect(dashboardOutput).toEqual({
        ok: true,
        tool: 'get_dashboard_indicators',
        data: summary,
        isEmpty: false,
      });

      const mapItems = { items: [makeMapAsset()] };
      assetsSearchService.map.mockResolvedValue(mapItems);
      const mapOutput = await handlers.list_map_assets(
        { categoryId: CATEGORY_ID, ...overrides },
        context,
      );
      expect(assetsSearchService.map).toHaveBeenCalledTimes(1);
      expect(assetsSearchService.map).toHaveBeenCalledWith({
        categoryId: CATEGORY_ID,
      });
      expect(mapOutput).toEqual({
        ok: true,
        tool: 'list_map_assets',
        data: mapItems,
        isEmpty: false,
      });

      observed.push({
        listOutput,
        getOutput,
        categoryOutput,
        dashboardOutput,
        mapOutput,
      });
    }

    expect(observed[0]).toEqual(observed[1]);
  });

  it('returns clear validation errors for invalid or unknown arguments before calling any service', async () => {
    const harness = createHarness();
    const {
      handlers,
      assetsService,
      assetsSearchService,
      categoriesService,
      dashboardService,
    } = harness;
    const invalidCases: Array<{
      tool: ReadToolName;
      input: unknown;
      code: string;
      field: string;
    }> = [
      {
        tool: 'list_assets',
        input: null,
        code: 'INVALID_ARGUMENTS',
        field: 'arguments',
      },
      {
        tool: 'list_assets',
        input: 'search',
        code: 'INVALID_ARGUMENTS',
        field: 'arguments',
      },
      {
        tool: 'list_assets',
        input: [],
        code: 'INVALID_ARGUMENTS',
        field: 'arguments',
      },
      {
        tool: 'list_assets',
        input: { search: 42 },
        code: 'SEARCH_INVALID',
        field: 'search',
      },
      {
        tool: 'list_assets',
        input: { search: { secret: 'SELECT password_hash' } },
        code: 'SEARCH_INVALID',
        field: 'search',
      },
      {
        tool: 'list_assets',
        input: { categoryId: 'not-a-uuid' },
        code: 'CATEGORY_ID_INVALID',
        field: 'categoryId',
      },
      {
        tool: 'list_assets',
        input: { status: 'active' },
        code: 'ASSET_STATUS_INVALID',
        field: 'status',
      },
      {
        tool: 'list_assets',
        input: { from: '2026-02-30' },
        code: 'DATE_INVALID',
        field: 'from',
      },
      {
        tool: 'list_assets',
        input: { to: '2026-13-01' },
        code: 'DATE_INVALID',
        field: 'to',
      },
      {
        tool: 'list_assets',
        input: { from: '2026-03-05', to: '2026-03-01' },
        code: 'DATE_RANGE_INVALID',
        field: 'to',
      },
      {
        tool: 'list_assets',
        input: { sort: 'bad' },
        code: 'SORT_INVALID',
        field: 'sort',
      },
      {
        tool: 'list_assets',
        input: { order: 'up' },
        code: 'ORDER_INVALID',
        field: 'order',
      },
      {
        tool: 'list_assets',
        input: { page: 0 },
        code: 'PAGE_INVALID',
        field: 'page',
      },
      {
        tool: 'list_assets',
        input: { page: -1 },
        code: 'PAGE_INVALID',
        field: 'page',
      },
      {
        tool: 'list_assets',
        input: { page: 1.5 },
        code: 'PAGE_INVALID',
        field: 'page',
      },
      {
        tool: 'list_assets',
        input: { page: '1.5' },
        code: 'PAGE_INVALID',
        field: 'page',
      },
      {
        tool: 'list_assets',
        input: { page: '01' },
        code: 'PAGE_INVALID',
        field: 'page',
      },
      {
        tool: 'list_assets',
        input: { page: '1e2' },
        code: 'PAGE_INVALID',
        field: 'page',
      },
      {
        tool: 'list_assets',
        input: { foo: 'bar' },
        code: 'UNKNOWN_FIELD',
        field: 'foo',
      },
      {
        tool: 'list_map_assets',
        input: { sort: 'name' },
        code: 'UNKNOWN_FIELD',
        field: 'sort',
      },
      {
        tool: 'list_map_assets',
        input: { order: 'asc' },
        code: 'UNKNOWN_FIELD',
        field: 'order',
      },
      {
        tool: 'list_map_assets',
        input: { page: 2 },
        code: 'UNKNOWN_FIELD',
        field: 'page',
      },
      {
        tool: 'list_map_assets',
        input: { categoryId: 'bad' },
        code: 'CATEGORY_ID_INVALID',
        field: 'categoryId',
      },
      {
        tool: 'list_map_assets',
        input: { status: 'bad' },
        code: 'ASSET_STATUS_INVALID',
        field: 'status',
      },
      {
        tool: 'list_categories',
        input: { search: 'x' },
        code: 'UNKNOWN_FIELD',
        field: 'search',
      },
      {
        tool: 'get_dashboard_indicators',
        input: { status: 'good' },
        code: 'UNKNOWN_FIELD',
        field: 'status',
      },
      {
        tool: 'get_asset',
        input: {},
        code: 'ID_OR_ASSET_NUMBER_REQUIRED',
        field: 'arguments',
      },
      {
        tool: 'get_asset',
        input: { id: ASSET_ID, assetNumber: ASSET_NUMBER },
        code: 'ID_OR_ASSET_NUMBER_CONFLICT',
        field: 'arguments',
      },
      {
        tool: 'get_asset',
        input: { id: 'not-a-uuid' },
        code: 'ID_INVALID',
        field: 'id',
      },
      {
        tool: 'get_asset',
        input: { assetNumber: '   ' },
        code: 'ASSET_NUMBER_INVALID',
        field: 'assetNumber',
      },
      {
        tool: 'get_asset',
        input: { id: ASSET_ID, foo: 'bar' },
        code: 'UNKNOWN_FIELD',
        field: 'foo',
      },
    ];

    for (const invalid of invalidCases) {
      const result = (await handlers[invalid.tool](
        invalid.input,
        CONTEXT_ADMIN,
      )) as {
        ok: boolean;
        tool: string;
        error?: {
          code: string;
          message: string;
          details?: Array<{ field: string; code: string; message: string }>;
        };
      };
      expect(result.ok).toBe(false);
      expect(result.tool).toBe(invalid.tool);
      expect(result.error?.code).toBe('VALIDATION_FAILED');
      expect(result.error?.message).toBe('Invalid tool arguments.');
      const detail = result.error?.details?.find(
        (entry) => entry.field === invalid.field,
      );
      expect(detail?.code).toBe(invalid.code);
      expect(typeof detail?.message).toBe('string');
      expect(JSON.stringify(result)).not.toContain('SELECT password_hash');
    }

    expect(assetsService.getAsset).not.toHaveBeenCalled();
    expect(assetsSearchService.list).not.toHaveBeenCalled();
    expect(assetsSearchService.map).not.toHaveBeenCalled();
    expect(categoriesService.listOptions).not.toHaveBeenCalled();
    expect(dashboardService.getSummary).not.toHaveBeenCalled();
  });

  it('rejects an invalid or missing server context before calling any service', async () => {
    const harness = createHarness();
    const {
      handlers,
      assetsService,
      assetsSearchService,
      categoriesService,
      dashboardService,
    } = harness;
    const validInputs: Record<ReadToolName, unknown> = {
      list_assets: {},
      get_asset: { id: ASSET_ID },
      list_categories: {},
      get_dashboard_indicators: {},
      list_map_assets: {},
    };
    const invalidContexts: unknown[] = [
      null,
      {},
      { ...CONTEXT_ADMIN, userId: '   ' },
      { ...CONTEXT_ADMIN, role: 'guest' },
      { ...CONTEXT_ADMIN, role: '' },
      { ...CONTEXT_VIEWER, userId: undefined },
    ];

    for (const tool of Object.keys(validInputs) as ReadToolName[]) {
      for (const context of invalidContexts) {
        const result = await handlers[tool](
          validInputs[tool],
          context as AssistantToolContext,
        );
        expect(result).toEqual({
          ok: false,
          tool,
          error: {
            code: 'ASSISTANT_CONTEXT_INVALID',
            message: 'A valid signed-in user context is required.',
          },
        });
      }
    }

    expect(assetsService.getAsset).not.toHaveBeenCalled();
    expect(assetsSearchService.list).not.toHaveBeenCalled();
    expect(assetsSearchService.map).not.toHaveBeenCalled();
    expect(categoriesService.listOptions).not.toHaveBeenCalled();
    expect(dashboardService.getSummary).not.toHaveBeenCalled();
  });

  it('maps service exceptions to fixed safe tool errors without internal details', async () => {
    const cases: Array<{
      tool: ReadToolName;
      input: unknown;
      configure: (harness: ReturnType<typeof createHarness>) => void;
      code: string;
      message: string;
    }> = [
      {
        tool: 'get_asset',
        input: { id: ASSET_ID },
        configure: (harness) =>
          harness.assetsService.getAsset.mockRejectedValueOnce(
            new NotFoundException({
              code: 'ASSET_NOT_FOUND',
              message: 'Asset not found',
            }),
          ),
        code: 'ASSET_NOT_FOUND',
        message: 'Asset not found.',
      },
      {
        tool: 'get_asset',
        input: { id: ASSET_ID },
        configure: (harness) =>
          harness.assetsService.getAsset.mockRejectedValueOnce(
            new Error(
              'SELECT password_hash FROM users; at /srv/geowathiq/.env stack trace',
            ),
          ),
        code: 'TOOL_EXECUTION_FAILED',
        message: 'The requested data could not be loaded.',
      },
      {
        tool: 'list_assets',
        input: {},
        configure: (harness) =>
          harness.assetsSearchService.list.mockRejectedValueOnce(
            new BadRequestException({
              code: 'VALIDATION_FAILED',
              message: '/home/internal/secret token=abc',
              details: [
                {
                  field: 'x',
                  code: 'SECRET',
                  message: 'token=abc',
                },
              ],
            }),
          ),
        code: 'INVALID_REQUEST',
        message: 'The request parameters are invalid.',
      },
      {
        tool: 'list_categories',
        input: {},
        configure: (harness) =>
          harness.categoriesService.listOptions.mockRejectedValueOnce(
            new HttpException('internal /var/app/path', 500),
          ),
        code: 'TOOL_REQUEST_FAILED',
        message: 'The requested data could not be loaded.',
      },
      {
        tool: 'get_dashboard_indicators',
        input: {},
        configure: (harness) =>
          harness.dashboardService.getSummary.mockRejectedValueOnce(
            new NotFoundException('secret /internal/path token=abc'),
          ),
        code: 'NOT_FOUND',
        message: 'The requested data was not found.',
      },
      {
        tool: 'list_map_assets',
        input: {},
        configure: (harness) =>
          harness.assetsSearchService.map.mockRejectedValueOnce(
            new Error('postgres://user:password@localhost/secret stack trace'),
          ),
        code: 'TOOL_EXECUTION_FAILED',
        message: 'The requested data could not be loaded.',
      },
    ];

    for (const testCase of cases) {
      const harness = createHarness();
      testCase.configure(harness);
      const result: unknown = await harness.handlers[testCase.tool](
        testCase.input,
        CONTEXT_ADMIN,
      );
      expect(result).toEqual({
        ok: false,
        tool: testCase.tool,
        error: {
          code: testCase.code,
          message: testCase.message,
        },
      });
      const serialized = JSON.stringify(result);
      for (const forbidden of [
        'SELECT',
        'password_hash',
        '/srv',
        '/home',
        '/var',
        'token=abc',
        'SECRET',
        'postgres://',
        'stack trace',
        '/internal/path',
        '/var/app/path',
      ]) {
        expect(serialized).not.toContain(forbidden);
      }
      expect(Object.keys((result as { error: object }).error).sort()).toEqual([
        'code',
        'message',
      ]);
    }
  });
});
