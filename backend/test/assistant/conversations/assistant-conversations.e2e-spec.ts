import 'reflect-metadata';

import { BadRequestException, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../../src/app.module';
import type { AppConfig } from '../../../src/config/configuration';
import { parseEnv } from '../../../src/config/env.validation';
import { configureApp } from '../../../src/main';
import { PasswordHasher } from '../../../src/modules/auth/password-hasher.service';
import { SignInThrottle } from '../../../src/modules/auth/sign-in-throttle';
import { AssistantMessageKind } from '../../../src/modules/assistant/entities/assistant-message.entity';
import {
  ASSISTANT_HOST_ADAPTER,
  type AssistantHostAdapter,
} from '../../../src/modules/assistant/opencode/assistant-host.adapter';
import { OpenCodeHostAdapter } from '../../../src/modules/assistant/opencode/opencode-host.adapter';
import { AssistantConversationsService } from '../../../src/modules/assistant/services/assistant-conversations.service';
import { AssistantMessagesService } from '../../../src/modules/assistant/services/assistant-messages.service';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from './helpers/conversations-test-database';

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ADMIN_ONE_ID = '0192f0c4-0000-7000-8000-000000000401';
const VIEWER_ONE_ID = '0192f0c4-0000-7000-8000-000000000403';

const CONV_A_OLD = '0192f0c4-0000-7000-8000-000000000501';
const CONV_A_NEW = '0192f0c4-0000-7000-8000-000000000502';
const CONV_A_MID = '0192f0c4-0000-7000-8000-000000000503';
const CONV_B = '0192f0c4-0000-7000-8000-000000000504';
const CONV_DELETE = '0192f0c4-0000-7000-8000-000000000505';
const CONV_TRANSCRIPT = '0192f0c4-0000-7000-8000-000000000506';
const CONV_RENAME = '0192f0c4-0000-7000-8000-000000000507';
const MISSING_CONVERSATION_ID = '0192f0c4-0000-7000-8000-0000000005ff';

const PENDING_ACTION_ID = '0192f0c4-0000-7000-8000-000000000601';

const UNAUTHORIZED_BODY = {
  error: {
    code: 'UNAUTHORIZED',
    message: 'Authentication required',
  },
};

const NOT_FOUND_BODY = {
  error: {
    code: 'CONVERSATION_NOT_FOUND',
    message: 'Conversation not found',
  },
};

interface ErrorDetail {
  field: string;
  code: string;
  message: string;
}

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: ErrorDetail[];
  };
}

