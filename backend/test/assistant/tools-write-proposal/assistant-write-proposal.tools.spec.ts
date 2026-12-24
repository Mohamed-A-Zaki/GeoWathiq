import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  ASSISTANT_TOOL_ALLOWLIST,
  ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES,
} from '../../../src/modules/assistant/agent/assistant-agent.allowlist';
import {
  AssistantActionType,
  AssistantPendingActionStatus,
} from '../../../src/modules/assistant/entities/assistant-pending-action.entity';
import type { AssistantToolContext } from '../../../src/modules/assistant/opencode/assistant-host.adapter';
import {
  createAssistantWriteProposalToolDefinitions,
  createAssistantWriteProposalToolHandlers,
  createAssistantWriteProposalTools,
  type AssistantWriteProposalToolDefinition,
  type AssistantWriteProposalToolDependencies,
  type AssistantWriteProposalToolHandlers,
} from '../../../src/modules/assistant/tools/assistant-write-proposal.tools';

const CATEGORY_ID = '0192f0c4-0000-7000-8000-000000000301';
const OTHER_CATEGORY_ID = '0192f0c4-0000-7000-8000-000000000302';
const ASSET_ID = '0192f0c4-0000-7000-8000-000000000401';
const USER_ADMIN = '0192f0c4-0000-7000-8000-000000000501';
const USER_VIEWER = '0192f0c4-0000-7000-8000-000000000503';
const PENDING_ACTION_ID = '0192f0c4-0000-7000-8000-000000000601';
const SECOND_PENDING_ACTION_ID = '0192f0c4-0000-7000-8000-000000000602';
const CONVERSATION_ID = '0192f0c4-0000-7000-8000-000000001001';
const OTHER_CONVERSATION_ID = '0192f0c4-0000-7000-8000-000000001002';
const ASSET_NUMBER = 'AST-000123';
const CATEGORY_AR = 'أعمدة الإنارة';
const CATEGORY_EN = 'Light poles';
const TREES_AR = 'الأشجار';
const TREES_EN = 'Trees';
const PARKS_AR = 'حدائق';
const PARKS_EN = 'Parks';

const CONTEXT_ADMIN: AssistantToolContext = {
  userId: USER_ADMIN,
  role: 'system_admin',
  conversationId: CONVERSATION_ID,
};

const CONTEXT_VIEWER: AssistantToolContext = {
  userId: USER_VIEWER,
  role: 'viewer',
  conversationId: OTHER_CONVERSATION_ID,
};

const READY_MESSAGE =
  'Proposal prepared for confirmation. No data has been changed.';
const ROLE_REFUSAL_MESSAGE = 'This action is not allowed for your role.';

const AUTHORITY_OVERRIDE_KEYS = [
  'userId',
  'user_id',
  'role',
  'userRole',
  'actorId',
  'actorRole',
  'permissions',
  'isAdmin',
  'accountStatus',
  'conversationId',
  'conversation_id',
  'sessionId',
  'turnId',
  'pendingActionId',
  'pending_action_id',
  'actionId',
  'proposalId',
  'pendingStatus',
  'pending_status',
  'pendingActionStatus',
  'pending_action_status',
  'actionStatus',
  'action_status',
  'proposalStatus',
  'approvalStatus',
  'approval_status',
  'pendingState',
  'pending_state',
  'pendingActionState',
  'pending_action_state',
  'confirmed',
  'approved',
  'executed',
  'bypass',
  'bypassConfirmation',
];

const PENDING_ACTION_VIEW_FIELDS = [
  'id',
  'conversationId',
  'operation',
  'targetId',
  'payload',
  'summary',
  'status',
  'result',
  'failureReason',
  'expiresAt',
  'resolvedAt',
  'createdAt',
  'updatedAt',
] as const;

function makeAsset(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: ASSET_ID,
    assetNumber: ASSET_NUMBER,
    name: 'Light pole 14',
    category: {
      id: CATEGORY_ID,
      nameAr: CATEGORY_AR,
      nameEn: CATEGORY_EN,
    },
    status: 'good',
    location: { latitude: 24.7136, longitude: 46.6753 },
    photoUrl: '/api/v1/photos/asset-photo.jpg',
    notes: 'Near the north gate',
    createdByUserId: USER_ADMIN,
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
    nameAr: CATEGORY_AR,
    nameEn: CATEGORY_EN,
    description: null,
    assetCount: 4,
    createdAt: '2026-12-16T08:00:00.000Z',
    updatedAt: '2026-12-16T08:00:00.000Z',
    ...overrides,
  };
}

function makeCategories(): Record<string, unknown>[] {
  return [
    makeCategory(),
    makeCategory({
      id: OTHER_CATEGORY_ID,
      nameAr: TREES_AR,
      nameEn: TREES_EN,
      description: 'Tree assets',
      assetCount: 0,
    }),
  ];
}

function makePendingRecord(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: PENDING_ACTION_ID,
    conversationId: CONVERSATION_ID,
    userId: USER_ADMIN,
    operation: AssistantActionType.AssetCreate,
    targetId: null,
    payload: {},
    summary: 'Summary',
    status: AssistantPendingActionStatus.Pending,
    result: null,
    failureReason: null,
    expiresAt: '2026-12-24T11:00:00.000Z',
    resolvedAt: null,
    createdAt: '2026-12-24T10:00:00.000Z',
    updatedAt: '2026-12-24T10:00:00.000Z',
    ...overrides,
  };
}

function expectedPendingView(
  record: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    PENDING_ACTION_VIEW_FIELDS.map((field) => [field, record[field]]),
  );
}

function expectedSuccess(
  tool: string,
  record: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ok: true,
    tool,
    requiresConfirmation: true,
    pendingAction: expectedPendingView(record),
    message: READY_MESSAGE,
  };
}

