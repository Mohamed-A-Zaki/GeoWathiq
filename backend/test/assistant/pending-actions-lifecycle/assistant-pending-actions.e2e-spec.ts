import 'reflect-metadata';

import {
  BadRequestException,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { parseEnv } from '../../../src/config/env.validation';
import { AssistantModule } from '../../../src/modules/assistant/assistant.module';
import { AssistantConversation } from '../../../src/modules/assistant/entities/assistant-conversation.entity';
import {
  AssistantActionType,
  AssistantPendingAction,
  AssistantPendingActionStatus,
} from '../../../src/modules/assistant/entities/assistant-pending-action.entity';
import { AssistantConversationsService } from '../../../src/modules/assistant/services/assistant-conversations.service';
import {
  AssistantPendingActionsService,
  type AssistantPendingActionRecord,
} from '../../../src/modules/assistant/services/assistant-pending-actions.service';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from './helpers/pending-actions-test-database';

const USER_A_ID = '0192f0c4-0000-7000-8000-000000000701';
const USER_B_ID = '0192f0c4-0000-7000-8000-000000000702';
const CATEGORY_ID = '0192f0c4-0000-7000-8000-000000000801';
const ASSET_ID = '0192f0c4-0000-7000-8000-000000000901';
const CONV_A_ID = '0192f0c4-0000-7000-8000-000000000a01';
const CONV_A_SECOND_ID = '0192f0c4-0000-7000-8000-000000000a02';
const CONV_B_ID = '0192f0c4-0000-7000-8000-000000000a03';
const MISSING_ID = '0192f0c4-0000-7000-8000-000000000aff';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

interface PendingRow {
  id: string;
  conversation_id: string;
  user_id: string;
  operation: string;
  target_id: string | null;
  payload: Record<string, unknown>;
  summary: string;
  status: string;
  result: Record<string, unknown> | null;
  failure_reason: string | null;
  expires_at: Date;
  resolved_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

function createDataSource(databaseUrl: string): DataSource {
  return new DataSource({
    type: 'postgres',
    url: databaseUrl,
    entities: [AssistantConversation, AssistantPendingAction],
    migrations: [],
  });
}

describe('Assistant pending-action lifecycle (service over real PostgreSQL)', () => {
  let dataSource: DataSource;
  let service: AssistantPendingActionsService;
  let originalTtlEnv: string | undefined;

  async function createServiceForTtl(
    ttlMinutes?: number,
  ): Promise<AssistantPendingActionsService> {
    if (ttlMinutes === undefined) {
      delete process.env.ASSISTANT_PENDING_ACTION_TTL_MINUTES;
    } else {
      process.env.ASSISTANT_PENDING_ACTION_TTL_MINUTES = String(ttlMinutes);
    }
    try {
      const config = parseEnv(process.env);
      const configService = {
        get: (key: string) => (key === 'app' ? config : undefined),
        getOrThrow: (key: string) => {
          if (key !== 'app') {
            throw new Error(`Unexpected config key ${key}`);
          }
          return config;
        },
      } as unknown as ConfigService;

      const moduleRef = await Test.createTestingModule({
        providers: [
          { provide: DataSource, useValue: dataSource },
          AssistantConversationsService,
          AssistantPendingActionsService,
          { provide: ConfigService, useValue: configService },
        ],
      }).compile();
      return moduleRef.get(AssistantPendingActionsService);
    } finally {
      if (originalTtlEnv === undefined) {
        delete process.env.ASSISTANT_PENDING_ACTION_TTL_MINUTES;
      } else {
        process.env.ASSISTANT_PENDING_ACTION_TTL_MINUTES = originalTtlEnv;
      }
    }
  }

  async function countRows(
    sql: string,
    params: unknown[] = [],
  ): Promise<number> {
    const rows = await dataSource.query<Array<{ count: number }>>(sql, params);
    return rows[0]?.count ?? 0;
  }

  async function seedUsers(): Promise<void> {
    await dataSource.query(
      `INSERT INTO users (id, name, username, password_hash, role, status, created_at, updated_at)
       VALUES ($1, 'User A', 'user.a', 'hash-a', 'system_admin'::user_role, 'active'::account_status, now(), now()),
              ($2, 'User B', 'user.b', 'hash-b', 'viewer'::user_role, 'active'::account_status, now(), now())`,
      [USER_A_ID, USER_B_ID],
    );
  }

  async function seedBusinessData(): Promise<void> {
    await dataSource.query(
      `INSERT INTO asset_categories (id, name_ar, name_en, description, created_at, updated_at)
       VALUES ($1, 'إنارة', 'Lighting', 'Street lighting assets', now(), now())`,
      [CATEGORY_ID],
    );
    await dataSource.query(
      `INSERT INTO assets
         (id, "asset_number", name, name_search, category_id, status, location,
          photo_path, notes, created_by_user_id, created_at, updated_at, deleted_at)
       VALUES ($1, 'AST-000001', 'Street light 1', 'street light 1', $2,
               'good'::asset_status,
               ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography,
               NULL, 'Original notes', $3, now(), now(), NULL)`,
      [ASSET_ID, CATEGORY_ID, USER_A_ID],
    );
  }

  async function seedConversation(
    id: string,
    userId: string,
    title: string,
  ): Promise<void> {
    await dataSource.query(
      `INSERT INTO assistant_conversations
         (id, user_id, title, opencode_session_id, created_at, updated_at)
       VALUES ($1, $2, $3, NULL, now(), now())`,
      [id, userId, title],
    );
  }

  async function seedBaseConversations(): Promise<void> {
    await seedUsers();
    await seedBusinessData();
    await seedConversation(CONV_A_ID, USER_A_ID, 'User A first chat');
    await seedConversation(CONV_A_SECOND_ID, USER_A_ID, 'User A second chat');
    await seedConversation(CONV_B_ID, USER_B_ID, 'User B private chat');
  }

  async function findPendingRow(id: string): Promise<PendingRow | undefined> {
    const rows = await dataSource.query<PendingRow[]>(
      `SELECT id, conversation_id, user_id, operation, target_id, payload, summary,
              status, result, failure_reason, expires_at, resolved_at, created_at, updated_at
       FROM assistant_pending_actions
       WHERE id = $1`,
      [id],
    );
    return rows[0];
  }

  async function businessSnapshot(): Promise<unknown> {
    const categories = await dataSource.query<Array<Record<string, unknown>>>(
      `SELECT id, name_ar, name_en, description, created_at, updated_at
       FROM asset_categories ORDER BY id`,
    );
    const assets = await dataSource.query<Array<Record<string, unknown>>>(
      `SELECT id, asset_number, name, name_search, category_id, status,
              ST_AsText(location::geometry) AS location, photo_path, notes,
              created_by_user_id, created_at, updated_at, deleted_at
       FROM assets ORDER BY id`,
    );
    return { categories, assets };
  }

  function expectValidationResponse(
    error: HttpException,
    field: string,
    code: string,
  ): void {
    const response = error.getResponse() as {
      code?: unknown;
      message?: unknown;
      details?: Array<{
        field?: unknown;
        code?: unknown;
        message?: unknown;
      }>;
    };
    expect(response.code).toBe('VALIDATION_FAILED');
    expect(response.message).toBe('Validation failed');
    expect(response.details).toHaveLength(1);
    const detail = response.details?.[0];
    expect(detail?.field).toBe(field);
    expect(detail?.code).toBe(code);
    expect(typeof detail?.message).toBe('string');
    expect((detail?.message as string).length).toBeGreaterThan(0);
  }

  async function expectRejection(
    action: () => Promise<unknown>,
  ): Promise<HttpException> {
    let caught: unknown;
    try {
      await action();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(HttpException);
    return caught as HttpException;
  }

  function proposalInput(conversationId: string = CONV_A_ID) {
    return {
      userId: USER_A_ID,
      conversationId,
      operation: AssistantActionType.AssetUpdate,
      targetId: ASSET_ID,
      payload: { name: 'Street light 1 - updated' },
      summary: 'Update asset AST-000001 name',
    };
  }

  beforeAll(async () => {
    originalTtlEnv = process.env.ASSISTANT_PENDING_ACTION_TTL_MINUTES;
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);

    dataSource = createDataSource(testDatabaseUrl);
    await dataSource.initialize();
    service = await createServiceForTtl();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  beforeEach(async () => {
    await dataSource.query('DELETE FROM assistant_messages');
    await dataSource.query('DELETE FROM assistant_pending_actions');
    await dataSource.query('DELETE FROM assistant_conversations');
    await dataSource.query('DELETE FROM assistant_memories');
    await dataSource.query('DELETE FROM assets');
    await dataSource.query('DELETE FROM asset_categories');
    await dataSource.query('DELETE FROM users');
  });

  it('registers and exports the service in AssistantModule', () => {
    const providers = Reflect.getMetadata('providers', AssistantModule) as
      unknown[] | undefined;
    const exportsList = Reflect.getMetadata('exports', AssistantModule) as
      unknown[] | undefined;
    expect(providers).toContain(AssistantPendingActionsService);
    expect(exportsList).toContain(AssistantPendingActionsService);
  });

  it('creates one pending proposal with the 30-minute default expiry and changes no business data', async () => {
    await seedBaseConversations();
    const beforeBusiness = await businessSnapshot();

    const created = await service.createProposal({
      ...proposalInput(),
      summary: '  Update asset AST-000001 name  ',
    });

    expect(created.id).toMatch(UUID_PATTERN);
    expect(Object.keys(created).sort()).toEqual([
      'conversationId',
      'createdAt',
      'expiresAt',
      'failureReason',
      'id',
      'operation',
      'payload',
      'resolvedAt',
      'result',
      'status',
      'summary',
      'targetId',
      'updatedAt',
      'userId',
    ]);
    expect(created.conversationId).toBe(CONV_A_ID);
    expect(created.userId).toBe(USER_A_ID);
    expect(created.operation).toBe(AssistantActionType.AssetUpdate);
    expect(created.targetId).toBe(ASSET_ID);
    expect(created.payload).toEqual({ name: 'Street light 1 - updated' });
    expect(created.summary).toBe('Update asset AST-000001 name');
    expect(created.status).toBe(AssistantPendingActionStatus.Pending);
    expect(created.result).toBeNull();
    expect(created.failureReason).toBeNull();
    expect(created.resolvedAt).toBeNull();
    expect(created.createdAt).toMatch(ISO_PATTERN);
    expect(created.expiresAt).toMatch(ISO_PATTERN);
    expect(
      new Date(created.expiresAt).getTime() -
        new Date(created.createdAt).getTime(),
    ).toBe(30 * 60 * 1000);

    const row = await findPendingRow(created.id);
    expect(row).toBeDefined();
    expect(row?.status).toBe(AssistantPendingActionStatus.Pending);
    expect(row?.conversation_id).toBe(CONV_A_ID);
    expect(row?.user_id).toBe(USER_A_ID);
    expect(row?.summary).toBe('Update asset AST-000001 name');
    expect(
      new Date(row?.expires_at ?? 0).getTime() -
        new Date(row?.created_at ?? 0).getTime(),
    ).toBe(30 * 60 * 1000);
    expect(
      await countRows(
        `SELECT count(*)::int AS count FROM assistant_pending_actions WHERE status = 'pending'`,
      ),
    ).toBe(1);

    expect(await businessSnapshot()).toEqual(beforeBusiness);
  });

  it('supersedes an older pending proposal in the same conversation and leaves one pending row', async () => {
    await seedBaseConversations();
    const beforeBusiness = await businessSnapshot();
    const first = await service.createProposal(proposalInput());

    const second = await service.createProposal({
      userId: USER_A_ID,
      conversationId: CONV_A_ID,
      operation: AssistantActionType.CategoryUpdate,
      targetId: CATEGORY_ID,
      payload: { nameEn: 'Lighting & roads' },
      summary: 'Rename lighting category',
    });

    expect(second.id).not.toBe(first.id);
    expect(second.status).toBe(AssistantPendingActionStatus.Pending);
    expect(second.targetId).toBe(CATEGORY_ID);

    const oldRow = await findPendingRow(first.id);
    expect(oldRow?.status).toBe(AssistantPendingActionStatus.Superseded);
    expect(oldRow?.resolved_at).not.toBeNull();
    expect(oldRow?.result).toBeNull();
    expect(new Date(oldRow?.resolved_at ?? 0).getTime()).toBeGreaterThanOrEqual(
      new Date(oldRow?.updated_at ?? 0).getTime(),
    );

    const newRow = await findPendingRow(second.id);
    expect(newRow?.status).toBe(AssistantPendingActionStatus.Pending);
    expect(newRow?.resolved_at).toBeNull();

    expect(
      await countRows(
        `SELECT count(*)::int AS count FROM assistant_pending_actions
         WHERE conversation_id = $1 AND status = 'pending'`,
        [CONV_A_ID],
      ),
    ).toBe(1);
    expect(
      await countRows(
        `SELECT count(*)::int AS count FROM assistant_pending_actions
         WHERE conversation_id = $1 AND status = 'superseded'`,
        [CONV_A_ID],
      ),
    ).toBe(1);

    const oldCancelled = await expectRejection(() =>
      service.cancel({
        userId: USER_A_ID,
        conversationId: CONV_A_ID,
        pendingActionId: first.id,
      }),
    );
    expect(oldCancelled).toBeInstanceOf(ConflictException);
    expect(oldCancelled.getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_PENDING',
      message: 'Pending action is no longer pending',
    });
    expect((await findPendingRow(first.id))?.status).toBe(
      AssistantPendingActionStatus.Superseded,
    );
    expect(await businessSnapshot()).toEqual(beforeBusiness);
  });

  it('cancels an owned pending proposal once and rejects a second cancel without changing the row', async () => {
    await seedBaseConversations();
    const beforeBusiness = await businessSnapshot();
    const created = await service.createProposal(proposalInput());

    const cancelled = await service.cancel({
      userId: USER_A_ID,
      conversationId: CONV_A_ID,
      pendingActionId: created.id,
    });

    expect(cancelled.id).toBe(created.id);
    expect(cancelled.status).toBe(AssistantPendingActionStatus.Cancelled);
    expect(cancelled.resolvedAt).not.toBeNull();
    expect(cancelled.resolvedAt).toMatch(ISO_PATTERN);
    expect(cancelled.result).toBeNull();
    expect(cancelled.failureReason).toBeNull();

    const rowAfterCancel = await findPendingRow(created.id);
    expect(rowAfterCancel?.status).toBe(AssistantPendingActionStatus.Cancelled);
    expect(rowAfterCancel?.resolved_at).not.toBeNull();
    expect(await businessSnapshot()).toEqual(beforeBusiness);

    const secondCancel = await expectRejection(() =>
      service.cancel({
        userId: USER_A_ID,
        conversationId: CONV_A_ID,
        pendingActionId: created.id,
      }),
    );
    expect(secondCancel).toBeInstanceOf(ConflictException);
    expect(secondCancel.getStatus()).toBe(409);
    expect(secondCancel.getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_PENDING',
      message: 'Pending action is no longer pending',
    });
    expect(await findPendingRow(created.id)).toEqual(rowAfterCancel);
    expect(await businessSnapshot()).toEqual(beforeBusiness);
  });

  it('rejects cancel from every terminal state and leaves each row unchanged', async () => {
    await seedBaseConversations();
    const terminalStatuses = [
      AssistantPendingActionStatus.Executed,
      AssistantPendingActionStatus.Failed,
      AssistantPendingActionStatus.Cancelled,
      AssistantPendingActionStatus.Superseded,
      AssistantPendingActionStatus.Expired,
    ];

    for (const [index, status] of terminalStatuses.entries()) {
      const conversationId = index === 0 ? CONV_A_ID : CONV_A_SECOND_ID;
      if (index > 0) {
        await dataSource.query(
          'DELETE FROM assistant_pending_actions WHERE conversation_id = $1',
          [conversationId],
        );
      }
      const created = await service.createProposal(
        proposalInput(conversationId),
      );
      await dataSource.query(
        `UPDATE assistant_pending_actions
         SET status = $2::assistant_pending_action_status,
             resolved_at = now(),
             failure_reason = $3
         WHERE id = $1`,
        [
          created.id,
          status,
          status === AssistantPendingActionStatus.Failed
            ? 'Validation failed at confirm time'
            : null,
        ],
      );
      const beforeRow = await findPendingRow(created.id);

      const rejected = await expectRejection(() =>
        service.cancel({
          userId: USER_A_ID,
          conversationId,
          pendingActionId: created.id,
        }),
      );
      expect(rejected).toBeInstanceOf(ConflictException);
      expect(rejected.getStatus()).toBe(409);
      expect(rejected.getResponse()).toEqual(
        status === AssistantPendingActionStatus.Expired
          ? {
              code: 'PENDING_ACTION_EXPIRED',
              message: 'Pending action has expired',
            }
          : {
              code: 'PENDING_ACTION_NOT_PENDING',
              message: 'Pending action is no longer pending',
            },
      );
      expect(await findPendingRow(created.id)).toEqual(beforeRow);
    }
  });

  it('transitions an expired pending proposal to expired on cancel and findPending, and rejects it clearly', async () => {
    await seedBaseConversations();
    const beforeBusiness = await businessSnapshot();

    const viaFind = await service.createProposal(proposalInput());
    await dataSource.query(
      `UPDATE assistant_pending_actions
       SET expires_at = now() - interval '1 minute'
       WHERE id = $1`,
      [viaFind.id],
    );
    expect(
      await service.findPendingForConversation(USER_A_ID, CONV_A_ID),
    ).toBeNull();
    const findExpiredRow = await findPendingRow(viaFind.id);
    expect(findExpiredRow?.status).toBe(AssistantPendingActionStatus.Expired);
    expect(findExpiredRow?.resolved_at).not.toBeNull();

    const viaCancel = await service.createProposal(proposalInput());
    await dataSource.query(
      `UPDATE assistant_pending_actions
       SET expires_at = now() - interval '1 minute'
       WHERE id = $1`,
      [viaCancel.id],
    );

    const expiredCancel = await expectRejection(() =>
      service.cancel({
        userId: USER_A_ID,
        conversationId: CONV_A_ID,
        pendingActionId: viaCancel.id,
      }),
    );
    expect(expiredCancel).toBeInstanceOf(ConflictException);
    expect(expiredCancel.getStatus()).toBe(409);
    expect(expiredCancel.getResponse()).toEqual({
      code: 'PENDING_ACTION_EXPIRED',
      message: 'Pending action has expired',
    });

    const expiredRow = await findPendingRow(viaCancel.id);
    expect(expiredRow?.status).toBe(AssistantPendingActionStatus.Expired);
    expect(expiredRow?.resolved_at).not.toBeNull();
    expect(expiredRow?.result).toBeNull();
    expect(expiredRow?.failure_reason).toBeNull();

    const beforeSecondAttempt = expiredRow;
    const again = await expectRejection(() =>
      service.cancel({
        userId: USER_A_ID,
        conversationId: CONV_A_ID,
        pendingActionId: viaCancel.id,
      }),
    );
    expect(again.getResponse()).toEqual({
      code: 'PENDING_ACTION_EXPIRED',
      message: 'Pending action has expired',
    });
    expect(await findPendingRow(viaCancel.id)).toEqual(beforeSecondAttempt);
    expect(await businessSnapshot()).toEqual(beforeBusiness);
  });

  it('markExpiredIfNeeded atomically expires only due pending rows with a deterministic now', async () => {
    await seedBaseConversations();
    const created = await service.createProposal(proposalInput());

    const notDueYet = await service.markExpiredIfNeeded(
      created,
      new Date(new Date(created.expiresAt).getTime() - 1000),
    );
    expect(notDueYet).toBeNull();
    expect((await findPendingRow(created.id))?.status).toBe(
      AssistantPendingActionStatus.Pending,
    );

    await dataSource.query(
      `UPDATE assistant_pending_actions
       SET expires_at = $2::timestamptz
       WHERE id = $1`,
      [created.id, '2020-01-01T00:00:00.000Z'],
    );
    const now = new Date('2020-01-01T00:00:01.000Z');
    const expired = await service.markExpiredIfNeeded(
      { ...created, expiresAt: '2020-01-01T00:00:00.000Z' },
      now,
    );
    expect(expired).not.toBeNull();
    expect(expired?.status).toBe(AssistantPendingActionStatus.Expired);
    expect(expired?.resolvedAt).toBe(now.toISOString());

    const row = await findPendingRow(created.id);
    expect(row?.status).toBe(AssistantPendingActionStatus.Expired);
    expect(new Date(row?.resolved_at ?? 0).toISOString()).toBe(
      now.toISOString(),
    );

    const again = await service.markExpiredIfNeeded(
      expired as AssistantPendingActionRecord,
      new Date('2020-01-02T00:00:00.000Z'),
    );
    expect(again).toBeNull();
    expect(await findPendingRow(created.id)).toEqual(row);
  });

  it('findPendingForConversation returns the owned pending proposal and never acts on expired rows', async () => {
    await seedBaseConversations();
    expect(
      await service.findPendingForConversation(USER_A_ID, CONV_A_ID),
    ).toBeNull();

    const created = await service.createProposal(proposalInput());
    const pending = await service.findPendingForConversation(
      USER_A_ID,
      CONV_A_ID,
    );
    expect(pending).toEqual(created);

    expect(
      await service.findPendingForConversation(USER_A_ID, CONV_A_SECOND_ID),
    ).toBeNull();
    expect(
      await service.findPendingForConversation(USER_B_ID, CONV_B_ID),
    ).toBeNull();

    await dataSource.query(
      `UPDATE assistant_pending_actions
       SET expires_at = now() - interval '1 second'
       WHERE id = $1`,
      [created.id],
    );
    expect(
      await service.findPendingForConversation(USER_A_ID, CONV_A_ID),
    ).toBeNull();
    expect((await findPendingRow(created.id))?.status).toBe(
      AssistantPendingActionStatus.Expired,
    );
    expect((await findPendingRow(created.id))?.resolved_at).not.toBeNull();
  });

  it('non-disclosing ownership checks reject user B create, cancel, and read of user A pending actions', async () => {
    await seedBaseConversations();
    const beforeBusiness = await businessSnapshot();

    const foreignCreate = await expectRejection(() =>
      service.createProposal({
        ...proposalInput(),
        userId: USER_B_ID,
      }),
    );
    expect(foreignCreate).toBeInstanceOf(NotFoundException);
    expect(foreignCreate.getStatus()).toBe(404);
    expect(foreignCreate.getResponse()).toEqual({
      code: 'CONVERSATION_NOT_FOUND',
      message: 'Conversation not found',
    });
    expect(
      await countRows(
        `SELECT count(*)::int AS count FROM assistant_pending_actions`,
      ),
    ).toBe(0);

    const created = await service.createProposal(proposalInput());
    const rowBefore = await findPendingRow(created.id);

    const foreignConversationCancel = await expectRejection(() =>
      service.cancel({
        userId: USER_B_ID,
        conversationId: CONV_A_ID,
        pendingActionId: created.id,
      }),
    );
    expect(foreignConversationCancel).toBeInstanceOf(NotFoundException);
    expect(foreignConversationCancel.getResponse()).toEqual({
      code: 'CONVERSATION_NOT_FOUND',
      message: 'Conversation not found',
    });

    const foreignPendingCancel = await expectRejection(() =>
      service.cancel({
        userId: USER_B_ID,
        conversationId: CONV_B_ID,
        pendingActionId: created.id,
      }),
    );
    expect(foreignPendingCancel).toBeInstanceOf(NotFoundException);
    expect(foreignPendingCancel.getStatus()).toBe(404);
    expect(foreignPendingCancel.getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_FOUND',
      message: 'Pending action not found',
    });

    const foreignFind = await expectRejection(() =>
      service.findPendingForConversation(USER_B_ID, CONV_A_ID),
    );
    expect(foreignFind).toBeInstanceOf(NotFoundException);
    expect(foreignFind.getResponse()).toEqual({
      code: 'CONVERSATION_NOT_FOUND',
      message: 'Conversation not found',
    });
    expect(
      await service.findPendingForConversation(USER_B_ID, CONV_B_ID),
    ).toBeNull();

    for (const error of [
      foreignConversationCancel,
      foreignPendingCancel,
      foreignFind,
    ]) {
      const serialized = JSON.stringify(error.getResponse());
      expect(serialized).not.toContain('AST-000001');
      expect(serialized).not.toContain('Update asset');
      expect(serialized).not.toContain('Street light 1 - updated');
    }

    expect(await findPendingRow(created.id)).toEqual(rowBefore);
    expect(await businessSnapshot()).toEqual(beforeBusiness);
    expect(
      await service.findPendingForConversation(USER_A_ID, CONV_A_ID),
    ).toEqual(created);
  });

  it('rejects cancel of a pending action outside the conversation and of malformed/missing ids without disclosure', async () => {
    await seedBaseConversations();
    const created = await service.createProposal(proposalInput());
    const rowBefore = await findPendingRow(created.id);

    const wrongConversation = await expectRejection(() =>
      service.cancel({
        userId: USER_A_ID,
        conversationId: CONV_A_SECOND_ID,
        pendingActionId: created.id,
      }),
    );
    expect(wrongConversation).toBeInstanceOf(NotFoundException);
    expect(wrongConversation.getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_FOUND',
      message: 'Pending action not found',
    });

    const missing = await expectRejection(() =>
      service.cancel({
        userId: USER_A_ID,
        conversationId: CONV_A_ID,
        pendingActionId: MISSING_ID,
      }),
    );
    expect(missing.getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_FOUND',
      message: 'Pending action not found',
    });

    const malformed = await expectRejection(() =>
      service.cancel({
        userId: USER_A_ID,
        conversationId: CONV_A_ID,
        pendingActionId: 'not-a-uuid',
      }),
    );
    expect(malformed.getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_FOUND',
      message: 'Pending action not found',
    });

    expect(await findPendingRow(created.id)).toEqual(rowBefore);
  });

  it('rejects unknown operations, invalid summaries/payloads/target ids, and creates no row', async () => {
    await seedBaseConversations();
    const beforeBusiness = await businessSnapshot();

    const invalidOperations: unknown[] = [
      'delete_everything',
      '',
      'ASSET_UPDATE',
    ];
    for (const operation of invalidOperations) {
      const error = await expectRejection(() =>
        service.createProposal({
          ...proposalInput(),
          operation: operation as string,
        }),
      );
      expect(error).toBeInstanceOf(BadRequestException);
      expect(error.getStatus()).toBe(400);
      expectValidationResponse(error, 'operation', 'OPERATION_INVALID');
    }

    for (const summary of ['', '   \n\t ', undefined]) {
      const error = await expectRejection(() =>
        service.createProposal({
          ...proposalInput(),
          summary: summary as string,
        }),
      );
      expect(error).toBeInstanceOf(BadRequestException);
      expectValidationResponse(error, 'summary', 'SUMMARY_REQUIRED');
    }

    const invalidPayloads: unknown[] = [null, [], 'text', 42, undefined];
    for (const payload of invalidPayloads) {
      const error = await expectRejection(() =>
        service.createProposal({
          ...proposalInput(),
          payload,
        }),
      );
      expect(error).toBeInstanceOf(BadRequestException);
      expectValidationResponse(error, 'payload', 'PAYLOAD_INVALID');
    }

    for (const targetId of ['not-a-uuid', 123]) {
      const error = await expectRejection(() =>
        service.createProposal({
          ...proposalInput(),
          targetId: targetId as string,
        }),
      );
      expect(error).toBeInstanceOf(BadRequestException);
      expectValidationResponse(error, 'targetId', 'TARGET_ID_INVALID');
    }

    expect(
      await countRows(
        `SELECT count(*)::int AS count FROM assistant_pending_actions`,
      ),
    ).toBe(0);
    expect(await businessSnapshot()).toEqual(beforeBusiness);

    const validCreateOperation = await service.createProposal({
      userId: USER_A_ID,
      conversationId: CONV_A_ID,
      operation: AssistantActionType.CategoryCreate,
      targetId: null,
      payload: { nameAr: 'سلامة', nameEn: 'Safety' },
      summary: 'Create safety category',
    });
    expect(validCreateOperation.targetId).toBeNull();
    expect(validCreateOperation.status).toBe(
      AssistantPendingActionStatus.Pending,
    );
  });

  it('uses the configured ASSISTANT_PENDING_ACTION_TTL_MINUTES lifetime without code changes', async () => {
    await seedBaseConversations();
    const customService = await createServiceForTtl(7);
    const created = await customService.createProposal(proposalInput());

    expect(
      new Date(created.expiresAt).getTime() -
        new Date(created.createdAt).getTime(),
    ).toBe(7 * 60 * 1000);

    const row = await findPendingRow(created.id);
    expect(
      new Date(row?.expires_at ?? 0).getTime() -
        new Date(row?.created_at ?? 0).getTime(),
    ).toBe(7 * 60 * 1000);

    const defaultAgain = await createServiceForTtl();
    const defaultCreated = await defaultAgain.createProposal(proposalInput());
    expect(
      new Date(defaultCreated.expiresAt).getTime() -
        new Date(defaultCreated.createdAt).getTime(),
    ).toBe(30 * 60 * 1000);
  });
});