interface ConversationBody {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface MessageBody {
  id: string;
  seq: number;
  kind: string;
  content: string;
  metadata: Record<string, unknown> | null;
  pendingActionId: string | null;
  createdAt: string;
}

interface ConversationRow {
  id: string;
  user_id: string;
  title: string;
  opencode_session_id: string | null;
  created_at: Date;
  updated_at: Date;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  seq: string;
  kind: string;
  content: string;
  metadata: Record<string, unknown> | null;
  pending_action_id: string | null;
  created_at: Date;
}

function stubHostAdapter(
  isConfigured: boolean,
  calls: string[],
): AssistantHostAdapter {
  return {
    isConfigured: () => isConfigured,
    start: () => {
      calls.push('start');
      return Promise.resolve();
    },
    createSession: () => {
      calls.push('createSession');
      return Promise.resolve({ sessionId: 'unused-session' });
    },
    rebuildSession: () => {
      calls.push('rebuildSession');
      return Promise.resolve({ sessionId: 'unused-session' });
    },
    prompt: () => {
      calls.push('prompt');
      return Promise.resolve();
    },
    subscribe: () => {
      calls.push('subscribe');
      return {
        async *[Symbol.asyncIterator](): AsyncIterator<never> {
          // No host events are needed for conversation API tests.
        },
      };
    },
    close: () => {
      calls.push('close');
      return Promise.resolve();
    },
  };
}

function configFor(logDir: string, configured: boolean): AppConfig {
  const base = parseEnv({ ...process.env, LOG_DIR: logDir });
  return {
    ...base,
    assistant: {
      ...base.assistant,
      model: 'opencode/configured-conversations-model',
      apiKey: configured ? 'conversations-test-config-key' : null,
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

async function createApp(
  config: AppConfig,
  adapter: AssistantHostAdapter,
): Promise<INestApplication<App>> {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(ConfigService)
    .useValue(configServiceFor(config))
    .overrideProvider(OpenCodeHostAdapter)
    .useValue(adapter)
    .overrideProvider(ASSISTANT_HOST_ADAPTER)
    .useValue(adapter)
    .compile();

  const app = moduleFixture.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

function headerValues(response: { headers: unknown }, name: string): string[] {
  const headers = response.headers as Record<string, unknown>;
  const raw = headers[name];
  if (Array.isArray(raw)) {
    const values: string[] = [];
    for (const entry of raw as unknown[]) {
      if (typeof entry === 'string') {
        values.push(entry);
      }
    }
    return values;
  }
  return typeof raw === 'string' ? [raw] : [];
}

function sessionCookie(response: { headers: unknown }): string {
  const header = headerValues(response, 'set-cookie').find((value) =>
    value.startsWith('gw_session='),
  );
  if (!header) {
    throw new Error('Expected a session cookie');
  }
  return header.split(';')[0];
}

function expectConversationShape(body: ConversationBody): void {
  expect(Object.keys(body).sort()).toEqual([
    'createdAt',
    'id',
    'title',
    'updatedAt',
  ]);
  expect(body.id).toMatch(UUID_PATTERN);
  expect(typeof body.title).toBe('string');
  expect(body.createdAt).toMatch(ISO_PATTERN);
  expect(body.updatedAt).toMatch(ISO_PATTERN);
}

function expectMessageShape(body: MessageBody): void {
  expect(Object.keys(body).sort()).toEqual([
    'content',
    'createdAt',
    'id',
    'kind',
    'metadata',
    'pendingActionId',
    'seq',
  ]);
  expect(body.id).toMatch(UUID_PATTERN);
  expect(typeof body.seq).toBe('number');
  expect(typeof body.content).toBe('string');
  expect(body.createdAt).toMatch(ISO_PATTERN);
}

function expectValidationError(
  body: ErrorEnvelope,
  field: string,
  code: string,
): void {
  expect(body.error.code).toBe('VALIDATION_FAILED');
  expect(body.error.message).toBe('Validation failed');
  expect(body.error.details).toEqual(
    expect.arrayContaining([expect.objectContaining({ field, code })]),
  );
}

describe('Assistant conversations and messages API (e2e)', () => {
  let logDir: string;
  let passwordHash: string;
  let configuredApp: INestApplication<App>;
  let unconfiguredApp: INestApplication<App>;
  let dataSource: DataSource;
  let conversationsService: AssistantConversationsService;
  let messagesService: AssistantMessagesService;
  let unconfiguredConversationsService: AssistantConversationsService;
  const configuredHostCalls: string[] = [];
  const unconfiguredHostCalls: string[] = [];

  async function seedAccount(
    id: string,
    name: string,
    username: string,
    role: 'system_admin' | 'viewer',
  ): Promise<void> {
    await dataSource.query(
      `INSERT INTO users (id, name, username, password_hash, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5::user_role, 'active'::account_status, now(), now())`,
      [id, name, username, passwordHash, role],
    );
  }

  async function seedAllAccounts(): Promise<void> {
    await seedAccount(ADMIN_ONE_ID, 'Admin One', 'admin.one', 'system_admin');
    await seedAccount(VIEWER_ONE_ID, 'Viewer One', 'viewer.one', 'viewer');
  }

  async function signIn(
    targetApp: INestApplication<App>,
    username: string,
  ): Promise<string> {
    const response = await request(targetApp.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('Origin', ORIGIN)
      .send({ username, password: PASSWORD })
      .expect(200);
    return sessionCookie(response);
  }

  async function seedConversation(input: {
    id: string;
    userId: string;
    title: string;
    createdAt: string;
    updatedAt: string;
  }): Promise<void> {
    await dataSource.query(
      `INSERT INTO "assistant_conversations"
         ("id", "user_id", "title", "opencode_session_id", "created_at", "updated_at")
       VALUES ($1, $2, $3, NULL, $4::timestamptz, $5::timestamptz)`,
      [input.id, input.userId, input.title, input.createdAt, input.updatedAt],
    );
  }

  async function seedPendingAction(
    id: string,
    conversationId: string,
    userId: string,
  ): Promise<void> {
    await dataSource.query(
      `INSERT INTO "assistant_pending_actions"
         ("id", "conversation_id", "user_id", "operation", "target_id", "payload", "summary", "status", "created_at", "updated_at")
       VALUES ($1, $2, $3, 'asset_update'::assistant_action_type, NULL, '{}'::jsonb, 'Update lighting asset', 'pending'::assistant_pending_action_status, now(), now())`,
      [id, conversationId, userId],
    );
  }

  async function countRows(
    sql: string,
    params: unknown[] = [],
  ): Promise<number> {
    const rows = await dataSource.query<Array<{ count: number }>>(sql, params);
    return rows[0]?.count ?? 0;
  }

  async function findConversationRow(
    id: string,
  ): Promise<ConversationRow | undefined> {
    const rows = await dataSource.query<ConversationRow[]>(
      `SELECT id, user_id, title, opencode_session_id, created_at, updated_at
       FROM "assistant_conversations" WHERE id = $1`,
      [id],
    );
    return rows[0];
  }

  async function findMessageRow(id: string): Promise<MessageRow | undefined> {
    const rows = await dataSource.query<MessageRow[]>(
      `SELECT id, conversation_id, seq, kind, content, metadata, pending_action_id, created_at
       FROM "assistant_messages" WHERE id = $1`,
      [id],
    );
    return rows[0];
  }

  beforeAll(async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);
    process.env.DATABASE_URL = testDatabaseUrl;

    logDir = mkdtempSync(
      join(tmpdir(), 'geowathiq-assistant-conversations-logs-'),
    );
    process.env.LOG_DIR = logDir;
    const config = configFor(logDir, true);

    configuredApp = await createApp(
      config,
      stubHostAdapter(true, configuredHostCalls),
    );
    unconfiguredApp = await createApp(
      configFor(logDir, false),
      stubHostAdapter(false, unconfiguredHostCalls),
    );
    dataSource = configuredApp.get(DataSource);
    if (!dataSource.isInitialized) {
      await dataSource.initialize();
    }
    conversationsService = configuredApp.get(AssistantConversationsService);
    messagesService = configuredApp.get(AssistantMessagesService);
    unconfiguredConversationsService = unconfiguredApp.get(
      AssistantConversationsService,
    );
    const passwordHasher = configuredApp.get(PasswordHasher);
    passwordHash = await passwordHasher.hash(PASSWORD);
  });

  afterAll(async () => {
    if (unconfiguredApp) {
      await unconfiguredApp.close();
    }
    if (configuredApp) {
      await configuredApp.close();
    }
    rmSync(logDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await dataSource.query('DELETE FROM assistant_messages');
    await dataSource.query('DELETE FROM assistant_pending_actions');
    await dataSource.query('DELETE FROM assistant_conversations');
    await dataSource.query('DELETE FROM assistant_memories');
    await dataSource.query('DELETE FROM assets');
    await dataSource.query('DELETE FROM asset_categories');
    await dataSource.query('DELETE FROM users');
    configuredApp.get(SignInThrottle).reset();
    unconfiguredApp.get(SignInThrottle).reset();
    configuredHostCalls.length = 0;
    unconfiguredHostCalls.length = 0;
  });

  describe('owner-scoped conversation list and read', () => {
    it("lists only the caller's conversations newest first for both roles", async () => {
      await seedAllAccounts();
      await seedConversation({
        id: CONV_A_OLD,
        userId: ADMIN_ONE_ID,
        title: 'Oldest admin chat',
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      });
      await seedConversation({
        id: CONV_A_MID,
        userId: ADMIN_ONE_ID,
        title: 'Middle admin chat',
        createdAt: '2026-12-01T09:00:00.000Z',
        updatedAt: '2026-12-02T08:00:00.000Z',
      });
      await seedConversation({
        id: CONV_A_NEW,
        userId: ADMIN_ONE_ID,
        title: 'Newest admin chat',
        createdAt: '2026-12-02T09:00:00.000Z',
        updatedAt: '2026-12-03T08:00:00.000Z',
      });
      await seedConversation({
        id: CONV_B,
        userId: VIEWER_ONE_ID,
        title: 'Viewer private chat',
        createdAt: '2026-12-04T08:00:00.000Z',
        updatedAt: '2026-12-04T08:00:00.000Z',
      });

      const adminCookie = await signIn(configuredApp, 'admin.one');
      const adminList = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/conversations')
        .set('Cookie', adminCookie)
        .expect(200);
      const adminBody = adminList.body as { items: ConversationBody[] };
      expect(Object.keys(adminBody)).toEqual(['items']);
      expect(adminBody.items.map((item) => item.id)).toEqual([
        CONV_A_NEW,
        CONV_A_MID,
        CONV_A_OLD,
      ]);
      expect(adminBody.items.map((item) => item.title)).toEqual([
        'Newest admin chat',
        'Middle admin chat',
        'Oldest admin chat',
      ]);
      for (const item of adminBody.items) {
        expectConversationShape(item);
      }
      expect(JSON.stringify(adminList.body)).not.toContain(CONV_B);
      expect(JSON.stringify(adminList.body)).not.toContain(
        'Viewer private chat',
      );

      const viewerCookie = await signIn(configuredApp, 'viewer.one');
      const viewerList = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/conversations')
        .set('Cookie', viewerCookie)
        .expect(200);
      const viewerBody = viewerList.body as { items: ConversationBody[] };
      expect(viewerBody.items.map((item) => item.id)).toEqual([CONV_B]);
      expect(JSON.stringify(viewerList.body)).not.toContain(CONV_A_NEW);

      const ownDetail = await request(configuredApp.getHttpServer())
        .get(`/api/v1/assistant/conversations/${CONV_A_NEW}`)
        .set('Cookie', adminCookie)
        .expect(200);
      expect(ownDetail.body).toEqual(adminBody.items[0]);
      expect(configuredHostCalls).toEqual([]);
    });
  });

  describe('rename validation', () => {
    it('rejects empty, whitespace-only, and 101-character titles and accepts 1-100 characters', async () => {
      await seedAllAccounts();
      const oldTime = '2020-01-01T00:00:00.000Z';
      await seedConversation({
        id: CONV_RENAME,
        userId: ADMIN_ONE_ID,
        title: 'Original title',
        createdAt: oldTime,
        updatedAt: oldTime,
      });
      const cookie = await signIn(configuredApp, 'admin.one');
      const server = configuredApp.getHttpServer();

      const rejected: Array<[Record<string, unknown>, string]> = [
        [{ title: '' }, 'TITLE_REQUIRED'],
        [{ title: '   \t\n ' }, 'TITLE_REQUIRED'],
        [{}, 'TITLE_REQUIRED'],
        [{ title: 'a'.repeat(101) }, 'TITLE_LENGTH'],
      ];
      for (const [payload, code] of rejected) {
        const response = await request(server)
          .patch(`/api/v1/assistant/conversations/${CONV_RENAME}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(payload)
          .expect(400);
        expectValidationError(response.body as ErrorEnvelope, 'title', code);
      }

      const unchanged = await findConversationRow(CONV_RENAME);
      expect(unchanged?.title).toBe('Original title');
      expect(new Date(unchanged?.updated_at ?? 0).toISOString()).toBe(oldTime);

      const oneChar = await request(server)
        .patch(`/api/v1/assistant/conversations/${CONV_RENAME}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ title: '  A  ' })
        .expect(200);
      const oneBody = oneChar.body as ConversationBody;
      expectConversationShape(oneBody);
      expect(oneBody.title).toBe('A');
      expect(new Date(oneBody.updatedAt).getTime()).toBeGreaterThan(
        new Date(oldTime).getTime(),
      );
      expect((await findConversationRow(CONV_RENAME))?.title).toBe('A');

      const hundredChars = 'b'.repeat(100);
      const hundred = await request(server)
        .patch(`/api/v1/assistant/conversations/${CONV_RENAME}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ title: hundredChars })
        .expect(200);
      expect((hundred.body as ConversationBody).title).toBe(hundredChars);
      expect((await findConversationRow(CONV_RENAME))?.title).toBe(
        hundredChars,
      );
      expect(configuredHostCalls).toEqual([]);
    });
  });

  describe('delete removes conversation, messages, and pending actions', () => {
    it('permanently deletes the owned conversation tree and returns not-found afterwards', async () => {
      await seedAllAccounts();
      await seedConversation({
        id: CONV_DELETE,
        userId: ADMIN_ONE_ID,
        title: 'Delete me',
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      });
      await seedPendingAction(PENDING_ACTION_ID, CONV_DELETE, ADMIN_ONE_ID);
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_DELETE, {
        kind: AssistantMessageKind.UserMessage,
        content: 'Delete this chat',
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_DELETE, {
        kind: AssistantMessageKind.Proposal,
        content: 'Update lighting asset',
        pendingActionId: PENDING_ACTION_ID,
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_DELETE, {
        kind: AssistantMessageKind.Result,
        content: 'Updated lighting asset',
        pendingActionId: PENDING_ACTION_ID,
      });

      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_conversations WHERE id = $1`,
          [CONV_DELETE],
        ),
      ).toBe(1);
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_messages WHERE conversation_id = $1`,
          [CONV_DELETE],
        ),
      ).toBe(3);
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_pending_actions WHERE conversation_id = $1`,
          [CONV_DELETE],
        ),
      ).toBe(1);

      const cookie = await signIn(configuredApp, 'admin.one');
      const server = configuredApp.getHttpServer();
      const deleted = await request(server)
        .delete(`/api/v1/assistant/conversations/${CONV_DELETE}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);
      expect(deleted.text).toBe('');

      expect(await findConversationRow(CONV_DELETE)).toBeUndefined();
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_messages WHERE conversation_id = $1`,
          [CONV_DELETE],
        ),
      ).toBe(0);
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_pending_actions WHERE conversation_id = $1`,
          [CONV_DELETE],
        ),
      ).toBe(0);

      const laterGet = await request(server)
        .get(`/api/v1/assistant/conversations/${CONV_DELETE}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(laterGet.body).toEqual(NOT_FOUND_BODY);

      const laterMessages = await request(server)
        .get(`/api/v1/assistant/conversations/${CONV_DELETE}/messages`)
        .set('Cookie', cookie)
        .expect(404);
      expect(laterMessages.body).toEqual(NOT_FOUND_BODY);

      const laterRename = await request(server)
        .patch(`/api/v1/assistant/conversations/${CONV_DELETE}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ title: 'Rename after delete' })
        .expect(404);
      expect(laterRename.body).toEqual(NOT_FOUND_BODY);

      const laterDelete = await request(server)
        .delete(`/api/v1/assistant/conversations/${CONV_DELETE}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect(laterDelete.body).toEqual(NOT_FOUND_BODY);
      expect(configuredHostCalls).toEqual([]);
    });
  });

  describe('non-disclosing ownership checks', () => {
    it('returns the same not-found envelope for a foreign conversation id and changes nothing', async () => {
      await seedAllAccounts();
      await seedConversation({
        id: CONV_B,
        userId: VIEWER_ONE_ID,
        title: 'Viewer private title',
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      });
      await seedPendingAction(PENDING_ACTION_ID, CONV_B, VIEWER_ONE_ID);
      await messagesService.appendEvent(VIEWER_ONE_ID, CONV_B, {
        kind: AssistantMessageKind.UserMessage,
        content: 'Viewer private message',
      });
      await messagesService.appendEvent(VIEWER_ONE_ID, CONV_B, {
        kind: AssistantMessageKind.Proposal,
        content: 'Viewer private proposal',
        pendingActionId: PENDING_ACTION_ID,
      });
      const beforeConversation = await findConversationRow(CONV_B);

      const cookie = await signIn(configuredApp, 'admin.one');
      const server = configuredApp.getHttpServer();

      const getForeign = await request(server)
        .get(`/api/v1/assistant/conversations/${CONV_B}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(getForeign.body).toEqual(NOT_FOUND_BODY);

      const messagesForeign = await request(server)
        .get(`/api/v1/assistant/conversations/${CONV_B}/messages`)
        .set('Cookie', cookie)
        .expect(404);
      expect(messagesForeign.body).toEqual(NOT_FOUND_BODY);

      const renameForeign = await request(server)
        .patch(`/api/v1/assistant/conversations/${CONV_B}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ title: 'Hijacked title' })
        .expect(404);
      expect(renameForeign.body).toEqual(NOT_FOUND_BODY);

      const deleteForeign = await request(server)
        .delete(`/api/v1/assistant/conversations/${CONV_B}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect(deleteForeign.body).toEqual(NOT_FOUND_BODY);

      for (const response of [
        getForeign,
        messagesForeign,
        renameForeign,
        deleteForeign,
      ]) {
        const serialized = JSON.stringify(response.body);
        expect(serialized).not.toContain('Viewer private title');
        expect(serialized).not.toContain('Viewer private message');
        expect(serialized).not.toContain('Viewer private proposal');
        expect(response.body as ErrorEnvelope).not.toHaveProperty(
          'error.details',
        );
      }

      const afterConversation = await findConversationRow(CONV_B);
      expect(afterConversation).toEqual(beforeConversation);
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_messages WHERE conversation_id = $1`,
          [CONV_B],
        ),
      ).toBe(2);
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_pending_actions WHERE conversation_id = $1`,
          [CONV_B],
        ),
      ).toBe(1);
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_conversations WHERE user_id = $1`,
          [ADMIN_ONE_ID],
        ),
      ).toBe(0);
    });

    it('returns the same not-found envelope for a missing conversation id on every operation', async () => {
      await seedAllAccounts();
      const cookie = await signIn(configuredApp, 'admin.one');
      const server = configuredApp.getHttpServer();

      const getMissing = await request(server)
        .get(`/api/v1/assistant/conversations/${MISSING_CONVERSATION_ID}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(getMissing.body).toEqual(NOT_FOUND_BODY);

      const messagesMissing = await request(server)
        .get(
          `/api/v1/assistant/conversations/${MISSING_CONVERSATION_ID}/messages`,
        )
        .set('Cookie', cookie)
        .expect(404);
      expect(messagesMissing.body).toEqual(NOT_FOUND_BODY);

      const renameMissing = await request(server)
        .patch(`/api/v1/assistant/conversations/${MISSING_CONVERSATION_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ title: 'No conversation' })
        .expect(404);
      expect(renameMissing.body).toEqual(NOT_FOUND_BODY);

      const deleteMissing = await request(server)
        .delete(`/api/v1/assistant/conversations/${MISSING_CONVERSATION_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect(deleteMissing.body).toEqual(NOT_FOUND_BODY);
    });
  });

  describe('authentication and route validation', () => {
    it('returns 401 UNAUTHORIZED for unauthenticated calls to every conversation endpoint without touching data', async () => {
      await seedAllAccounts();
      await seedConversation({
        id: CONV_A_NEW,
        userId: ADMIN_ONE_ID,
        title: 'Protected chat',
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_A_NEW, {
        kind: AssistantMessageKind.UserMessage,
        content: 'Protected message',
      });
      const before = await findConversationRow(CONV_A_NEW);
      const server = configuredApp.getHttpServer();

      const responses = [
        await request(server)
          .get('/api/v1/assistant/conversations')
          .expect(401),
        await request(server)
          .get(`/api/v1/assistant/conversations/${CONV_A_NEW}`)
          .expect(401),
        await request(server)
          .get(`/api/v1/assistant/conversations/${CONV_A_NEW}/messages`)
          .expect(401),
        await request(server)
          .patch(`/api/v1/assistant/conversations/${CONV_A_NEW}`)
          .set('Origin', ORIGIN)
          .send({ title: 'Unauthenticated rename' })
          .expect(401),
        await request(server)
          .delete(`/api/v1/assistant/conversations/${CONV_A_NEW}`)
          .set('Origin', ORIGIN)
          .expect(401),
      ];
      for (const response of responses) {
        expect(response.body).toEqual(UNAUTHORIZED_BODY);
      }

      expect(await findConversationRow(CONV_A_NEW)).toEqual(before);
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_messages WHERE conversation_id = $1`,
          [CONV_A_NEW],
        ),
      ).toBe(1);
    });