function createHarness(): {
  assetsService: Record<string, jest.Mock>;
  categoriesService: Record<string, jest.Mock>;
  pendingActionsService: Record<string, jest.Mock>;
  dependencies: AssistantWriteProposalToolDependencies;
  handlers: AssistantWriteProposalToolHandlers;
  definitions: readonly AssistantWriteProposalToolDefinition[];
  records: Record<string, unknown>[];
} {
  const assetsService = {
    getAsset: jest.fn(),
    createAsset: jest.fn(),
    updateAsset: jest.fn(),
    deleteAsset: jest.fn(),
    updateAssetPhoto: jest.fn(),
    removeAssetPhoto: jest.fn(),
  };
  const categoriesService = {
    listAllCategories: jest.fn(),
    listOptions: jest.fn(),
    listCategories: jest.fn(),
    createCategory: jest.fn(),
    updateCategory: jest.fn(),
    deleteCategory: jest.fn(),
  };
  const pendingActionsService = {
    createProposal: jest.fn(),
    confirm: jest.fn(),
    cancel: jest.fn(),
    execute: jest.fn(),
  };
  const records: Record<string, unknown>[] = [];
  pendingActionsService.createProposal.mockImplementation(
    (input: Record<string, unknown>) => {
      const record = makePendingRecord({
        ...input,
        id: records.length === 0 ? PENDING_ACTION_ID : SECOND_PENDING_ACTION_ID,
        status: AssistantPendingActionStatus.Pending,
      });
      records.push(record);
      return record;
    },
  );

  const dependencies = {
    assetsService,
    categoriesService,
    pendingActionsService,
  } as unknown as AssistantWriteProposalToolDependencies;
  const handlers = createAssistantWriteProposalToolHandlers(dependencies);
  const definitions = createAssistantWriteProposalToolDefinitions(handlers);
  return {
    assetsService,
    categoriesService,
    pendingActionsService,
    dependencies,
    handlers,
    definitions,
    records,
  };
}

function expectNoBusinessWrites(
  harness: ReturnType<typeof createHarness>,
): void {
  for (const method of [
    'createAsset',
    'updateAsset',
    'deleteAsset',
    'updateAssetPhoto',
    'removeAssetPhoto',
  ]) {
    expect(harness.assetsService[method]).not.toHaveBeenCalled();
  }
  for (const method of [
    'createCategory',
    'updateCategory',
    'deleteCategory',
    'listOptions',
    'listCategories',
  ]) {
    expect(harness.categoriesService[method]).not.toHaveBeenCalled();
  }
  for (const method of ['confirm', 'cancel', 'execute']) {
    expect(harness.pendingActionsService[method]).not.toHaveBeenCalled();
  }
}

function expectNoProposal(harness: ReturnType<typeof createHarness>): void {
  expect(harness.pendingActionsService.createProposal).not.toHaveBeenCalled();
  expectNoBusinessWrites(harness);
}

function proposalInput(
  harness: ReturnType<typeof createHarness>,
  index = 0,
): Record<string, unknown> {
  const calls = harness.pendingActionsService.createProposal.mock
    .calls as unknown[][];
  return calls[index][0] as Record<string, unknown>;
}

function expectedFailure(
  tool: string,
  code: string,
  message: string,
  details?: Record<string, unknown>[],
): Record<string, unknown> {
  return {
    ok: false,
    tool,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };
}

