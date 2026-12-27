import type { App } from 'supertest/types';
import 'reflect-metadata';

import {
  ConflictException,
  ForbiddenException,
  INestApplication,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../../../src/app.module';
import type { AppConfig } from '../../../src/config/configuration';
import { parseEnv } from '../../../src/config/env.validation';
import { configureApp } from '../../../src/main';
import { PasswordHasher } from '../../../src/modules/auth/password-hasher.service';
import { AssistantModule } from '../../../src/modules/assistant/assistant.module';
import { AssistantPendingActionsController } from '../../../src/modules/assistant/controllers/assistant-pending-actions.controller';
import { AssistantMessageKind } from '../../../src/modules/assistant/entities/assistant-message.entity';
import {
  AssistantActionType,
  AssistantPendingActionStatus,
} from '../../../src/modules/assistant/entities/assistant-pending-action.entity';
import {
  ASSISTANT_HOST_ADAPTER,
  type AssistantHostAdapter,
} from '../../../src/modules/assistant/groq/assistant-host.adapter';
import { GroqHostAdapter } from '../../../src/modules/assistant/groq/groq-host.adapter';
import {
  AssistantPendingActionsService,
  type AssistantPendingActionRecord,
} from '../../../src/modules/assistant/services/assistant-pending-actions.service';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from './helpers/pending-actions-test-database';

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ADMIN_ID = '0192f0c4-0000-7000-8000-000000007101';
const ADMIN_TWO_ID = '0192f0c4-0000-7000-8000-000000007102';
const VIEWER_ID = '0192f0c4-0000-7000-8000-000000007103';
const CATEGORY_ID = '0192f0c4-0000-7000-8000-000000008101';
const CATEGORY_UNUSED_ID = '0192f0c4-0000-7000-8000-000000008102';
const ASSET_ID = '0192f0c4-0000-7000-8000-000000009101';
const CONV_A_ID = '0192f0c4-0000-7000-8000-00000000a101';
const CONV_B_ID = '0192f0c4-0000-7000-8000-00000000a102';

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

interface MessageRow {
  id: string;
  seq: string;
  kind: string;
  content: string;
  metadata: Record<string, unknown> | null;
  pending_action_id: string | null;
}

interface LogEntry {
  timestamp?: string;
  level?: string;
  event?: string;
  category?: string;
  [key: string]: unknown;
}

type Settled<T> =
  { status: 'fulfilled'; value: T } | { status: 'rejected'; reason: unknown };

function describeFailure(reason: unknown): string {
  if (reason instanceof Error) {
    const driverError = (
      reason as { driverError?: { code?: unknown; message?: unknown } }
    ).driverError;
    const code =
      typeof driverError?.code === 'string' ? ` (${driverError.code})` : '';
    return `${reason.name}: ${reason.message}${code}`;
  }
  return String(reason);
}

function stubHostAdapter(): AssistantHostAdapter {
  return {
    isConfigured: () => false,
    start: () => Promise.resolve(),
    createSession: () => Promise.resolve({ sessionId: 'unused-session' }),
    rebuildSession: () => Promise.resolve({ sessionId: 'unused-session' }),
    prompt: () => Promise.resolve(),
    subscribe: () => ({
      async *[Symbol.asyncIterator](): AsyncIterator<never> {
        // No host events are needed for pending-action API tests.
      },
    }),
    close: () => Promise.resolve(),
  };
}

function configFor(logDir: string): AppConfig {
  const base = parseEnv({ ...process.env, LOG_DIR: logDir });
  return {
    ...base,
    assistant: {
      ...base.assistant,
      model: 'openai/configured-confirm-model',
      groqApiKey: null,
    },
  };
}

function configServiceFor(config: AppConfig): ConfigService {
  return {
    get: <T>(key: string): T | undefined =>
      key === 'app' ? (config as unknown as T) : undefined,
    getOrThrow: <T>(key: string): T => {
      if (key !== 'app') {
        throw new Error(`Unexpected config key ${key}`);
      }
      return config as unknown as T;
    },
  } as unknown as ConfigService;
}

function sessionCookie(response: { headers: unknown }): string {
  const headers = response.headers as Record<string, unknown>;
  const raw = headers['set-cookie'];
  const values = Array.isArray(raw)
    ? raw.filter((entry): entry is string => typeof entry === 'string')
    : typeof raw === 'string'
      ? [raw]
      : [];
  const header = values.find((value) => value.startsWith('gw_session='));
  if (!header) {
    throw new Error('Expected a session cookie');
  }
  return header.split(';')[0];
}

describe('Assistant pending-action confirm/cancel (real PostgreSQL + HTTP)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let service: AssistantPendingActionsService;
  let passwordHash: string;
  let logDir: string;

  async function createTestApp(logDirectory: string) {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue(configServiceFor(configFor(logDirectory)))
      .overrideProvider(GroqHostAdapter)
      .useValue(stubHostAdapter())
      .overrideProvider(ASSISTANT_HOST_ADAPTER)
      .useValue(stubHostAdapter())
      .compile();

    const nestApp =
      moduleFixture.createNestApplication<INestApplication<App>>();
    configureApp(nestApp);
    await nestApp.init();
    return nestApp;
  }

  function readLogEntries(): LogEntry[] {
    return readdirSync(logDir)
      .filter((name) => name.endsWith('.log'))
      .sort()
      .flatMap((name) =>
        readFileSync(join(logDir, name), 'utf8')
          .split('\n')
          .filter((line) => line.trim().length > 0)
          .map((line) => JSON.parse(line) as LogEntry),
      );
  }

  function actionLogEntries(pendingActionId: string): LogEntry[] {
    return readLogEntries().filter(
      (entry) =>
        entry.pendingActionId === pendingActionId &&
        (entry.event === 'assistant_action_executed' ||
          entry.event === 'assistant_action_failed'),
    );
  }

  async function countRows(
    sql: string,
    params: unknown[] = [],
  ): Promise<number> {
    const rows = await dataSource.query<Array<{ count: number }>>(sql, params);
    return rows[0]?.count ?? 0;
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

  async function messagesForPending(id: string): Promise<MessageRow[]> {
    return dataSource.query<MessageRow[]>(
      `SELECT id, seq, kind, content, metadata, pending_action_id
       FROM assistant_messages
       WHERE pending_action_id = $1
       ORDER BY seq ASC`,
      [id],
    );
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

  async function seedUsers(): Promise<void> {
    await dataSource.query(
      `INSERT INTO users (id, name, username, password_hash, role, status, created_at, updated_at)
       VALUES ($1, 'Admin One', 'admin.one', $4, 'system_admin'::user_role, 'active'::account_status, now(), now()),
              ($2, 'Admin Two', 'admin.two', $4, 'system_admin'::user_role, 'active'::account_status, now(), now()),
              ($3, 'Viewer One', 'viewer.one', $4, 'viewer'::user_role, 'active'::account_status, now(), now())`,
      [ADMIN_ID, ADMIN_TWO_ID, VIEWER_ID, passwordHash],
    );
  }

  async function seedBusinessData(): Promise<void> {
    await dataSource.query(
      `INSERT INTO asset_categories (id, name_ar, name_en, description, created_at, updated_at)
       VALUES ($1, 'إنارة', 'Lighting', 'Street lighting assets', now(), now()),
              ($2, 'سلامة', 'Safety', 'Unused safety category', now(), now())`,
      [CATEGORY_ID, CATEGORY_UNUSED_ID],
    );
    await dataSource.query(
      `INSERT INTO assets
         (id, name, name_search, category_id, status, location,
          photo_path, notes, created_by_user_id, created_at, updated_at, deleted_at)
       VALUES ($1, 'Street light 1', 'street light 1', $2,
               'good'::asset_status,
               ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography,
               NULL, 'Original notes', $3, now(), now(), NULL)`,
      [ASSET_ID, CATEGORY_ID, ADMIN_ID],
    );
  }

  async function seedConversations(): Promise<void> {
    await dataSource.query(
      `INSERT INTO assistant_conversations
         (id, user_id, title, opencode_session_id, created_at, updated_at)
       VALUES ($1, $2, 'Admin One chat', NULL, now(), now()),
              ($3, $4, 'Admin Two chat', NULL, now(), now())`,
      [CONV_A_ID, ADMIN_ID, CONV_B_ID, ADMIN_TWO_ID],
    );
  }

  async function resetData(): Promise<void> {
    await dataSource.query('DELETE FROM assistant_messages');
    await dataSource.query('DELETE FROM assistant_pending_actions');
    await dataSource.query('DELETE FROM assistant_conversations');
    await dataSource.query('DELETE FROM assistant_memories');
    await dataSource.query('DELETE FROM assets');
    await dataSource.query('DELETE FROM asset_categories');
    await dataSource.query('DELETE FROM users');
    await seedUsers();
    await seedBusinessData();
    await seedConversations();
  }

  function proposal(
    overrides: Partial<{
      userId: string;
      conversationId: string;
      operation: AssistantActionType;
      targetId: string | null;
      payload: Record<string, unknown>;
      summary: string;
    }> = {},
  ) {
    return {
      userId: ADMIN_ID,
      conversationId: CONV_A_ID,
      operation: AssistantActionType.AssetUpdate,
      targetId: ASSET_ID,
      payload: { name: 'Proposed asset name' },
      summary: 'Update asset AST-000001 name',
      ...overrides,
    };
  }

  async function signIn(username: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('Origin', ORIGIN)
      .send({ username, password: PASSWORD })
      .expect(200);
    return sessionCookie(response);
  }

  function httpConfirm(
    conversationId: string,
    pendingActionId: string,
    cookie?: string,
  ) {
    const req = request(app.getHttpServer())
      .post(
        `/api/v1/assistant/conversations/${conversationId}/pending-actions/${pendingActionId}/confirm`,
      )
      .set('Origin', ORIGIN);
    return cookie ? req.set('Cookie', cookie) : req;
  }

  function httpCancel(
    conversationId: string,
    pendingActionId: string,
    cookie?: string,
  ) {
    const req = request(app.getHttpServer())
      .post(
        `/api/v1/assistant/conversations/${conversationId}/pending-actions/${pendingActionId}/cancel`,
      )
      .set('Origin', ORIGIN);
    return cookie ? req.set('Cookie', cookie) : req;
  }

  async function expectRejection(
    action: () => Promise<unknown>,
  ): Promise<unknown> {
    let caught: unknown;
    try {
      await action();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeDefined();
    return caught;
  }

  const MESSAGE_INSERT_WAIT = '%INSERT INTO "assistant_messages"%';
  const ASSET_UPDATE_WAIT = '%UPDATE "assets"%';
  const PROPOSAL_LOCK_WAITS = [
    '%"assistant_conversations"%',
    '%"assistant_pending_actions"%',
  ];

  function settle<T>(promise: Promise<T>): Promise<Settled<T>> {
    return promise.then(
      (value) => ({ status: 'fulfilled', value }),
      (reason: unknown) => ({ status: 'rejected', reason }),
    );
  }

  async function waitForLockWait(
    patterns: string[],
    timeoutMs = 10000,
  ): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const rows = await dataSource.query<Array<{ count: number }>>(
        `SELECT count(*)::int AS count
         FROM pg_stat_activity
         WHERE datname = current_database()
           AND pid <> pg_backend_pid()
           AND state = 'active'
           AND wait_event_type = 'Lock'
           AND (${patterns.map((_, index) => `query ILIKE $${index + 1}`).join(' OR ')})`,
        patterns,
      );
      if ((rows[0]?.count ?? 0) > 0) {
        return;
      }
      if (Date.now() >= deadline) {
        throw new Error(
          `Timed out waiting for lock wait matching ${patterns.join(' or ')}`,
        );
      }
      await new Promise<void>((resolve) => setTimeout(resolve, 25));
    }
  }

  async function holdTableLock(
    tableName: 'assistant_messages' | 'assets',
  ): Promise<{
    release: () => Promise<void>;
    abort: () => Promise<void>;
  }> {
    const runner = dataSource.createQueryRunner();
    await runner.connect();
    await runner.startTransaction();
    try {
      await runner.query(`LOCK TABLE "${tableName}" IN SHARE MODE`);
    } catch (error) {
      await runner.rollbackTransaction();
      await runner.release();
      throw error;
    }
    let finished = false;
    const finish = async (commit: boolean): Promise<void> => {
      if (finished) {
        return;
      }
      finished = true;
      if (runner.isTransactionActive) {
        if (commit) {
          await runner.commitTransaction();
        } else {
          await runner.rollbackTransaction();
        }
      }
      await runner.release();
    };
    return {
      release: () => finish(true),
      abort: () => finish(false),
    };
  }

  function assertFulfilled<T>(
    label: string,
    settled: Settled<T>,
  ): asserts settled is { status: 'fulfilled'; value: T } {
    if (settled.status === 'rejected') {
      throw new Error(`${label} rejected: ${describeFailure(settled.reason)}`);
    }
  }

  function expectExecutedLog(
    entry: LogEntry,
    operation: AssistantActionType,
    entityType: 'asset' | 'category',
  ): void {
    expect(entry.event).toBe('assistant_action_executed');
    expect(entry.level).toBe('info');
    expect(entry.category).toBe('security');
    expect(entry.actorId).toBe(ADMIN_ID);
    expect(entry.source).toBe('ai_assistant');
    expect(entry.operation).toBe(operation);
    expect(entry.entityType).toBe(entityType);
    expect(typeof entry.entityId).toBe('string');
    expect(entry.outcome).toBe('executed');
    expect(entry.timestamp).toMatch(ISO_PATTERN);
    expect(entry.payload).toBeUndefined();
  }

  beforeAll(async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);
    process.env.DATABASE_URL = testDatabaseUrl;

    logDir = mkdtempSync(join(tmpdir(), 'geowathiq-pending-confirm-logs-'));
    process.env.LOG_DIR = logDir;
    app = await createTestApp(logDir);
    dataSource = app.get(DataSource);
    service = app.get(AssistantPendingActionsService);
    const hasher = app.get(PasswordHasher);
    passwordHash = await hasher.hash(PASSWORD);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(async () => {
    await resetData();
  });

  it('registers the controller and service dependencies in AssistantModule', () => {
    const controllers = Reflect.getMetadata('controllers', AssistantModule) as
      unknown[] | undefined;
    const providers = Reflect.getMetadata('providers', AssistantModule) as
      unknown[] | undefined;
    const imports = Reflect.getMetadata('imports', AssistantModule) as
      unknown[] | undefined;
    expect(controllers).toContain(AssistantPendingActionsController);
    expect(providers).toContain(AssistantPendingActionsService);
    expect(imports?.length).toBeGreaterThanOrEqual(2);
  });

  it('confirms each of the seven write actions through existing services, stores results, transcript events, and one marked log entry', async () => {
    const operations: Array<{
      operation: AssistantActionType;
      targetId: string | null;
      payload: Record<string, unknown>;
      entityType: 'asset' | 'category';
      verify: (result: Record<string, unknown>) => Promise<void>;
      secret?: string;
    }> = [
      {
        operation: AssistantActionType.AssetCreate,
        targetId: null,
        payload: {
          name: 'New street light',
          categoryId: CATEGORY_ID,
          status: 'needs_maintenance',
          location: { latitude: 24.7136, longitude: 46.6753 },
          notes: 'note password=hidden-asset-secret',
        },
        entityType: 'asset',
        secret: 'hidden-asset-secret',
        verify: async (result) => {
          expect(result.outcome).toBe('created');
          const rows = await dataSource.query<
            Array<{
              name: string;
              status: string;
              notes: string;
              category_id: string;
            }>
          >(
            `SELECT name, status, notes, category_id FROM assets WHERE id = $1`,
            [result.entityId],
          );
          expect(rows[0]).toEqual({
            name: 'New street light',
            status: 'needs_maintenance',
            notes: 'note password=hidden-asset-secret',
            category_id: CATEGORY_ID,
          });
        },
      },
      {
        operation: AssistantActionType.AssetUpdate,
        targetId: ASSET_ID,
        payload: {
          name: 'Updated street light',
          location: { latitude: 24.7, longitude: 46.6 },
          notes: null,
        },
        entityType: 'asset',
        verify: async (result) => {
          expect(result.outcome).toBe('updated');
          expect(result.entityId).toBe(ASSET_ID);
          const rows = await dataSource.query<
            Array<{
              name: string;
              notes: string | null;
              location: string;
              status: string;
            }>
          >(
            `SELECT name, notes, ST_AsText(location::geometry) AS location, status
             FROM assets WHERE id = $1`,
            [ASSET_ID],
          );
          expect(rows[0]).toEqual({
            name: 'Updated street light',
            notes: null,
            location: 'POINT(46.6 24.7)',
            status: 'good',
          });
        },
      },
      {
        operation: AssistantActionType.AssetStatusChange,
        targetId: ASSET_ID,
        payload: { status: 'out_of_service' },
        entityType: 'asset',
        verify: async (result) => {
          expect(result.outcome).toBe('status_changed');
          expect(result.entityId).toBe(ASSET_ID);
          const rows = await dataSource.query<Array<{ status: string }>>(
            `SELECT status FROM assets WHERE id = $1`,
            [ASSET_ID],
          );
          expect(rows[0]?.status).toBe('out_of_service');
        },
      },
      {
        operation: AssistantActionType.AssetSoftDelete,
        targetId: ASSET_ID,
        payload: {},
        entityType: 'asset',
        verify: async (result) => {
          expect(result.outcome).toBe('deleted');
          expect(result.entityId).toBe(ASSET_ID);
          const rows = await dataSource.query<
            Array<{ deleted_at: Date | null }>
          >(`SELECT deleted_at FROM assets WHERE id = $1`, [ASSET_ID]);
          expect(rows[0]?.deleted_at).not.toBeNull();
        },
      },
      {
        operation: AssistantActionType.CategoryCreate,
        targetId: null,
        payload: {
          nameAr: 'نقل',
          nameEn: 'Transport',
          description: 'Transport assets',
        },
        entityType: 'category',
        verify: async (result) => {
          expect(result.outcome).toBe('created');
          const rows = await dataSource.query<
            Array<{ name_ar: string; name_en: string; description: string }>
          >(
            `SELECT name_ar, name_en, description FROM asset_categories WHERE id = $1`,
            [result.entityId],
          );
          expect(rows[0]).toEqual({
            name_ar: 'نقل',
            name_en: 'Transport',
            description: 'Transport assets',
          });
        },
      },
      {
        operation: AssistantActionType.CategoryUpdate,
        targetId: CATEGORY_ID,
        payload: { nameEn: 'Lighting Updated', description: null },
        entityType: 'category',
        verify: async (result) => {
          expect(result.outcome).toBe('updated');
          expect(result.entityId).toBe(CATEGORY_ID);
          const rows = await dataSource.query<
            Array<{ name_en: string; description: string | null }>
          >(`SELECT name_en, description FROM asset_categories WHERE id = $1`, [
            CATEGORY_ID,
          ]);
          expect(rows[0]).toEqual({
            name_en: 'Lighting Updated',
            description: null,
          });
        },
      },
      {
        operation: AssistantActionType.CategoryDelete,
        targetId: CATEGORY_UNUSED_ID,
        payload: {},
        entityType: 'category',
        verify: async (result) => {
          expect(result.outcome).toBe('deleted');
          expect(result.entityId).toBe(CATEGORY_UNUSED_ID);
          expect(
            await countRows(
              `SELECT count(*)::int AS count FROM asset_categories WHERE id = $1`,
              [CATEGORY_UNUSED_ID],
            ),
          ).toBe(0);
        },
      },
    ];

    for (const entry of operations) {
      await resetData();
      const created = await service.createProposal(
        proposal({
          operation: entry.operation,
          targetId: entry.targetId,
          payload: entry.payload,
          summary: `Run ${entry.operation}`,
        }),
      );

      const confirmed = await service.confirm({
        userId: ADMIN_ID,
        conversationId: CONV_A_ID,
        pendingActionId: created.id,
      });

      expect(confirmed.status).toBe(AssistantPendingActionStatus.Executed);
      expect(confirmed.resolvedAt).toMatch(ISO_PATTERN);
      expect(confirmed.failureReason).toBeNull();
      expect(confirmed.result).not.toBeNull();
      expect(confirmed.result?.entityType).toBe(entry.entityType);
      expect(confirmed.result?.entityId).toMatch(UUID_PATTERN);
      await entry.verify(confirmed.result ?? {});

      const row = await findPendingRow(created.id);
      expect(row?.status).toBe(AssistantPendingActionStatus.Executed);
      expect(row?.resolved_at).not.toBeNull();
      expect(row?.failure_reason).toBeNull();
      expect(row?.result).toEqual(confirmed.result);

      const transcript = await messagesForPending(created.id);
      expect(transcript.map((message) => message.kind)).toEqual([
        AssistantMessageKind.Confirmation,
        AssistantMessageKind.Result,
      ]);
      for (const message of transcript) {
        expect(message.pending_action_id).toBe(created.id);
        expect(message.content.length).toBeGreaterThan(0);
        expect(message.metadata?.pendingActionId).toBe(created.id);
      }
      expect(transcript[1]?.metadata?.entityId).toBe(
        confirmed.result?.entityId,
      );

      const entries = actionLogEntries(created.id);
      expect(entries).toHaveLength(1);
      expectExecutedLog(entries[0], entry.operation, entry.entityType);
      expect(entries[0].entityId).toBe(confirmed.result?.entityId);
      if (entry.secret) {
        expect(JSON.stringify(entries[0])).not.toContain(entry.secret);
      }
    }
  });

  it('rejects a sequential double confirm and executes concurrent confirms exactly once', async () => {
    const firstProposal = await service.createProposal(
      proposal({
        operation: AssistantActionType.CategoryUpdate,
        targetId: CATEGORY_ID,
        payload: { nameEn: 'Lighting Renamed' },
        summary: 'Rename lighting category',
      }),
    );

    const first = await service.confirm({
      userId: ADMIN_ID,
      conversationId: CONV_A_ID,
      pendingActionId: firstProposal.id,
    });
    expect(first.status).toBe(AssistantPendingActionStatus.Executed);
    const snapshotAfterFirst = await businessSnapshot();

    const second = await expectRejection(() =>
      service.confirm({
        userId: ADMIN_ID,
        conversationId: CONV_A_ID,
        pendingActionId: firstProposal.id,
      }),
    );
    expect(second).toBeInstanceOf(ConflictException);
    expect((second as ConflictException).getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_PENDING',
      message: 'Pending action is no longer pending',
    });
    expect(await businessSnapshot()).toEqual(snapshotAfterFirst);
    expect(actionLogEntries(firstProposal.id)).toHaveLength(1);
    expect(
      (await messagesForPending(firstProposal.id)).map((m) => m.kind),
    ).toEqual([AssistantMessageKind.Confirmation, AssistantMessageKind.Result]);

    await resetData();
    const concurrentProposal = await service.createProposal(
      proposal({
        operation: AssistantActionType.AssetCreate,
        targetId: null,
        payload: {
          name: 'Concurrent light',
          categoryId: CATEGORY_ID,
          location: { latitude: 24.7136, longitude: 46.6753 },
        },
        summary: 'Create concurrent light',
      }),
    );

    const results = await Promise.allSettled([
      service.confirm({
        userId: ADMIN_ID,
        conversationId: CONV_A_ID,
        pendingActionId: concurrentProposal.id,
      }),
      service.confirm({
        userId: ADMIN_ID,
        conversationId: CONV_A_ID,
        pendingActionId: concurrentProposal.id,
      }),
    ]);
    const fulfilled = results.filter(
      (
        result,
      ): result is PromiseFulfilledResult<AssistantPendingActionRecord> =>
        result.status === 'fulfilled',
    );
    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    const rejection: unknown = rejected[0].reason;
    expect(rejection).toBeInstanceOf(ConflictException);
    expect((rejection as ConflictException).getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_PENDING',
      message: 'Pending action is no longer pending',
    });
    expect(
      await countRows(
        `SELECT count(*)::int AS count FROM assets WHERE name = 'Concurrent light'`,
      ),
    ).toBe(1);
    expect(fulfilled[0].value.status).toBe(
      AssistantPendingActionStatus.Executed,
    );
    expect(
      (
        await dataSource.query<Array<{ count: number }>>(
          `SELECT count(*)::int AS count FROM assistant_messages
           WHERE pending_action_id = $1 AND kind = 'result'`,
          [concurrentProposal.id],
        )
      )[0]?.count,
    ).toBe(1);
    expect(actionLogEntries(concurrentProposal.id)).toHaveLength(1);
  });

  it('serializes cancellation against a replacement proposal without deadlock', async () => {
    const beforeBusiness = await businessSnapshot();
    const original = await service.createProposal(
      proposal({
        payload: { name: 'Cancelled during replacement' },
        summary: 'Update asset before cancellation race',
      }),
    );
    const blocker = await holdTableLock('assistant_messages');
    let released = false;
    try {
      const cancel = settle(
        service.cancel({
          userId: ADMIN_ID,
          conversationId: CONV_A_ID,
          pendingActionId: original.id,
        }),
      );
      await waitForLockWait([MESSAGE_INSERT_WAIT]);
      const replacement = settle(
        service.createProposal(
          proposal({
            payload: { name: 'Replacement after cancellation' },
            summary: 'Replacement proposal after cancellation',
          }),
        ),
      );
      await waitForLockWait(PROPOSAL_LOCK_WAITS);
      await blocker.release();
      released = true;
      const [cancelResult, replacementResult] = await Promise.all([
        cancel,
        replacement,
      ]);
      assertFulfilled('Cancellation', cancelResult);
      assertFulfilled('Replacement proposal', replacementResult);
      expect(cancelResult.value.status).toBe(
        AssistantPendingActionStatus.Cancelled,
      );
      expect(replacementResult.value.status).toBe(
        AssistantPendingActionStatus.Pending,
      );
      expect(replacementResult.value.id).not.toBe(original.id);
      expect(await businessSnapshot()).toEqual(beforeBusiness);
      expect((await findPendingRow(original.id))?.status).toBe(
        AssistantPendingActionStatus.Cancelled,
      );
      expect(
        (await messagesForPending(original.id)).map((message) => message.kind),
      ).toEqual([AssistantMessageKind.Cancellation]);
      const statuses = await dataSource.query<
        Array<{ id: string; status: AssistantPendingActionStatus }>
      >(
        `SELECT id, status::text AS status
         FROM assistant_pending_actions
         WHERE conversation_id = $1
         ORDER BY created_at ASC, id ASC`,
        [CONV_A_ID],
      );
      expect(
        statuses
          .filter((row) => row.status === AssistantPendingActionStatus.Pending)
          .map((row) => row.id),
      ).toEqual([replacementResult.value.id]);
      expect(statuses.find((row) => row.id === original.id)?.status).toBe(
        AssistantPendingActionStatus.Cancelled,
      );
      expect(actionLogEntries(original.id)).toHaveLength(0);
    } finally {
      if (!released) {
        await blocker.abort();
      }
    }
  });

  it('serializes confirmation against a replacement proposal without deadlock', async () => {
    const original = await service.createProposal(
      proposal({
        payload: { name: 'Confirmed during replacement' },
        summary: 'Update asset before confirmation race',
      }),
    );
    const blocker = await holdTableLock('assets');
    let released = false;
    try {
      const confirm = settle(
        service.confirm({
          userId: ADMIN_ID,
          conversationId: CONV_A_ID,
          pendingActionId: original.id,
        }),
      );
      await waitForLockWait([ASSET_UPDATE_WAIT]);
      const replacement = settle(
        service.createProposal(
          proposal({
            payload: { name: 'Replacement after confirmation' },
            summary: 'Replacement proposal after confirmation',
          }),
        ),
      );
      await waitForLockWait(PROPOSAL_LOCK_WAITS);
      await blocker.release();
      released = true;
      const [confirmResult, replacementResult] = await Promise.all([
        confirm,
        replacement,
      ]);
      assertFulfilled('Confirmation', confirmResult);
      assertFulfilled('Replacement proposal', replacementResult);
      expect(confirmResult.value.status).toBe(
        AssistantPendingActionStatus.Executed,
      );
      expect(confirmResult.value.result).toMatchObject({
        entityType: 'asset',
        entityId: ASSET_ID,
        outcome: 'updated',
        name: 'Confirmed during replacement',
      });
      expect(replacementResult.value.status).toBe(
        AssistantPendingActionStatus.Pending,
      );
      expect(replacementResult.value.id).not.toBe(original.id);
      expect(
        (
          await dataSource.query<Array<{ name: string }>>(
            `SELECT name FROM assets WHERE id = $1`,
            [ASSET_ID],
          )
        )[0]?.name,
      ).toBe('Confirmed during replacement');
      expect(
        (await messagesForPending(original.id)).map((message) => message.kind),
      ).toEqual([
        AssistantMessageKind.Confirmation,
        AssistantMessageKind.Result,
      ]);
      expect(await messagesForPending(replacementResult.value.id)).toEqual([]);
      expect(actionLogEntries(original.id)).toHaveLength(1);
      expect(actionLogEntries(replacementResult.value.id)).toHaveLength(0);
    } finally {
      if (!released) {
        await blocker.abort();
      }
    }
  });

  it('serializes failure recording against a replacement proposal without deadlock', async () => {
    const beforeBusiness = await businessSnapshot();
    const failing = await service.createProposal(
      proposal({
        operation: AssistantActionType.CategoryDelete,
        targetId: CATEGORY_ID,
        payload: {},
        summary: 'Delete lighting category',
      }),
    );
    const blocker = await holdTableLock('assistant_messages');
    let released = false;
    try {
      const confirm = settle(
        service.confirm({
          userId: ADMIN_ID,
          conversationId: CONV_A_ID,
          pendingActionId: failing.id,
        }),
      );
      await waitForLockWait([MESSAGE_INSERT_WAIT]);
      const replacement = settle(
        service.createProposal(
          proposal({
            payload: { name: 'Replacement after failed confirm' },
            summary: 'Replacement proposal after failed confirm',
          }),
        ),
      );
      await waitForLockWait(PROPOSAL_LOCK_WAITS);
      await blocker.release();
      released = true;
      const [confirmResult, replacementResult] = await Promise.all([
        confirm,
        replacement,
      ]);
      assertFulfilled('Failed confirmation', confirmResult);
      assertFulfilled('Replacement proposal', replacementResult);
      expect(confirmResult.value.status).toBe(
        AssistantPendingActionStatus.Failed,
      );
      expect(confirmResult.value.failureReason).toContain('in use');
      expect(replacementResult.value.status).toBe(
        AssistantPendingActionStatus.Pending,
      );
      expect(replacementResult.value.id).not.toBe(failing.id);
      expect(await businessSnapshot()).toEqual(beforeBusiness);
      expect((await findPendingRow(failing.id))?.status).toBe(
        AssistantPendingActionStatus.Failed,
      );
      expect((await findPendingRow(replacementResult.value.id))?.status).toBe(
        AssistantPendingActionStatus.Pending,
      );
      expect(
        (await messagesForPending(failing.id)).map((message) => message.kind),
      ).toEqual([AssistantMessageKind.Result]);
      expect(await messagesForPending(replacementResult.value.id)).toEqual([]);
      const entries = actionLogEntries(failing.id);
      expect(entries).toHaveLength(1);
      expect(entries[0]?.outcome).toBe('failed');
      expect(actionLogEntries(replacementResult.value.id)).toHaveLength(0);
    } finally {
      if (!released) {
        await blocker.abort();
      }
    }
  });

  it('rejects superseded actions after a real replacement and keeps missing conversation errors', async () => {
    const beforeBusiness = await businessSnapshot();
    const superseded = await service.createProposal(
      proposal({
        payload: { name: 'Superseded proposal name' },
        summary: 'First proposal',
      }),
    );
    const replacement = await service.createProposal(
      proposal({
        payload: { name: 'Active replacement name' },
        summary: 'Replacement proposal',
      }),
    );
    expect(replacement.status).toBe(AssistantPendingActionStatus.Pending);
    const supersededRow = await findPendingRow(superseded.id);
    expect(supersededRow?.status).toBe(AssistantPendingActionStatus.Superseded);
    expect(supersededRow?.resolved_at).not.toBeNull();

    const confirmSuperseded = await expectRejection(() =>
      service.confirm({
        userId: ADMIN_ID,
        conversationId: CONV_A_ID,
        pendingActionId: superseded.id,
      }),
    );
    expect(confirmSuperseded).toBeInstanceOf(ConflictException);
    expect((confirmSuperseded as ConflictException).getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_PENDING',
      message: 'Pending action is no longer pending',
    });
    const cancelSuperseded = await expectRejection(() =>
      service.cancel({
        userId: ADMIN_ID,
        conversationId: CONV_A_ID,
        pendingActionId: superseded.id,
      }),
    );
    expect(cancelSuperseded).toBeInstanceOf(ConflictException);
    expect((cancelSuperseded as ConflictException).getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_PENDING',
      message: 'Pending action is no longer pending',
    });
    expect(await findPendingRow(superseded.id)).toEqual(supersededRow);
    expect(await businessSnapshot()).toEqual(beforeBusiness);
    expect(await messagesForPending(superseded.id)).toHaveLength(0);
    expect(actionLogEntries(superseded.id)).toHaveLength(0);

    const missingConversationId = '0192f0c4-0000-7000-8000-000000000aff';
    const missingConfirm = await expectRejection(() =>
      service.confirm({
        userId: ADMIN_ID,
        conversationId: missingConversationId,
        pendingActionId: replacement.id,
      }),
    );
    expect(missingConfirm).toBeInstanceOf(NotFoundException);
    expect((missingConfirm as NotFoundException).getResponse()).toEqual({
      code: 'CONVERSATION_NOT_FOUND',
      message: 'Conversation not found',
    });
    const missingCancel = await expectRejection(() =>
      service.cancel({
        userId: ADMIN_ID,
        conversationId: missingConversationId,
        pendingActionId: replacement.id,
      }),
    );
    expect(missingCancel).toBeInstanceOf(NotFoundException);
    expect((missingCancel as NotFoundException).getResponse()).toEqual({
      code: 'CONVERSATION_NOT_FOUND',
      message: 'Conversation not found',
    });
    expect((await findPendingRow(replacement.id))?.status).toBe(
      AssistantPendingActionStatus.Pending,
    );
    expect(await businessSnapshot()).toEqual(beforeBusiness);
  });

  it('rejects confirm for cancelled, superseded, expired, failed, and executed actions without changing data', async () => {
    const beforeBusiness = await businessSnapshot();
    for (const status of [
      AssistantPendingActionStatus.Cancelled,
      AssistantPendingActionStatus.Superseded,
      AssistantPendingActionStatus.Expired,
      AssistantPendingActionStatus.Failed,
      AssistantPendingActionStatus.Executed,
    ]) {
      const created = await service.createProposal(
        proposal({ payload: { name: `Status ${status} update` } }),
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
            ? 'Previously failed'
            : null,
        ],
      );
      const beforeRow = await findPendingRow(created.id);

      const rejected = await expectRejection(() =>
        service.confirm({
          userId: ADMIN_ID,
          conversationId: CONV_A_ID,
          pendingActionId: created.id,
        }),
      );
      expect(rejected).toBeInstanceOf(ConflictException);
      expect((rejected as ConflictException).getStatus()).toBe(409);
      expect((rejected as ConflictException).getResponse()).toEqual(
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
      expect(await messagesForPending(created.id)).toHaveLength(0);
      expect(actionLogEntries(created.id)).toHaveLength(0);
      expect(await businessSnapshot()).toEqual(beforeBusiness);
    }

    const expiredPending = await service.createProposal(
      proposal({ payload: { name: 'Expired update' } }),
    );
    await dataSource.query(
      `UPDATE assistant_pending_actions
       SET expires_at = now() - interval '1 minute'
       WHERE id = $1`,
      [expiredPending.id],
    );
    const rejectedExpired = await expectRejection(() =>
      service.confirm({
        userId: ADMIN_ID,
        conversationId: CONV_A_ID,
        pendingActionId: expiredPending.id,
      }),
    );
    expect(rejectedExpired).toBeInstanceOf(ConflictException);
    expect((rejectedExpired as ConflictException).getResponse()).toEqual({
      code: 'PENDING_ACTION_EXPIRED',
      message: 'Pending action has expired',
    });
    expect((await findPendingRow(expiredPending.id))?.status).toBe(
      AssistantPendingActionStatus.Expired,
    );
    expect(await businessSnapshot()).toEqual(beforeBusiness);
  });

  it('rolls back failed business-rule and validation confirms, marks them failed, appends the failure result, and logs failure', async () => {
    const beforeBusiness = await businessSnapshot();
    const inUse = await service.createProposal(
      proposal({
        operation: AssistantActionType.CategoryDelete,
        targetId: CATEGORY_ID,
        payload: {},
        summary: 'Delete lighting category',
      }),
    );

    const failed = await service.confirm({
      userId: ADMIN_ID,
      conversationId: CONV_A_ID,
      pendingActionId: inUse.id,
    });
    expect(failed.status).toBe(AssistantPendingActionStatus.Failed);
    expect(failed.result).toBeNull();
    expect(failed.failureReason).toContain('in use');
    expect(failed.resolvedAt).toMatch(ISO_PATTERN);
    expect(await businessSnapshot()).toEqual(beforeBusiness);

    const row = await findPendingRow(inUse.id);
    expect(row?.status).toBe(AssistantPendingActionStatus.Failed);
    expect(row?.failure_reason).toContain('in use');
    expect(row?.resolved_at).not.toBeNull();

    const transcript = await messagesForPending(inUse.id);
    expect(transcript.map((m) => m.kind)).toEqual([
      AssistantMessageKind.Result,
    ]);
    expect(transcript[0]?.content).toContain('failed');
    expect(transcript[0]?.content).toContain('in use');
    expect(transcript[0]?.pending_action_id).toBe(inUse.id);
    expect(transcript[0]?.metadata?.failureReason).toContain('in use');

    const entries = actionLogEntries(inUse.id);
    expect(entries).toHaveLength(1);
    expect(entries[0].event).toBe('assistant_action_failed');
    expect(entries[0].level).toBe('error');
    expect(entries[0].actorId).toBe(ADMIN_ID);
    expect(entries[0].source).toBe('ai_assistant');
    expect(entries[0].operation).toBe(AssistantActionType.CategoryDelete);
    expect(entries[0].entityType).toBe('category');
    expect(entries[0].entityId).toBe(CATEGORY_ID);
    expect(entries[0].outcome).toBe('failed');
    expect(entries[0].failureReason).toContain('in use');
    expect(entries[0].failureCode).toBe('CATEGORY_IN_USE');
    expect(entries[0].timestamp).toMatch(ISO_PATTERN);

    await resetData();
    const invalid = await service.createProposal(
      proposal({
        operation: AssistantActionType.AssetCreate,
        targetId: null,
        payload: {
          name: '',
          categoryId: 'not-a-uuid',
          location: { latitude: 10, longitude: 10 },
        },
        summary: 'Create invalid asset',
      }),
    );
    const invalidBeforeBusiness = await businessSnapshot();
    const invalidFailed = await service.confirm({
      userId: ADMIN_ID,
      conversationId: CONV_A_ID,
      pendingActionId: invalid.id,
    });
    expect(invalidFailed.status).toBe(AssistantPendingActionStatus.Failed);
    expect(invalidFailed.failureReason).toContain('Validation failed');
    expect(await businessSnapshot()).toEqual(invalidBeforeBusiness);
    const invalidEntry = actionLogEntries(invalid.id);
    expect(invalidEntry).toHaveLength(1);
    expect(invalidEntry[0].outcome).toBe('failed');
    expect(invalidEntry[0].failureCode).toBe('VALIDATION_FAILED');
  });

  it('cancels once, appends a linked cancellation event, changes no data, and writes no completed write log', async () => {
    const beforeBusiness = await businessSnapshot();
    const created = await service.createProposal(
      proposal({ payload: { name: 'Cancelled update' } }),
    );

    const cancelled = await service.cancel({
      userId: ADMIN_ID,
      conversationId: CONV_A_ID,
      pendingActionId: created.id,
    });
    expect(cancelled.status).toBe(AssistantPendingActionStatus.Cancelled);
    expect(cancelled.resolvedAt).toMatch(ISO_PATTERN);
    expect(cancelled.result).toBeNull();
    expect(cancelled.failureReason).toBeNull();
    expect(await businessSnapshot()).toEqual(beforeBusiness);

    const transcript = await messagesForPending(created.id);
    expect(transcript.map((m) => m.kind)).toEqual([
      AssistantMessageKind.Cancellation,
    ]);
    expect(transcript[0]?.pending_action_id).toBe(created.id);
    expect(transcript[0]?.metadata?.pendingActionId).toBe(created.id);

    expect(actionLogEntries(created.id)).toHaveLength(0);
    expect(
      readLogEntries()
        .filter(
          (entry) =>
            entry.event === 'assistant_action_executed' ||
            entry.event === 'assistant_action_failed',
        )
        .filter((entry) => entry.pendingActionId === created.id),
    ).toHaveLength(0);

    const secondCancel = await expectRejection(() =>
      service.cancel({
        userId: ADMIN_ID,
        conversationId: CONV_A_ID,
        pendingActionId: created.id,
      }),
    );
    expect(secondCancel).toBeInstanceOf(ConflictException);
    expect((secondCancel as ConflictException).getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_PENDING',
      message: 'Pending action is no longer pending',
    });
    expect(await businessSnapshot()).toEqual(beforeBusiness);
  });

  it('rejects Viewer and cross-owner execution without disclosure, and requires authentication on HTTP routes', async () => {
    const beforeBusiness = await businessSnapshot();
    const created = await service.createProposal(
      proposal({
        payload: { name: 'Secret Update Name' },
        summary: 'Update asset AST-000001 to Secret Update Name',
      }),
    );
    const beforeRow = await findPendingRow(created.id);

    const viewerService = await expectRejection(() =>
      service.confirm({
        userId: VIEWER_ID,
        conversationId: CONV_A_ID,
        pendingActionId: created.id,
        context: { actorRole: 'viewer' },
      }),
    );
    expect(viewerService).toBeInstanceOf(ForbiddenException);
    expect((viewerService as ForbiddenException).getResponse()).toEqual({
      code: 'NOT_AUTHORIZED',
      message: 'Not authorized',
    });

    const foreignConversation = await expectRejection(() =>
      service.confirm({
        userId: ADMIN_TWO_ID,
        conversationId: CONV_A_ID,
        pendingActionId: created.id,
      }),
    );
    expect(foreignConversation).toBeInstanceOf(NotFoundException);
    expect((foreignConversation as NotFoundException).getResponse()).toEqual({
      code: 'CONVERSATION_NOT_FOUND',
      message: 'Conversation not found',
    });

    const foreignPending = await expectRejection(() =>
      service.confirm({
        userId: ADMIN_TWO_ID,
        conversationId: CONV_B_ID,
        pendingActionId: created.id,
      }),
    );
    expect(foreignPending).toBeInstanceOf(NotFoundException);
    expect((foreignPending as NotFoundException).getResponse()).toEqual({
      code: 'PENDING_ACTION_NOT_FOUND',
      message: 'Pending action not found',
    });
    for (const error of [foreignConversation, foreignPending]) {
      const serialized = JSON.stringify(
        (error as NotFoundException).getResponse(),
      );
      expect(serialized).not.toContain('AST-000001');
      expect(serialized).not.toContain('Secret Update Name');
    }

    const adminCookie = await signIn('admin.one');
    const adminTwoCookie = await signIn('admin.two');
    const viewerCookie = await signIn('viewer.one');

    const unauthConfirm = await httpConfirm(CONV_A_ID, created.id).expect(401);
    expect(unauthConfirm.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
    const unauthCancel = await httpCancel(CONV_A_ID, created.id).expect(401);
    expect(unauthCancel.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });

    const viewerConfirm = await httpConfirm(
      CONV_A_ID,
      created.id,
      viewerCookie,
    ).expect(403);
    expect(viewerConfirm.body).toEqual({
      error: { code: 'NOT_AUTHORIZED', message: 'Not authorized' },
    });
    const viewerCancel = await httpCancel(
      CONV_A_ID,
      created.id,
      viewerCookie,
    ).expect(403);
    expect(viewerCancel.body).toEqual({
      error: { code: 'NOT_AUTHORIZED', message: 'Not authorized' },
    });

    const crossOwner = await httpConfirm(
      CONV_A_ID,
      created.id,
      adminTwoCookie,
    ).expect(404);
    expect(crossOwner.body).toEqual({
      error: {
        code: 'CONVERSATION_NOT_FOUND',
        message: 'Conversation not found',
      },
    });
    expect(JSON.stringify(crossOwner.body)).not.toContain('Secret Update Name');

    const crossPending = await httpConfirm(
      CONV_B_ID,
      created.id,
      adminTwoCookie,
    ).expect(404);
    expect(crossPending.body).toEqual({
      error: {
        code: 'PENDING_ACTION_NOT_FOUND',
        message: 'Pending action not found',
      },
    });

    expect(await findPendingRow(created.id)).toEqual(beforeRow);
    expect(await businessSnapshot()).toEqual(beforeBusiness);
    expect(actionLogEntries(created.id)).toHaveLength(0);

    const ownerConfirm = await httpConfirm(
      CONV_A_ID,
      created.id,
      adminCookie,
    ).expect(200);
    const ownerConfirmBody = ownerConfirm.body as {
      status?: unknown;
      result?: { entityId?: unknown };
    };
    expect(ownerConfirmBody.status).toBe('executed');
    expect(ownerConfirmBody.result?.entityId).toBe(ASSET_ID);
    expect(
      (
        await dataSource.query<Array<{ name: string }>>(
          `SELECT name FROM assets WHERE id = $1`,
          [ASSET_ID],
        )
      )[0]?.name,
    ).toBe('Secret Update Name');
    expect(actionLogEntries(created.id)).toHaveLength(1);

    const toCancel = await service.createProposal(
      proposal({
        payload: { name: 'Never Applied' },
        summary: 'Cancel this update',
      }),
    );
    const ownerCancel = await httpCancel(
      CONV_A_ID,
      toCancel.id,
      adminCookie,
    ).expect(200);
    const ownerCancelBody = ownerCancel.body as { status?: unknown };
    expect(ownerCancelBody.status).toBe('cancelled');
    expect(
      (
        await dataSource.query<Array<{ name: string }>>(
          `SELECT name FROM assets WHERE id = $1`,
          [ASSET_ID],
        )
      )[0]?.name,
    ).toBe('Secret Update Name');
    expect(actionLogEntries(toCancel.id)).toHaveLength(0);
  });

  it('keeps no business audit table', async () => {
    const tables = await dataSource.query<Array<{ table_name: string }>>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
    );
    const names = tables.map((row) => row.table_name);
    expect(names).toEqual(
      expect.arrayContaining([
        'users',
        'asset_categories',
        'assets',
        'assistant_conversations',
        'assistant_messages',
        'assistant_pending_actions',
        'assistant_memories',
      ]),
    );
    expect(names.filter((name) => /audit/i.test(name))).toEqual([]);
  });
});