    it('rejects an invalid conversation UUID with the validation error envelope', async () => {
      await seedAllAccounts();
      const cookie = await signIn(configuredApp, 'admin.one');
      const server = configuredApp.getHttpServer();

      const getResponse = await request(server)
        .get('/api/v1/assistant/conversations/not-a-uuid')
        .set('Cookie', cookie)
        .expect(400);
      expectValidationError(
        getResponse.body as ErrorEnvelope,
        'conversationId',
        'CONVERSATION_ID_INVALID',
      );

      const messagesResponse = await request(server)
        .get('/api/v1/assistant/conversations/not-a-uuid/messages')
        .set('Cookie', cookie)
        .expect(400);
      expectValidationError(
        messagesResponse.body as ErrorEnvelope,
        'conversationId',
        'CONVERSATION_ID_INVALID',
      );

      const renameResponse = await request(server)
        .patch('/api/v1/assistant/conversations/not-a-uuid')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ title: 'Valid title' })
        .expect(400);
      expectValidationError(
        renameResponse.body as ErrorEnvelope,
        'conversationId',
        'CONVERSATION_ID_INVALID',
      );

      const deleteResponse = await request(server)
        .delete('/api/v1/assistant/conversations/not-a-uuid')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(400);
      expectValidationError(
        deleteResponse.body as ErrorEnvelope,
        'conversationId',
        'CONVERSATION_ID_INVALID',
      );
    });
  });

  describe('createWithFirstMessage atomic helper', () => {
    it('inserts one conversation with a trimmed derived title and one user_message without calling the model', async () => {
      await seedAllAccounts();

      const created = await conversationsService.createWithFirstMessage(
        ADMIN_ONE_ID,
        '   Show lighting assets in Riyadh   ',
      );
      expect(created.conversationId).toMatch(UUID_PATTERN);
      expect(created.messageId).toMatch(UUID_PATTERN);

      const conversations = await dataSource.query<ConversationRow[]>(
        `SELECT id, user_id, title, opencode_session_id, created_at, updated_at
         FROM "assistant_conversations"`,
      );
      expect(conversations).toHaveLength(1);
      const conversation = conversations[0];
      expect(conversation.id).toBe(created.conversationId);
      expect(conversation.user_id).toBe(ADMIN_ONE_ID);
      expect(conversation.title).toBe('Show lighting assets in Riyadh');
      expect(conversation.title.length).toBeGreaterThan(0);
      expect(conversation.title.length).toBeLessThanOrEqual(100);
      expect(conversation.opencode_session_id).toBeNull();

      const messages = await dataSource.query<MessageRow[]>(
        `SELECT id, conversation_id, seq, kind, content, metadata, pending_action_id, created_at
         FROM "assistant_messages"`,
      );
      expect(messages).toHaveLength(1);
      const message = messages[0];
      expect(message.id).toBe(created.messageId);
      expect(message.conversation_id).toBe(created.conversationId);
      expect(message.kind).toBe(AssistantMessageKind.UserMessage);
      expect(message.content).toBe('Show lighting assets in Riyadh');
      expect(message.metadata).toBeNull();
      expect(message.pending_action_id).toBeNull();

      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_pending_actions`,
        ),
      ).toBe(0);
      expect(configuredHostCalls).toEqual([]);
    });

    it('truncates the derived title to 100 code points and stores trimmed user text', async () => {
      await seedAllAccounts();
      const longText = `  ${'a'.repeat(90)}${'😀'.repeat(15)}  `;
      const expectedTitle = `${'a'.repeat(90)}${'😀'.repeat(10)}`;

      const created = await conversationsService.createWithFirstMessage(
        ADMIN_ONE_ID,
        longText,
      );

      const conversation = await findConversationRow(created.conversationId);
      expect(conversation?.title).toBe(expectedTitle);
      expect(Array.from(conversation?.title ?? '').length).toBe(100);

      const message = await findMessageRow(created.messageId);
      expect(message?.content).toBe(longText.trim());
      expect(message?.kind).toBe(AssistantMessageKind.UserMessage);
      expect(configuredHostCalls).toEqual([]);
    });

    it('rejects empty or whitespace-only first message text before creating any row', async () => {
      await seedAllAccounts();

      let caught: unknown;
      try {
        await conversationsService.createWithFirstMessage(
          ADMIN_ONE_ID,
          '   \n\t ',
        );
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(BadRequestException);
      const exception = caught as BadRequestException;
      expect(exception.getStatus()).toBe(400);
      expect(exception.getResponse()).toEqual({
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details: [
          {
            field: 'message',
            code: 'MESSAGE_REQUIRED',
            message: 'Message is required',
          },
        ],
      });
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_conversations`,
        ),
      ).toBe(0);
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_messages`,
        ),
      ).toBe(0);
    });

    it('rolls back both the conversation and the message when the message insert fails', async () => {
      await seedAllAccounts();
      await dataSource.query(
        `CREATE OR REPLACE FUNCTION fail_assistant_message_insert() RETURNS trigger AS $$
         BEGIN
           RAISE EXCEPTION 'forced message insert failure';
         END;
         $$ LANGUAGE plpgsql`,
      );
      await dataSource.query(
        `CREATE TRIGGER trg_fail_assistant_message_insert
         BEFORE INSERT ON "assistant_messages"
         FOR EACH ROW EXECUTE FUNCTION fail_assistant_message_insert()`,
      );

      let failure: unknown;
      try {
        await conversationsService.createWithFirstMessage(
          ADMIN_ONE_ID,
          'This must roll back completely',
        );
      } catch (error) {
        failure = error;
      } finally {
        await dataSource.query(
          `DROP TRIGGER IF EXISTS trg_fail_assistant_message_insert ON "assistant_messages"`,
        );
        await dataSource.query(
          `DROP FUNCTION IF EXISTS fail_assistant_message_insert()`,
        );
      }

      expect(failure).toBeDefined();
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_conversations`,
        ),
      ).toBe(0);
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_messages`,
        ),
      ).toBe(0);
      expect(configuredHostCalls).toEqual([]);
    });
  });

  describe('messages list and append helpers', () => {
    it('returns the transcript in ascending seq order with all kinds, metadata, and pending-action links', async () => {
      await seedAllAccounts();
      const oldTime = '2020-01-01T00:00:00.000Z';
      await seedConversation({
        id: CONV_TRANSCRIPT,
        userId: ADMIN_ONE_ID,
        title: 'Transcript chat',
        createdAt: oldTime,
        updatedAt: oldTime,
      });
      await seedPendingAction(PENDING_ACTION_ID, CONV_TRANSCRIPT, ADMIN_ONE_ID);

      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_TRANSCRIPT, {
        kind: AssistantMessageKind.UserMessage,
        content: 'Update the lighting asset',
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_TRANSCRIPT, {
        kind: AssistantMessageKind.AssistantMessage,
        content: 'I can propose that update.',
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_TRANSCRIPT, {
        kind: AssistantMessageKind.Proposal,
        content: 'Update lighting asset',
        pendingActionId: PENDING_ACTION_ID,
        metadata: {
          operation: 'asset_update',
          note: 'password=ProposalSecret42',
          nested: [{ token: 'Bearer ProposalToken98765' }],
        },
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_TRANSCRIPT, {
        kind: AssistantMessageKind.Confirmation,
        content: 'Confirmed by user',
        pendingActionId: PENDING_ACTION_ID,
        metadata: { decision: 'confirm' },
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_TRANSCRIPT, {
        kind: AssistantMessageKind.Cancellation,
        content: 'Cancelled by user',
        pendingActionId: PENDING_ACTION_ID,
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_TRANSCRIPT, {
        kind: AssistantMessageKind.Result,
        content: 'Asset AST-000001 updated',
        pendingActionId: PENDING_ACTION_ID,
        metadata: { assetNumber: 'AST-000001' },
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_TRANSCRIPT, {
        kind: AssistantMessageKind.Error,
        content: 'The assistant is currently unavailable.',
        metadata: { code: 'ASSISTANT_UNAVAILABLE' },
      });

      const updatedConversation = await findConversationRow(CONV_TRANSCRIPT);
      expect(
        new Date(updatedConversation?.updated_at ?? 0).getTime(),
      ).toBeGreaterThan(new Date(oldTime).getTime());

      const cookie = await signIn(configuredApp, 'admin.one');
      const response = await request(configuredApp.getHttpServer())
        .get(`/api/v1/assistant/conversations/${CONV_TRANSCRIPT}/messages`)
        .set('Cookie', cookie)
        .expect(200);
      const body = response.body as { items: MessageBody[] };
      expect(Object.keys(body)).toEqual(['items']);
      expect(body.items).toHaveLength(7);
      expect(body.items.map((item) => item.kind)).toEqual([
        AssistantMessageKind.UserMessage,
        AssistantMessageKind.AssistantMessage,
        AssistantMessageKind.Proposal,
        AssistantMessageKind.Confirmation,
        AssistantMessageKind.Cancellation,
        AssistantMessageKind.Result,
        AssistantMessageKind.Error,
      ]);
      for (const item of body.items) {
        expectMessageShape(item);
      }
      for (let index = 1; index < body.items.length; index += 1) {
        expect(body.items[index].seq).toBeGreaterThan(
          body.items[index - 1].seq,
        );
      }

      const byKind = new Map(body.items.map((item) => [item.kind, item]));
      expect(
        byKind.get(AssistantMessageKind.UserMessage)?.pendingActionId,
      ).toBeNull();
      expect(
        byKind.get(AssistantMessageKind.AssistantMessage)?.pendingActionId,
      ).toBeNull();
      expect(
        byKind.get(AssistantMessageKind.Error)?.pendingActionId,
      ).toBeNull();
      for (const kind of [
        AssistantMessageKind.Proposal,
        AssistantMessageKind.Confirmation,
        AssistantMessageKind.Cancellation,
        AssistantMessageKind.Result,
      ]) {
        expect(byKind.get(kind)?.pendingActionId).toBe(PENDING_ACTION_ID);
      }

      const proposal = byKind.get(AssistantMessageKind.Proposal)!;
      expect(proposal.content).toBe('Update lighting asset');
      expect(proposal.metadata).toEqual({
        operation: 'asset_update',
        note: 'password=[REDACTED]',
        nested: [{ token: 'Bearer [REDACTED]' }],
      });
      expect(JSON.stringify(body)).not.toContain('ProposalSecret42');
      expect(JSON.stringify(body)).not.toContain('ProposalToken98765');

      expect(byKind.get(AssistantMessageKind.Result)?.metadata).toEqual({
        assetNumber: 'AST-000001',
      });
      expect(byKind.get(AssistantMessageKind.Error)?.metadata).toEqual({
        code: 'ASSISTANT_UNAVAILABLE',
      });
      expect(configuredHostCalls).toEqual([]);
    });

    it('rejects appending to a foreign conversation without creating a message', async () => {
      await seedAllAccounts();
      await seedConversation({
        id: CONV_B,
        userId: VIEWER_ONE_ID,
        title: 'Viewer chat',
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      });

      await expect(
        messagesService.appendEvent(ADMIN_ONE_ID, CONV_B, {
          kind: AssistantMessageKind.AssistantMessage,
          content: 'Should not be stored',
        }),
      ).rejects.toMatchObject({
        response: {
          code: 'CONVERSATION_NOT_FOUND',
          message: 'Conversation not found',
        },
      });
      expect(
        await countRows(
          `SELECT count(*)::int AS count FROM assistant_messages WHERE conversation_id = $1`,
          [CONV_B],
        ),
      ).toBe(0);
    });
  });

  describe('unconfigured assistant', () => {
    it('keeps list, read, rename, delete, messages, and creation working without calling the model', async () => {
      await seedAllAccounts();
      await seedConversation({
        id: CONV_A_NEW,
        userId: ADMIN_ONE_ID,
        title: 'Existing chat while unconfigured',
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      });
      await messagesService.appendEvent(ADMIN_ONE_ID, CONV_A_NEW, {
        kind: AssistantMessageKind.UserMessage,
        content: 'Existing message',
      });

      const cookie = await signIn(unconfiguredApp, 'admin.one');
      const server = unconfiguredApp.getHttpServer();

      const list = await request(server)
        .get('/api/v1/assistant/conversations')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (list.body as { items: ConversationBody[] }).items.map(
          (item) => item.id,
        ),
      ).toEqual([CONV_A_NEW]);

      const detail = await request(server)
        .get(`/api/v1/assistant/conversations/${CONV_A_NEW}`)
        .set('Cookie', cookie)
        .expect(200);
      expect((detail.body as ConversationBody).title).toBe(
        'Existing chat while unconfigured',
      );

      const messages = await request(server)
        .get(`/api/v1/assistant/conversations/${CONV_A_NEW}/messages`)
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (messages.body as { items: MessageBody[] }).items.map(
          (item) => item.content,
        ),
      ).toEqual(['Existing message']);

      const created =
        await unconfiguredConversationsService.createWithFirstMessage(
          ADMIN_ONE_ID,
          '  New chat while unconfigured  ',
        );
      const createdRow = await findConversationRow(created.conversationId);
      expect(createdRow?.title).toBe('New chat while unconfigured');
      expect((await findMessageRow(created.messageId))?.content).toBe(
        'New chat while unconfigured',
      );

      const renamed = await request(server)
        .patch(`/api/v1/assistant/conversations/${CONV_A_NEW}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ title: 'Renamed while unconfigured' })
        .expect(200);
      expect((renamed.body as ConversationBody).title).toBe(
        'Renamed while unconfigured',
      );

      await request(server)
        .delete(`/api/v1/assistant/conversations/${CONV_A_NEW}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);
      expect(await findConversationRow(CONV_A_NEW)).toBeUndefined();
      expect(unconfiguredHostCalls).toEqual([]);
      expect(configuredHostCalls).toEqual([]);
    });
  });

  describe('OpenAPI documentation', () => {
    it('documents the conversation JSON routes and the SSE POST routes', async () => {
      const response = await request(configuredApp.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      const document = response.body as {
        paths: Record<string, Record<string, unknown>>;
        components?: {
          schemas?: Record<string, Record<string, unknown>>;
        };
      };

      const collection = document.paths['/api/v1/assistant/conversations'];
      expect(collection).toBeDefined();
      expect(collection).toHaveProperty('get');
      expect(collection).toHaveProperty('post');
      expect(
        (
          collection?.post as {
            responses?: Record<string, { content?: Record<string, unknown> }>;
          }
        ).responses?.['200']?.content,
      ).toHaveProperty('text/event-stream');

      const item =
        document.paths['/api/v1/assistant/conversations/{conversationId}'];
      expect(item).toBeDefined();
      expect(item).toHaveProperty('get');
      expect(item).toHaveProperty('patch');
      expect(item).toHaveProperty('delete');

      const messages =
        document.paths[
          '/api/v1/assistant/conversations/{conversationId}/messages'
        ];
      expect(messages).toBeDefined();
      expect(messages).toHaveProperty('get');
      expect(messages).toHaveProperty('post');

      const schemas = document.components?.schemas ?? {};
      expect(schemas).toHaveProperty('AssistantConversationResponseDto');
      expect(schemas).toHaveProperty('AssistantConversationListResponseDto');
      expect(schemas).toHaveProperty('AssistantMessageResponseDto');
      expect(schemas).toHaveProperty('AssistantMessageListResponseDto');
      expect(schemas).toHaveProperty('RenameAssistantConversationDto');
      const conversationSchema = schemas.AssistantConversationResponseDto as {
        properties?: Record<string, unknown>;
      };
      expect(Object.keys(conversationSchema.properties ?? {})).toEqual(
        expect.arrayContaining(['id', 'title', 'createdAt', 'updatedAt']),
      );
      const messageSchema = schemas.AssistantMessageResponseDto as {
        properties?: Record<string, unknown>;
      };
      expect(Object.keys(messageSchema.properties ?? {})).toEqual(
        expect.arrayContaining([
          'id',
          'seq',
          'kind',
          'content',
          'metadata',
          'pendingActionId',
          'createdAt',
        ]),
      );
    });
  });
});