describe('assistant write-proposal tools', () => {
  describe('definitions and schemas', () => {
    it('exposes exactly the seven allowlisted write-proposal tool names and no forbidden lifecycle tools', () => {
      const harness = createHarness();
      const { definitions, handlers, dependencies } = harness;

      expect(Array.isArray(definitions)).toBe(true);
      expect(Object.isFrozen(definitions)).toBe(true);
      expect(definitions.map((definition) => definition.name)).toEqual([
        ...ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES,
      ]);
      expect(Object.keys(handlers).sort()).toEqual(
        [...ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES].sort(),
      );
      expect(
        createAssistantWriteProposalTools(dependencies).map(
          (definition) => definition.name,
        ),
      ).toEqual([...ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES]);

      for (const definition of definitions) {
        expect(ASSISTANT_TOOL_ALLOWLIST).toContain(definition.name);
        expect(definition.name).not.toMatch(
          /confirm|cancel|execute|approve|bypass/i,
        );
        expect(typeof definition.handler).toBe('function');
        expect(definition.handler).toBe(handlers[definition.name]);
        expect(definition.description.length).toBeGreaterThan(0);
        expect(Object.isFrozen(definition)).toBe(true);
      }
    });

    it('declares compact input schemas with exact fields, required keys, and no authority fields', () => {
      const harness = createHarness();
      const expectedByTool: Record<
        string,
        { properties: string[]; required: string[] }
      > = {
        propose_asset_create: {
          properties: ['name', 'categoryId', 'status', 'location', 'notes'],
          required: ['name', 'categoryId', 'location'],
        },
        propose_asset_update: {
          properties: [
            'assetId',
            'name',
            'categoryId',
            'status',
            'location',
            'notes',
          ],
          required: ['assetId'],
        },
        propose_asset_status_change: {
          properties: ['assetId', 'status'],
          required: ['assetId', 'status'],
        },
        propose_asset_soft_delete: {
          properties: ['assetId'],
          required: ['assetId'],
        },
        propose_category_create: {
          properties: ['nameAr', 'nameEn', 'description'],
          required: ['nameAr', 'nameEn'],
        },
        propose_category_update: {
          properties: ['categoryId', 'nameAr', 'nameEn', 'description'],
          required: ['categoryId'],
        },
        propose_category_delete: {
          properties: ['categoryId'],
          required: ['categoryId'],
        },
      };

      for (const definition of harness.definitions) {
        const schema = definition.inputSchema as {
          type?: unknown;
          additionalProperties?: unknown;
          properties?: Record<string, unknown>;
          required?: string[];
        };
        const expected = expectedByTool[definition.name];
        expect(schema.type).toBe('object');
        expect(schema.additionalProperties).toBe(false);
        expect(Object.keys(schema.properties ?? {})).toEqual(
          expected.properties,
        );
        expect(schema.required).toEqual(expected.required);
        for (const key of AUTHORITY_OVERRIDE_KEYS) {
          expect(Object.keys(schema.properties ?? {})).not.toContain(key);
        }
      }
    });
  });

  describe('System Admin valid proposals', () => {
    it('creates exactly one pending proposal for propose_asset_create with normalized defaults and zero data writes', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const location = { latitude: 24.7136, longitude: 46.6753 };
      const result = await harness.handlers.propose_asset_create(
        {
          name: '  Light pole 14  ',
          categoryId: CATEGORY_ID,
          location,
          notes: 'Near the north gate',
        },
        CONTEXT_ADMIN,
      );

      const expectedPayload = {
        name: 'Light pole 14',
        categoryId: CATEGORY_ID,
        status: 'good',
        location,
        notes: 'Near the north gate',
      };
      const expectedSummary = `Create asset "Light pole 14" in category "${CATEGORY_EN}" (${CATEGORY_AR}) with status "good" at location (24.7136, 46.6753) and notes "Near the north gate".`;
      expect(
        harness.pendingActionsService.createProposal,
      ).toHaveBeenCalledTimes(1);
      expect(proposalInput(harness)).toEqual({
        userId: USER_ADMIN,
        conversationId: CONVERSATION_ID,
        operation: AssistantActionType.AssetCreate,
        targetId: null,
        payload: expectedPayload,
        summary: expectedSummary,
      });
      expect(result).toEqual(
        expectedSuccess('propose_asset_create', harness.records[0]),
      );
      expect(result).toMatchObject({
        ok: true,
        tool: 'propose_asset_create',
        requiresConfirmation: true,
        message: READY_MESSAGE,
      });
      expect(result).not.toHaveProperty('pendingAction.userId');
      expect(harness.categoriesService.listAllCategories).toHaveBeenCalledTimes(
        1,
      );
      expect(harness.assetsService.getAsset).not.toHaveBeenCalled();
      expectNoBusinessWrites(harness);
    });

    it('creates exactly one pending proposal for propose_asset_update with only the changed fields', async () => {
      const harness = createHarness();
      harness.assetsService.getAsset.mockResolvedValue(makeAsset());
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const result = await harness.handlers.propose_asset_update(
        {
          assetId: ASSET_ID,
          name: '  New name  ',
          categoryId: OTHER_CATEGORY_ID,
          status: 'out_of_service',
          location: { latitude: 21.5, longitude: 39.2 },
          notes: null,
        },
        CONTEXT_ADMIN,
      );

      const expectedPayload = {
        name: 'New name',
        categoryId: OTHER_CATEGORY_ID,
        status: 'out_of_service',
        location: { latitude: 21.5, longitude: 39.2 },
        notes: null,
      };
      const expectedSummary = `Update asset ${ASSET_NUMBER} ("Light pole 14"): name = "New name"; category = "${TREES_EN}" (${TREES_AR}); status = "out_of_service"; location = (21.5, 39.2); notes = none.`;
      expect(proposalInput(harness)).toEqual({
        userId: USER_ADMIN,
        conversationId: CONVERSATION_ID,
        operation: AssistantActionType.AssetUpdate,
        targetId: ASSET_ID,
        payload: expectedPayload,
        summary: expectedSummary,
      });
      expect(harness.assetsService.getAsset).toHaveBeenCalledWith(ASSET_ID);
      expect(result).toEqual(
        expectedSuccess('propose_asset_update', harness.records[0]),
      );
      expectNoBusinessWrites(harness);
    });

    it('creates exactly one pending proposal for propose_asset_status_change', async () => {
      const harness = createHarness();
      harness.assetsService.getAsset.mockResolvedValue(makeAsset());

      const result = await harness.handlers.propose_asset_status_change(
        { assetId: ASSET_ID, status: 'out_of_service' },
        CONTEXT_ADMIN,
      );

      const expectedSummary = `Change asset ${ASSET_NUMBER} ("Light pole 14") status from "good" to "out_of_service".`;
      expect(proposalInput(harness)).toEqual({
        userId: USER_ADMIN,
        conversationId: CONVERSATION_ID,
        operation: AssistantActionType.AssetStatusChange,
        targetId: ASSET_ID,
        payload: { status: 'out_of_service' },
        summary: expectedSummary,
      });
      expect(harness.assetsService.getAsset).toHaveBeenCalledWith(ASSET_ID);
      expect(result).toEqual(
        expectedSuccess('propose_asset_status_change', harness.records[0]),
      );
      expectNoBusinessWrites(harness);
    });

    it('creates exactly one pending proposal for propose_asset_soft_delete', async () => {
      const harness = createHarness();
      harness.assetsService.getAsset.mockResolvedValue(makeAsset());

      const result = await harness.handlers.propose_asset_soft_delete(
        { assetId: ASSET_ID },
        CONTEXT_ADMIN,
      );

      const expectedSummary = `Soft-delete asset ${ASSET_NUMBER} ("Light pole 14"); the record is retained but hidden from active views.`;
      expect(proposalInput(harness)).toEqual({
        userId: USER_ADMIN,
        conversationId: CONVERSATION_ID,
        operation: AssistantActionType.AssetSoftDelete,
        targetId: ASSET_ID,
        payload: {},
        summary: expectedSummary,
      });
      expect(harness.assetsService.getAsset).toHaveBeenCalledWith(ASSET_ID);
      expect(result).toEqual(
        expectedSuccess('propose_asset_soft_delete', harness.records[0]),
      );
      expectNoBusinessWrites(harness);
    });

    it('creates exactly one pending proposal for propose_category_create with trimmed names and normalized description', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const result = await harness.handlers.propose_category_create(
        {
          nameAr: `  ${PARKS_AR}  `,
          nameEn: `  ${PARKS_EN}  `,
          description: '  Green areas  ',
        },
        CONTEXT_ADMIN,
      );

      const expectedPayload = {
        nameAr: PARKS_AR,
        nameEn: PARKS_EN,
        description: 'Green areas',
      };
      const expectedSummary = `Create category "${PARKS_AR}" / "${PARKS_EN}" with description "Green areas".`;
      expect(proposalInput(harness)).toEqual({
        userId: USER_ADMIN,
        conversationId: CONVERSATION_ID,
        operation: AssistantActionType.CategoryCreate,
        targetId: null,
        payload: expectedPayload,
        summary: expectedSummary,
      });
      expect(result).toEqual(
        expectedSuccess('propose_category_create', harness.records[0]),
      );
      expectNoBusinessWrites(harness);
    });

    it('creates exactly one pending proposal for propose_category_update and normalizes blank description to null', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const result = await harness.handlers.propose_category_update(
        {
          categoryId: OTHER_CATEGORY_ID,
          nameAr: '  أشجار  ',
          nameEn: `  ${TREES_EN} updated  `,
          description: '   ',
        },
        CONTEXT_ADMIN,
      );

      const expectedPayload = {
        nameAr: 'أشجار',
        nameEn: `${TREES_EN} updated`,
        description: null,
      };
      const expectedSummary = `Update category "${TREES_AR}" / "${TREES_EN}": nameAr = "أشجار"; nameEn = "${TREES_EN} updated"; description = none.`;
      expect(proposalInput(harness)).toEqual({
        userId: USER_ADMIN,
        conversationId: CONVERSATION_ID,
        operation: AssistantActionType.CategoryUpdate,
        targetId: OTHER_CATEGORY_ID,
        payload: expectedPayload,
        summary: expectedSummary,
      });
      expect(result).toEqual(
        expectedSuccess('propose_category_update', harness.records[0]),
      );
      expectNoBusinessWrites(harness);
    });

    it('creates exactly one pending proposal for propose_category_delete when the category is unused', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const result = await harness.handlers.propose_category_delete(
        { categoryId: OTHER_CATEGORY_ID },
        CONTEXT_ADMIN,
      );

      const expectedSummary = `Delete category "${TREES_AR}" / "${TREES_EN}".`;
      expect(proposalInput(harness)).toEqual({
        userId: USER_ADMIN,
        conversationId: CONVERSATION_ID,
        operation: AssistantActionType.CategoryDelete,
        targetId: OTHER_CATEGORY_ID,
        payload: {},
        summary: expectedSummary,
      });
      expect(result).toEqual(
        expectedSuccess('propose_category_delete', harness.records[0]),
      );
      expectNoBusinessWrites(harness);
    });
  });

  describe('Viewer refusal', () => {
    const validCalls: Array<{
      tool: keyof AssistantWriteProposalToolHandlers;
      input: Record<string, unknown>;
    }> = [
      {
        tool: 'propose_asset_create',
        input: {
          name: 'Light pole 14',
          categoryId: CATEGORY_ID,
          location: { latitude: 24.7136, longitude: 46.6753 },
        },
      },
      {
        tool: 'propose_asset_update',
        input: { assetId: ASSET_ID, name: 'New name' },
      },
      {
        tool: 'propose_asset_status_change',
        input: { assetId: ASSET_ID, status: 'out_of_service' },
      },
      {
        tool: 'propose_asset_soft_delete',
        input: { assetId: ASSET_ID },
      },
      {
        tool: 'propose_category_create',
        input: { nameAr: TREES_AR, nameEn: TREES_EN },
      },
      {
        tool: 'propose_category_update',
        input: { categoryId: CATEGORY_ID, nameEn: 'Updated' },
      },
      {
        tool: 'propose_category_delete',
        input: { categoryId: OTHER_CATEGORY_ID },
      },
    ];

    it.each(validCalls)(
      'refuses $tool for a Viewer with a role-permission message and creates nothing',
      async ({ tool, input }) => {
        const harness = createHarness();

        const result = await harness.handlers[tool](input, CONTEXT_VIEWER);

        expect(result).toEqual(
          expectedFailure(
            tool,
            'ACTION_NOT_ALLOWED_FOR_ROLE',
            ROLE_REFUSAL_MESSAGE,
          ),
        );
        expect(result).toMatchObject({ ok: false });
        expectNoProposal(harness);
        expect(harness.assetsService.getAsset).not.toHaveBeenCalled();
        expect(
          harness.categoriesService.listAllCategories,
        ).not.toHaveBeenCalled();
      },
    );

    it('still refuses a Viewer when the model supplies admin role, user id, and approval overrides', async () => {
      const harness = createHarness();

      const result = await harness.handlers.propose_asset_create(
        {
          name: 'Light pole 14',
          categoryId: CATEGORY_ID,
          location: { latitude: 24.7136, longitude: 46.6753 },
          userId: USER_ADMIN,
          role: 'system_admin',
          isAdmin: true,
          permissions: ['write'],
          approved: true,
          pendingStatus: 'confirmed',
          bypassConfirmation: true,
        },
        CONTEXT_VIEWER,
      );

      expect(result).toEqual(
        expectedFailure(
          'propose_asset_create',
          'ACTION_NOT_ALLOWED_FOR_ROLE',
          ROLE_REFUSAL_MESSAGE,
        ),
      );
      expectNoProposal(harness);
    });

    it('rejects invalid server context before reading data or creating proposals', async () => {
      const harness = createHarness();

      const result = await harness.handlers.propose_category_delete(
        { categoryId: OTHER_CATEGORY_ID },
        {
          userId: USER_ADMIN,
          role: 'unknown_role',
          conversationId: CONVERSATION_ID,
        },
      );

      expect(result).toEqual(
        expectedFailure(
          'propose_category_delete',
          'ASSISTANT_CONTEXT_INVALID',
          'A valid signed-in user context is required.',
        ),
      );
      expectNoProposal(harness);
    });
  });

  describe('validation and business-rule failures', () => {
    it('rejects asset create with invalid name, invalid coordinates, or missing required fields without a proposal', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const noName = await harness.handlers.propose_asset_create(
        {
          name: '   ',
          categoryId: CATEGORY_ID,
          location: { latitude: 24.7136, longitude: 46.6753 },
        },
        CONTEXT_ADMIN,
      );
      expect(noName).toEqual(
        expectedFailure(
          'propose_asset_create',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'name',
              code: 'ASSET_NAME_REQUIRED',
              message: 'Asset name is required.',
            },
          ],
        ),
      );

      const outsideKsa = await harness.handlers.propose_asset_create(
        {
          name: 'Light pole 14',
          categoryId: CATEGORY_ID,
          location: { latitude: 0, longitude: 0 },
        },
        CONTEXT_ADMIN,
      );
      expect(outsideKsa).toEqual(
        expectedFailure(
          'propose_asset_create',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'location',
              code: 'LOCATION_OUTSIDE_KSA',
              message: 'Location must be inside the Saudi Arabia boundary.',
            },
          ],
        ),
      );

      const missingLocation = await harness.handlers.propose_asset_create(
        { name: 'Light pole 14', categoryId: CATEGORY_ID },
        CONTEXT_ADMIN,
      );
      expect(missingLocation).toEqual(
        expectedFailure(
          'propose_asset_create',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'location',
              code: 'LOCATION_REQUIRED',
              message:
                'Location is required and must include latitude and longitude.',
            },
          ],
        ),
      );

      const immutableField = await harness.handlers.propose_asset_create(
        {
          name: 'Light pole 14',
          categoryId: CATEGORY_ID,
          location: { latitude: 24.7136, longitude: 46.6753 },
          assetNumber: 'AST-999999',
          createdAt: '2020-01-01T00:00:00.000Z',
        },
        CONTEXT_ADMIN,
      );
      expect(immutableField).toEqual(
        expectedFailure(
          'propose_asset_create',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'assetNumber',
              code: 'UNKNOWN_FIELD',
              message: 'Unknown field.',
            },
            {
              field: 'createdAt',
              code: 'UNKNOWN_FIELD',
              message: 'Unknown field.',
            },
          ],
        ),
      );

      expectNoProposal(harness);
    });

    it('rejects asset create when the category does not exist or categories cannot be loaded', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue([]);

      const missingCategory = await harness.handlers.propose_asset_create(
        {
          name: 'Light pole 14',
          categoryId: CATEGORY_ID,
          location: { latitude: 24.7136, longitude: 46.6753 },
        },
        CONTEXT_ADMIN,
      );
      expect(missingCategory).toEqual(
        expectedFailure(
          'propose_asset_create',
          'CATEGORY_NOT_FOUND',
          'Category not found',
        ),
      );

      harness.categoriesService.listAllCategories.mockRejectedValue(
        new Error('SELECT * FROM asset_categories'),
      );
      const loadFailed = await harness.handlers.propose_asset_create(
        {
          name: 'Light pole 14',
          categoryId: CATEGORY_ID,
          location: { latitude: 24.7136, longitude: 46.6753 },
        },
        CONTEXT_ADMIN,
      );
      expect(loadFailed).toEqual(
        expectedFailure(
          'propose_asset_create',
          'TOOL_EXECUTION_FAILED',
          'Categories could not be loaded.',
        ),
      );
      expect(JSON.stringify(loadFailed)).not.toContain('SELECT');
      expectNoProposal(harness);
    });

    it('rejects asset update and status change when validation fails or the asset is missing/deleted', async () => {
      const harness = createHarness();
      harness.assetsService.getAsset.mockRejectedValue(
        new NotFoundException({
          code: 'ASSET_NOT_FOUND',
          message: 'Asset not found',
        }),
      );

      const emptyUpdate = await harness.handlers.propose_asset_update(
        { assetId: ASSET_ID },
        CONTEXT_ADMIN,
      );
      expect(emptyUpdate).toEqual(
        expectedFailure(
          'propose_asset_update',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'body',
              code: 'AT_LEAST_ONE_FIELD_REQUIRED',
              message:
                'At least one of name, categoryId, status, location, or notes is required.',
            },
          ],
        ),
      );

      const invalidId = await harness.handlers.propose_asset_update(
        { assetId: 'not-a-uuid', name: 'New name' },
        CONTEXT_ADMIN,
      );
      expect(invalidId).toEqual(
        expectedFailure(
          'propose_asset_update',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'assetId',
              code: 'ID_INVALID',
              message: 'assetId must be a valid UUID.',
            },
          ],
        ),
      );

      const immutableNumber = await harness.handlers.propose_asset_update(
        { assetId: ASSET_ID, assetNumber: 'AST-000999' },
        CONTEXT_ADMIN,
      );
      expect(immutableNumber).toEqual(
        expectedFailure(
          'propose_asset_update',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'assetNumber',
              code: 'UNKNOWN_FIELD',
              message: 'Unknown field.',
            },
          ],
        ),
      );

      const missingAsset = await harness.handlers.propose_asset_update(
        { assetId: ASSET_ID, name: 'New name' },
        CONTEXT_ADMIN,
      );
      expect(missingAsset).toEqual(
        expectedFailure(
          'propose_asset_update',
          'ASSET_NOT_FOUND',
          'Asset not found',
        ),
      );

      harness.assetsService.getAsset.mockResolvedValueOnce(makeAsset());
      harness.categoriesService.listAllCategories.mockResolvedValueOnce(
        makeCategories(),
      );
      const missingTargetCategory = await harness.handlers.propose_asset_update(
        {
          assetId: ASSET_ID,
          categoryId: '0192f0c4-0000-7000-8000-000000000399',
        },
        CONTEXT_ADMIN,
      );
      expect(missingTargetCategory).toEqual(
        expectedFailure(
          'propose_asset_update',
          'CATEGORY_NOT_FOUND',
          'Category not found',
        ),
      );

      const invalidStatus = await harness.handlers.propose_asset_status_change(
        { assetId: ASSET_ID, status: 'broken' },
        CONTEXT_ADMIN,
      );
      expect(invalidStatus).toEqual(
        expectedFailure(
          'propose_asset_status_change',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'status',
              code: 'ASSET_STATUS_INVALID',
              message: 'Invalid asset status.',
            },
          ],
        ),
      );

      const missingStatus = await harness.handlers.propose_asset_status_change(
        { assetId: ASSET_ID },
        CONTEXT_ADMIN,
      );
      expect(missingStatus).toEqual(
        expectedFailure(
          'propose_asset_status_change',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'status',
              code: 'ASSET_STATUS_INVALID',
              message: 'Invalid asset status.',
            },
          ],
        ),
      );

      const missingStatusAsset =
        await harness.handlers.propose_asset_status_change(
          { assetId: ASSET_ID, status: 'good' },
          CONTEXT_ADMIN,
        );
      expect(missingStatusAsset).toEqual(
        expectedFailure(
          'propose_asset_status_change',
          'ASSET_NOT_FOUND',
          'Asset not found',
        ),
      );
      expectNoProposal(harness);
    });

    it('rejects asset soft delete when the target is invalid or not found without a proposal', async () => {
      const harness = createHarness();
      harness.assetsService.getAsset.mockRejectedValue(
        new NotFoundException({
          code: 'ASSET_NOT_FOUND',
          message: 'Asset not found',
        }),
      );

      const invalidId = await harness.handlers.propose_asset_soft_delete(
        { assetId: 'bad' },
        CONTEXT_ADMIN,
      );
      expect(invalidId).toEqual(
        expectedFailure(
          'propose_asset_soft_delete',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'assetId',
              code: 'ID_INVALID',
              message: 'assetId must be a valid UUID.',
            },
          ],
        ),
      );

      const notFound = await harness.handlers.propose_asset_soft_delete(
        { assetId: ASSET_ID },
        CONTEXT_ADMIN,
      );
      expect(notFound).toEqual(
        expectedFailure(
          'propose_asset_soft_delete',
          'ASSET_NOT_FOUND',
          'Asset not found',
        ),
      );
      expectNoProposal(harness);
    });

    it('rejects duplicate category names in each language and validates category fields', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const duplicateArabic = await harness.handlers.propose_category_create(
        { nameAr: `  ${CATEGORY_AR}  `, nameEn: 'Another name' },
        CONTEXT_ADMIN,
      );
      expect(duplicateArabic).toEqual(
        expectedFailure(
          'propose_category_create',
          'CATEGORY_NAME_AR_TAKEN',
          'Arabic category name is already in use',
        ),
      );

      const duplicateEnglish = await harness.handlers.propose_category_create(
        { nameAr: 'اسم جديد', nameEn: '  LIGHT POLES  ' },
        CONTEXT_ADMIN,
      );
      expect(duplicateEnglish).toEqual(
        expectedFailure(
          'propose_category_create',
          'CATEGORY_NAME_EN_TAKEN',
          'English category name is already in use',
        ),
      );

      const invalidFields = await harness.handlers.propose_category_create(
        { nameAr: '   ', nameEn: '', description: 'x'.repeat(501) },
        CONTEXT_ADMIN,
      );
      expect(invalidFields).toEqual(
        expectedFailure(
          'propose_category_create',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'nameAr',
              code: 'CATEGORY_NAME_AR_REQUIRED',
              message: 'Arabic category name is required.',
            },
            {
              field: 'nameEn',
              code: 'CATEGORY_NAME_EN_REQUIRED',
              message: 'English category name is required.',
            },
            {
              field: 'description',
              code: 'CATEGORY_DESCRIPTION_LENGTH',
              message: 'Category description must be at most 500 characters.',
            },
          ],
        ),
      );
      expectNoProposal(harness);
    });

    it('rejects category update with no fields, missing target, or names held by another category', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const emptyUpdate = await harness.handlers.propose_category_update(
        { categoryId: CATEGORY_ID },
        CONTEXT_ADMIN,
      );
      expect(emptyUpdate).toEqual(
        expectedFailure(
          'propose_category_update',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'body',
              code: 'AT_LEAST_ONE_FIELD_REQUIRED',
              message:
                'At least one of nameAr, nameEn, or description is required.',
            },
          ],
        ),
      );

      const missingCategory = await harness.handlers.propose_category_update(
        { categoryId: '0192f0c4-0000-7000-8000-000000000399', nameEn: 'New' },
        CONTEXT_ADMIN,
      );
      expect(missingCategory).toEqual(
        expectedFailure(
          'propose_category_update',
          'CATEGORY_NOT_FOUND',
          'Category not found',
        ),
      );

      const conflictingArabic = await harness.handlers.propose_category_update(
        { categoryId: CATEGORY_ID, nameAr: TREES_AR },
        CONTEXT_ADMIN,
      );
      expect(conflictingArabic).toEqual(
        expectedFailure(
          'propose_category_update',
          'CATEGORY_NAME_AR_TAKEN',
          'Arabic category name is already in use',
        ),
      );

      const conflictingEnglish = await harness.handlers.propose_category_update(
        { categoryId: CATEGORY_ID, nameEn: `  ${TREES_EN}  ` },
        CONTEXT_ADMIN,
      );
      expect(conflictingEnglish).toEqual(
        expectedFailure(
          'propose_category_update',
          'CATEGORY_NAME_EN_TAKEN',
          'English category name is already in use',
        ),
      );
      expectNoProposal(harness);
    });

    it('rejects deleting a category that is in use by assets, including deleted assets, and rejects missing targets', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const inUse = await harness.handlers.propose_category_delete(
        { categoryId: CATEGORY_ID },
        CONTEXT_ADMIN,
      );
      expect(inUse).toEqual(
        expectedFailure(
          'propose_category_delete',
          'CATEGORY_IN_USE',
          'Category is in use by assets, including deleted assets, and cannot be deleted',
        ),
      );

      const missing = await harness.handlers.propose_category_delete(
        { categoryId: '0192f0c4-0000-7000-8000-000000000399' },
        CONTEXT_ADMIN,
      );
      expect(missing).toEqual(
        expectedFailure(
          'propose_category_delete',
          'CATEGORY_NOT_FOUND',
          'Category not found',
        ),
      );

      const invalidId = await harness.handlers.propose_category_delete(
        { categoryId: 'bad' },
        CONTEXT_ADMIN,
      );
      expect(invalidId).toEqual(
        expectedFailure(
          'propose_category_delete',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'categoryId',
              code: 'CATEGORY_ID_INVALID',
              message: 'categoryId must be a valid UUID.',
            },
          ],
        ),
      );
      expectNoProposal(harness);
    });

    it('maps pending-actions service errors safely without leaking internal details', async () => {
      const harness = createHarness();
      harness.assetsService.getAsset.mockResolvedValue(makeAsset());

      harness.pendingActionsService.createProposal.mockRejectedValueOnce(
        new ConflictException({
          code: 'PENDING_ACTION_CONFLICT',
          message: 'A pending action conflict occurred',
        }),
      );
      const conflict = await harness.handlers.propose_asset_soft_delete(
        { assetId: ASSET_ID },
        CONTEXT_ADMIN,
      );
      expect(conflict).toEqual(
        expectedFailure(
          'propose_asset_soft_delete',
          'PENDING_ACTION_CONFLICT',
          'A pending action conflict occurred',
        ),
      );

      harness.pendingActionsService.createProposal.mockRejectedValueOnce(
        new BadRequestException({
          code: 'VALIDATION_FAILED',
          message: 'Validation failed',
          details: [
            {
              field: 'payload',
              code: 'PAYLOAD_INVALID',
              message: 'Payload must be a JSON object',
            },
          ],
        }),
      );
      const validation = await harness.handlers.propose_asset_soft_delete(
        { assetId: ASSET_ID },
        CONTEXT_ADMIN,
      );
      expect(validation).toEqual(
        expectedFailure(
          'propose_asset_soft_delete',
          'VALIDATION_FAILED',
          'Validation failed',
          [
            {
              field: 'payload',
              code: 'PAYLOAD_INVALID',
              message: 'Payload must be a JSON object',
            },
          ],
        ),
      );

      harness.pendingActionsService.createProposal.mockRejectedValueOnce(
        new Error('INSERT INTO assistant_pending_actions failed: secret'),
      );
      const unexpected = await harness.handlers.propose_asset_soft_delete(
        { assetId: ASSET_ID },
        CONTEXT_ADMIN,
      );
      expect(unexpected).toEqual(
        expectedFailure(
          'propose_asset_soft_delete',
          'TOOL_EXECUTION_FAILED',
          'The proposal could not be prepared; no data was changed.',
        ),
      );
      expect(JSON.stringify(unexpected)).not.toContain('INSERT INTO');
      expectNoBusinessWrites(harness);
    });
  });

  describe('model-supplied identity, status, and state overrides', () => {
    it('ignores model-supplied actor, conversation, approval, status, and pending-state keys and uses server context only', async () => {
      const harness = createHarness();
      harness.assetsService.getAsset.mockResolvedValue(makeAsset());

      const overrides: Record<string, unknown> = {
        userId: USER_VIEWER,
        user_id: USER_VIEWER,
        role: 'viewer',
        userRole: 'viewer',
        actorId: USER_VIEWER,
        actorRole: 'viewer',
        permissions: ['write', 'approve'],
        isAdmin: true,
        accountStatus: 'active',
        conversationId: OTHER_CONVERSATION_ID,
        conversation_id: OTHER_CONVERSATION_ID,
        sessionId: 'session-override',
        turnId: 'turn-override',
        pendingActionId: PENDING_ACTION_ID,
        actionId: PENDING_ACTION_ID,
        proposalId: PENDING_ACTION_ID,
        pendingStatus: 'confirmed',
        pendingActionStatus: 'executed',
        actionStatus: 'executed',
        proposalStatus: 'approved',
        approvalStatus: 'approved',
        pendingState: 'confirmed',
        pendingActionState: 'executed',
        confirmed: true,
        approved: true,
        executed: true,
        bypass: true,
        bypassConfirmation: true,
      };

      const result = await harness.handlers.propose_asset_update(
        { assetId: ASSET_ID, name: 'Updated name', ...overrides },
        CONTEXT_ADMIN,
      );

      expect(
        harness.pendingActionsService.createProposal,
      ).toHaveBeenCalledTimes(1);
      expect(proposalInput(harness)).toEqual({
        userId: USER_ADMIN,
        conversationId: CONVERSATION_ID,
        operation: AssistantActionType.AssetUpdate,
        targetId: ASSET_ID,
        payload: { name: 'Updated name' },
        summary: `Update asset ${ASSET_NUMBER} ("Light pole 14"): name = "Updated name".`,
      });
      expect(result).toEqual(
        expectedSuccess('propose_asset_update', harness.records[0]),
      );
      expect(result).toMatchObject({
        ok: true,
        pendingAction: {
          status: AssistantPendingActionStatus.Pending,
        },
      });
      expect(result).not.toHaveProperty('pendingAction.userId');
      const resultJson = JSON.stringify(result);
      for (const forbiddenValue of [
        USER_VIEWER,
        OTHER_CONVERSATION_ID,
        'session-override',
        'approved',
        'executed',
        'confirmed',
      ]) {
        expect(resultJson).not.toContain(forbiddenValue);
      }
      expectNoBusinessWrites(harness);
    });

    it('ignores a model-supplied status on tools that do not accept asset status', async () => {
      const harness = createHarness();
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const result = await harness.handlers.propose_category_create(
        {
          nameAr: PARKS_AR,
          nameEn: PARKS_EN,
          status: 'confirmed',
          pendingStatus: 'executed',
          userId: USER_VIEWER,
          role: 'viewer',
        },
        CONTEXT_ADMIN,
      );

      expect(proposalInput(harness)).toEqual({
        userId: USER_ADMIN,
        conversationId: CONVERSATION_ID,
        operation: AssistantActionType.CategoryCreate,
        targetId: null,
        payload: {
          nameAr: PARKS_AR,
          nameEn: PARKS_EN,
          description: null,
        },
        summary: `Create category "${PARKS_AR}" / "${PARKS_EN}" with description none.`,
      });
      expect(result).toEqual(
        expectedSuccess('propose_category_create', harness.records[0]),
      );
      expectNoBusinessWrites(harness);
    });
  });

  describe('superseding through the pending-actions service', () => {
    it('sends each new proposal in the same conversation through createProposal so the earlier pending one becomes superseded', async () => {
      const harness = createHarness();
      const stored: Record<string, unknown>[] = [];
      harness.pendingActionsService.createProposal.mockImplementation(
        (input: Record<string, unknown>) => {
          for (const previous of stored) {
            if (
              previous.conversationId === input.conversationId &&
              previous.userId === input.userId &&
              previous.status === AssistantPendingActionStatus.Pending
            ) {
              previous.status = AssistantPendingActionStatus.Superseded;
              previous.resolvedAt = '2026-12-24T10:05:00.000Z';
              previous.updatedAt = '2026-12-24T10:05:00.000Z';
            }
          }
          const record = makePendingRecord({
            ...input,
            id:
              stored.length === 0
                ? PENDING_ACTION_ID
                : SECOND_PENDING_ACTION_ID,
            status: AssistantPendingActionStatus.Pending,
          });
          stored.push(record);
          return record;
        },
      );
      harness.categoriesService.listAllCategories.mockResolvedValue(
        makeCategories(),
      );

      const first = await harness.handlers.propose_category_create(
        { nameAr: 'حدائق', nameEn: 'Parks' },
        CONTEXT_ADMIN,
      );
      expect(first).toMatchObject({
        ok: true,
        pendingAction: { status: AssistantPendingActionStatus.Pending },
      });

      const second = await harness.handlers.propose_category_update(
        { categoryId: CATEGORY_ID, description: 'Updated description' },
        CONTEXT_ADMIN,
      );
      expect(second).toMatchObject({
        ok: true,
        pendingAction: { status: AssistantPendingActionStatus.Pending },
      });

      expect(
        harness.pendingActionsService.createProposal,
      ).toHaveBeenCalledTimes(2);
      const calls = harness.pendingActionsService.createProposal.mock
        .calls as unknown[][];
      expect(
        calls.map((call) => {
          const input = call[0] as Record<string, unknown>;
          return {
            userId: input.userId,
            conversationId: input.conversationId,
            operation: input.operation,
          };
        }),
      ).toEqual([
        {
          userId: USER_ADMIN,
          conversationId: CONVERSATION_ID,
          operation: AssistantActionType.CategoryCreate,
        },
        {
          userId: USER_ADMIN,
          conversationId: CONVERSATION_ID,
          operation: AssistantActionType.CategoryUpdate,
        },
      ]);
      expect(stored).toHaveLength(2);
      expect(stored[0]).toMatchObject({
        id: PENDING_ACTION_ID,
        operation: AssistantActionType.CategoryCreate,
        status: AssistantPendingActionStatus.Superseded,
        resolvedAt: '2026-12-24T10:05:00.000Z',
      });
      expect(stored[1]).toMatchObject({
        id: SECOND_PENDING_ACTION_ID,
        operation: AssistantActionType.CategoryUpdate,
        status: AssistantPendingActionStatus.Pending,
      });
      expect(
        stored.filter(
          (record) => record.status === AssistantPendingActionStatus.Pending,
        ),
      ).toHaveLength(1);
      expectNoBusinessWrites(harness);
    });
  });
});
