import 'reflect-metadata';

import { BadRequestException, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../../src/app.module';
import { parseEnv } from '../../../src/config/env.validation';
import type { AppConfig } from '../../../src/config/configuration';
import { configureApp } from '../../../src/main';
import { PasswordHasher } from '../../../src/modules/auth/password-hasher.service';
import { SignInThrottle } from '../../../src/modules/auth/sign-in-throttle';
import { AssistantConversation } from '../../../src/modules/assistant/entities/assistant-conversation.entity';
import {
  AssistantMessage,
  AssistantMessageKind,
} from '../../../src/modules/assistant/entities/assistant-message.entity';
import {
  ASSISTANT_HOST_ADAPTER,
  type AssistantHostAdapter,
  type AssistantToolContext,
} from '../../../src/modules/assistant/groq/assistant-host.adapter';
import { GroqHostAdapter } from '../../../src/modules/assistant/groq/groq-host.adapter';
import {
  AssistantMemoryService,
  EMPTY_ASSISTANT_MEMORY,
} from '../../../src/modules/assistant/services/assistant-memory.service';
import { createAssistantMemoryToolHandlers } from '../../../src/modules/assistant/tools/assistant-memory.tools';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from './helpers/memory-test-database';

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const ADMIN_ONE_ID = '0192f0c4-0000-7000-8000-000000000401';
const ADMIN_TWO_ID = '0192f0c4-0000-7000-8000-000000000402';
const VIEWER_ONE_ID = '0192f0c4-0000-7000-8000-000000000403';
const VIEWER_TWO_ID = '0192f0c4-0000-7000-8000-000000000404';

const UNAUTHORIZED_BODY = {
  error: {
    code: 'UNAUTHORIZED',
    message: 'Authentication required',
  },
};

const UNAVAILABLE_BODY = {
  error: {
    code: 'ASSISTANT_UNAVAILABLE',
    message: 'The assistant is currently unavailable. No action was executed.',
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

interface MemoryBody {
  summary: string;
  updatedAt: string | null;
}

interface SeedAccountInput {
  id: string;
  name: string;
  username: string;
  role: 'system_admin' | 'viewer';
  status?: 'active' | 'inactive';
}

interface MemoryRow {
  user_id: string;
  summary: string;
  created_at: Date;
  updated_at: Date;
}

function stubHostAdapter(isConfigured: boolean): AssistantHostAdapter {
  return {
    isConfigured: () => isConfigured,
    start: () => Promise.resolve(),
    createSession: () => Promise.resolve({ sessionId: 'unused-session' }),
    rebuildSession: () => Promise.resolve({ sessionId: 'unused-session' }),
    prompt: () => Promise.resolve(),
    subscribe: () => ({
      async *[Symbol.asyncIterator](): AsyncIterator<never> {
        // No host events are needed for memory API tests.
      },
    }),
    close: () => Promise.resolve(),
  };
}

function configFor(logDir: string, configured: boolean): AppConfig {
  const base = parseEnv({ ...process.env, LOG_DIR: logDir });
  return {
    ...base,
    assistant: {
      ...base.assistant,
      model: 'openai/configured-memory-model',
      groqApiKey: configured ? 'memory-test-config-key' : null,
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
    .overrideProvider(GroqHostAdapter)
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

function readLogLines(logDir: string): Record<string, unknown>[] {
  let names: string[];
  try {
    names = readdirSync(logDir).filter((name) => name.endsWith('.log'));
  } catch {
    return [];
  }

  const lines: Record<string, unknown>[] = [];
  for (const name of names) {
    const content = readFileSync(join(logDir, name), 'utf8');
    for (const rawLine of content.split('\n')) {
      if (rawLine.trim().length > 0) {
        lines.push(JSON.parse(rawLine) as Record<string, unknown>);
      }
    }
  }
  return lines;
}

function expectMemoryShape(body: MemoryBody): void {
  expect(Object.keys(body).sort()).toEqual(['summary', 'updatedAt']);
  expect(typeof body.summary).toBe('string');
  if (body.updatedAt !== null) {
    expect(body.updatedAt).toMatch(ISO_PATTERN);
  }
}

describe('Assistant memory API (e2e)', () => {
  let logDir: string;
  let passwordHash: string;
  let configuredConfig: AppConfig;
  let configuredApp: INestApplication<App>;
  let unconfiguredApp: INestApplication<App> | undefined;
  let dataSource: DataSource;
  let memoryService: AssistantMemoryService;

  async function seedAccount(input: SeedAccountInput): Promise<void> {
    await dataSource.query(
      `INSERT INTO users (id, name, username, password_hash, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5::user_role, $6::account_status, now(), now())`,
      [
        input.id,
        input.name,
        input.username,
        passwordHash,
        input.role,
        input.status ?? 'active',
      ],
    );
  }

  async function seedAllAccounts(): Promise<void> {
    await seedAccount({
      id: ADMIN_ONE_ID,
      name: 'Admin One',
      username: 'admin.one',
      role: 'system_admin',
    });
    await seedAccount({
      id: ADMIN_TWO_ID,
      name: 'Admin Two',
      username: 'admin.two',
      role: 'system_admin',
    });
    await seedAccount({
      id: VIEWER_ONE_ID,
      name: 'Viewer One',
      username: 'viewer.one',
      role: 'viewer',
    });
    await seedAccount({
      id: VIEWER_TWO_ID,
      name: 'Viewer Two',
      username: 'viewer.two',
      role: 'viewer',
    });
  }

  async function signIn(
    targetApp: INestApplication<App>,
    username: string,
    password = PASSWORD,
  ): Promise<string> {
    const response = await request(targetApp.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('Origin', ORIGIN)
      .send({ username, password })
      .expect(200);
    return sessionCookie(response);
  }

  async function countMemoryRows(): Promise<number> {
    const rows = await dataSource.query<Array<{ count: number }>>(
      `SELECT count(*)::int AS count FROM assistant_memories`,
    );
    return rows[0]?.count ?? 0;
  }

  async function findMemoryRow(userId: string): Promise<MemoryRow | undefined> {
    const rows = await dataSource.query<MemoryRow[]>(
      `SELECT user_id, summary, created_at, updated_at
       FROM assistant_memories
       WHERE user_id = $1`,
      [userId],
    );
    return rows[0];
  }

  async function seedConversationAndMessage(userId: string): Promise<{
    conversation: AssistantConversation;
    message: AssistantMessage;
  }> {
    const conversationRepository = dataSource.getRepository(
      AssistantConversation,
    );
    const conversation = conversationRepository.create({
      userId,
      title: 'Existing chat',
      opencodeSessionId: null,
    });
    await conversationRepository.save(conversation);

    const messageRepository = dataSource.getRepository(AssistantMessage);
    const message = messageRepository.create({
      conversationId: conversation.id,
      kind: AssistantMessageKind.UserMessage,
      content: 'Remember this preference',
      metadata: null,
      pendingActionId: null,
    });
    await messageRepository.save(message);
    return { conversation, message };
  }

  beforeAll(async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);
    process.env.DATABASE_URL = testDatabaseUrl;

    logDir = mkdtempSync(join(tmpdir(), 'geowathiq-assistant-memory-logs-'));
    process.env.LOG_DIR = logDir;
    configuredConfig = configFor(logDir, true);

    configuredApp = await createApp(configuredConfig, stubHostAdapter(true));
    dataSource = configuredApp.get(DataSource);
    if (!dataSource.isInitialized) {
      await dataSource.initialize();
    }
    memoryService = configuredApp.get(AssistantMemoryService);
    const passwordHasher = configuredApp.get(PasswordHasher);
    passwordHash = await passwordHasher.hash(PASSWORD);
  });

  afterAll(async () => {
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
    unconfiguredApp?.get(SignInThrottle).reset();
  });

  describe('owner-scoped memory read and clear', () => {
    it('returns the empty state for a new user without creating a row', async () => {
      await seedAccount({
        id: VIEWER_ONE_ID,
        name: 'Viewer One',
        username: 'viewer.one',
        role: 'viewer',
      });
      const cookie = await signIn(configuredApp, 'viewer.one');

      const response = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', cookie)
        .expect(200);

      expectMemoryShape(response.body as MemoryBody);
      expect(response.body).toEqual(EMPTY_ASSISTANT_MEMORY);
      expect(await countMemoryRows()).toBe(0);
      expect(await memoryService.getPromptContext(VIEWER_ONE_ID)).toBe('');
    });

    it('stores and returns the readable summary to all of its owner roles', async () => {
      await seedAccount({
        id: ADMIN_ONE_ID,
        name: 'Admin One',
        username: 'admin.one',
        role: 'system_admin',
      });
      await seedAccount({
        id: VIEWER_ONE_ID,
        name: 'Viewer One',
        username: 'viewer.one',
        role: 'viewer',
      });
      const adminCookie = await signIn(configuredApp, 'admin.one');
      const viewerCookie = await signIn(configuredApp, 'viewer.one');

      const adminSaved = await memoryService.setSummary(
        ADMIN_ONE_ID,
        'Prefers concise replies and lighting assets.',
      );
      const viewerSaved = await memoryService.setSummary(
        VIEWER_ONE_ID,
        'Works with maintenance teams.',
      );

      expect(adminSaved.updatedAt).toMatch(ISO_PATTERN);
      expect(viewerSaved.updatedAt).toMatch(ISO_PATTERN);

      for (const [cookie, expected] of [
        [adminCookie, adminSaved],
        [viewerCookie, viewerSaved],
      ] as const) {
        const response = await request(configuredApp.getHttpServer())
          .get('/api/v1/assistant/memory')
          .set('Cookie', cookie)
          .expect(200);
        expectMemoryShape(response.body as MemoryBody);
        expect(response.body).toEqual(expected);
      }

      expect(await countMemoryRows()).toBe(2);
    });

    it('keeps side-by-side System Admin and Viewer memories strictly isolated', async () => {
      await seedAllAccounts();
      const adminOneCookie = await signIn(configuredApp, 'admin.one');
      const adminTwoCookie = await signIn(configuredApp, 'admin.two');
      const viewerOneCookie = await signIn(configuredApp, 'viewer.one');
      const viewerTwoCookie = await signIn(configuredApp, 'viewer.two');

      await memoryService.setSummary(
        ADMIN_ONE_ID,
        'Admin one remembered preference.',
      );
      await memoryService.setSummary(
        VIEWER_ONE_ID,
        'Viewer one remembered preference.',
      );

      const adminTwo = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', adminTwoCookie)
        .expect(200);
      expect(adminTwo.body).toEqual(EMPTY_ASSISTANT_MEMORY);

      const viewerTwo = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', viewerTwoCookie)
        .expect(200);
      expect(viewerTwo.body).toEqual(EMPTY_ASSISTANT_MEMORY);

      const adminOne = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', adminOneCookie)
        .expect(200);
      expect((adminOne.body as MemoryBody).summary).toBe(
        'Admin one remembered preference.',
      );
      expect(JSON.stringify(adminOne.body)).not.toContain(
        'Viewer one remembered preference.',
      );

      const viewerOne = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', viewerOneCookie)
        .expect(200);
      expect((viewerOne.body as MemoryBody).summary).toBe(
        'Viewer one remembered preference.',
      );
      expect(JSON.stringify(viewerOne.body)).not.toContain(
        'Admin one remembered preference.',
      );

      // Query parameters cannot select another user's memory.
      const attemptedForeignRead = await request(configuredApp.getHttpServer())
        .get(`/api/v1/assistant/memory?userId=${VIEWER_ONE_ID}`)
        .set('Cookie', adminTwoCookie)
        .expect(200);
      expect(attemptedForeignRead.body).toEqual(EMPTY_ASSISTANT_MEMORY);

      // Clearing as one user only deletes that user's own row.
      await memoryService.setSummary(
        ADMIN_TWO_ID,
        'Admin two remembered preference.',
      );
      const clearOwn = await request(configuredApp.getHttpServer())
        .delete('/api/v1/assistant/memory')
        .set('Origin', ORIGIN)
        .set('Cookie', adminOneCookie)
        .expect(200);
      expect(clearOwn.body).toEqual(EMPTY_ASSISTANT_MEMORY);
      expect(await findMemoryRow(ADMIN_ONE_ID)).toBeUndefined();
      expect((await findMemoryRow(ADMIN_TWO_ID))?.summary).toBe(
        'Admin two remembered preference.',
      );
      expect((await findMemoryRow(VIEWER_ONE_ID))?.summary).toBe(
        'Viewer one remembered preference.',
      );
    });

    it('clears only the memory row and leaves conversations and messages intact', async () => {
      await seedAccount({
        id: ADMIN_ONE_ID,
        name: 'Admin One',
        username: 'admin.one',
        role: 'system_admin',
      });
      const cookie = await signIn(configuredApp, 'admin.one');
      const seeded = await seedConversationAndMessage(ADMIN_ONE_ID);
      await memoryService.setSummary(ADMIN_ONE_ID, 'Prefers concise replies.');
      expect(await countMemoryRows()).toBe(1);

      const cleared = await request(configuredApp.getHttpServer())
        .delete('/api/v1/assistant/memory')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(200);
      expect(cleared.body).toEqual(EMPTY_ASSISTANT_MEMORY);
      expect(await findMemoryRow(ADMIN_ONE_ID)).toBeUndefined();

      const conversations = await dataSource.query<
        Array<{ id: string; title: string }>
      >(`SELECT id, title FROM assistant_conversations WHERE user_id = $1`, [
        ADMIN_ONE_ID,
      ]);
      const messages = await dataSource.query<
        Array<{ id: string; content: string }>
      >(
        `SELECT id, content FROM assistant_messages WHERE conversation_id = $1`,
        [seeded.conversation.id],
      );
      expect(conversations).toEqual([
        { id: seeded.conversation.id, title: 'Existing chat' },
      ]);
      expect(messages).toEqual([
        { id: seeded.message.id, content: 'Remember this preference' },
      ]);

      const afterClear = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', cookie)
        .expect(200);
      expect(afterClear.body).toEqual(EMPTY_ASSISTANT_MEMORY);

      // Clearing an already empty memory is an idempotent success.
      const secondClear = await request(configuredApp.getHttpServer())
        .delete('/api/v1/assistant/memory')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(200);
      expect(secondClear.body).toEqual(EMPTY_ASSISTANT_MEMORY);
      expect(await countMemoryRows()).toBe(0);
      const conversationsAfter = await dataSource.query<
        Array<{ count: number }>
      >(
        `SELECT count(*)::int AS count FROM assistant_conversations WHERE user_id = $1`,
        [ADMIN_ONE_ID],
      );
      const messagesAfter = await dataSource.query<Array<{ count: number }>>(
        `SELECT count(*)::int AS count FROM assistant_messages WHERE conversation_id = $1`,
        [seeded.conversation.id],
      );
      expect(conversationsAfter[0]?.count).toBe(1);
      expect(messagesAfter[0]?.count).toBe(1);
    });
  });

  describe('atomic per-user memory mutations', () => {
    function toolContext(
      userId: string,
      role: 'system_admin' | 'viewer',
      conversationId: string,
    ): AssistantToolContext {
      return { userId, role, conversationId };
    }

    function interceptConcurrentReads(service: AssistantMemoryService): {
      releaseAfterReads: () => Promise<void>;
      restore: () => void;
    } {
      const realGetSummary = service.getSummary.bind(service);
      let releaseGate!: () => void;
      const gate = new Promise<void>((resolve) => {
        releaseGate = resolve;
      });
      let signalBothRead!: () => void;
      const bothRead = new Promise<void>((resolve) => {
        signalBothRead = resolve;
      });
      let reads = 0;
      const spy = jest
        .spyOn(service, 'getSummary')
        .mockImplementation(async (userId) => {
          const snapshot = await realGetSummary(userId);
          reads += 1;
          if (reads === 2) {
            signalBothRead();
          }
          if (reads <= 2) {
            await gate;
          }
          return snapshot;
        });

      return {
        async releaseAfterReads() {
          if (spy.mock.calls.length >= 2) {
            await bothRead;
          }
          releaseGate();
        },
        restore() {
          spy.mockRestore();
        },
      };
    }

    it('keeps both facts when two chats remember concurrently', async () => {
      await seedAccount({
        id: ADMIN_ONE_ID,
        name: 'Admin One',
        username: 'admin.one',
        role: 'system_admin',
      });
      const initialFact = 'Prefers concise replies.';
      await memoryService.setSummary(ADMIN_ONE_ID, initialFact);
      const handlers = createAssistantMemoryToolHandlers(memoryService);
      const reads = interceptConcurrentReads(memoryService);

      try {
        const first = handlers.remember(
          { fact: 'Fact A' },
          toolContext(
            ADMIN_ONE_ID,
            'system_admin',
            '0192f0c4-0000-7000-8000-000000001101',
          ),
        );
        const second = handlers.remember(
          { fact: 'Fact B' },
          toolContext(
            ADMIN_ONE_ID,
            'system_admin',
            '0192f0c4-0000-7000-8000-000000001102',
          ),
        );
        await reads.releaseAfterReads();
        const [firstResult, secondResult] = await Promise.all([first, second]);

        expect(firstResult).toEqual({
          ok: true,
          tool: 'remember',
          status: 'remembered',
          message: 'Saved to shared assistant memory.',
        });
        expect(secondResult).toEqual({
          ok: true,
          tool: 'remember',
          status: 'remembered',
          message: 'Saved to shared assistant memory.',
        });

        const stored = (await findMemoryRow(ADMIN_ONE_ID))?.summary.split('\n');
        expect(stored).toHaveLength(3);
        expect(stored).toEqual(
          expect.arrayContaining([initialFact, 'Fact A', 'Fact B']),
        );
        expect((await memoryService.getMemory(ADMIN_ONE_ID)).summary).toBe(
          stored?.join('\n'),
        );
      } finally {
        reads.restore();
      }
    });

    it('keeps a concurrent forget and remember without losing the new fact or resurrecting the removed one', async () => {
      await seedAccount({
        id: ADMIN_ONE_ID,
        name: 'Admin One',
        username: 'admin.one',
        role: 'system_admin',
      });
      await memoryService.setSummary(
        ADMIN_ONE_ID,
        'Old coffee preference\nLikes maps',
      );
      const handlers = createAssistantMemoryToolHandlers(memoryService);
      const reads = interceptConcurrentReads(memoryService);

      try {
        const forgotten = handlers.forget(
          { item: 'Old coffee preference' },
          toolContext(
            ADMIN_ONE_ID,
            'system_admin',
            '0192f0c4-0000-7000-8000-000000001103',
          ),
        );
        const remembered = handlers.remember(
          { fact: 'Works in Riyadh' },
          toolContext(
            ADMIN_ONE_ID,
            'system_admin',
            '0192f0c4-0000-7000-8000-000000001104',
          ),
        );
        await reads.releaseAfterReads();
        const [forgetResult, rememberResult] = await Promise.all([
          forgotten,
          remembered,
        ]);

        expect(forgetResult).toEqual({
          ok: true,
          tool: 'forget',
          removed: true,
          message: 'Removed the matching item from shared assistant memory.',
        });
        expect(rememberResult).toEqual({
          ok: true,
          tool: 'remember',
          status: 'remembered',
          message: 'Saved to shared assistant memory.',
        });

        const summary = (await findMemoryRow(ADMIN_ONE_ID))?.summary ?? '';
        expect(summary).not.toContain('Old coffee preference');
        const stored = summary.split('\n');
        expect(stored).toHaveLength(2);
        expect(stored).toEqual(
          expect.arrayContaining(['Likes maps', 'Works in Riyadh']),
        );
        expect((await memoryService.getMemory(ADMIN_ONE_ID)).summary).toBe(
          summary,
        );
      } finally {
        reads.restore();
      }
    });

    it('leaves one serialized state when clear and remember run concurrently', async () => {
      await seedAccount({
        id: ADMIN_ONE_ID,
        name: 'Admin One',
        username: 'admin.one',
        role: 'system_admin',
      });
      await memoryService.setSummary(ADMIN_ONE_ID, 'Existing fact');
      const handlers = createAssistantMemoryToolHandlers(memoryService);
      const context = toolContext(
        ADMIN_ONE_ID,
        'system_admin',
        '0192f0c4-0000-7000-8000-000000001105',
      );

      const [rememberResult] = await Promise.all([
        handlers.remember({ fact: 'New fact' }, context),
        memoryService.clear(ADMIN_ONE_ID),
      ]);

      expect(rememberResult).toEqual({
        ok: true,
        tool: 'remember',
        status: 'remembered',
        message: 'Saved to shared assistant memory.',
      });
      const summary = (await findMemoryRow(ADMIN_ONE_ID))?.summary ?? '';
      expect(['', 'New fact']).toContain(summary);
      expect(summary).not.toContain('Existing fact');
      expect((await memoryService.getMemory(ADMIN_ONE_ID)).summary).toBe(
        summary,
      );
    });

    it('isolates concurrent memory mutations between users', async () => {
      await seedAccount({
        id: ADMIN_ONE_ID,
        name: 'Admin One',
        username: 'admin.one',
        role: 'system_admin',
      });
      await seedAccount({
        id: VIEWER_ONE_ID,
        name: 'Viewer One',
        username: 'viewer.one',
        role: 'viewer',
      });
      await memoryService.setSummary(ADMIN_ONE_ID, 'Admin old\nAdmin keep');
      await memoryService.setSummary(VIEWER_ONE_ID, 'Viewer old\nViewer keep');
      const handlers = createAssistantMemoryToolHandlers(memoryService);

      const results = await Promise.all([
        handlers.forget(
          { item: 'Admin old' },
          toolContext(
            ADMIN_ONE_ID,
            'system_admin',
            '0192f0c4-0000-7000-8000-000000001106',
          ),
        ),
        handlers.remember(
          { fact: 'Admin new' },
          toolContext(
            ADMIN_ONE_ID,
            'system_admin',
            '0192f0c4-0000-7000-8000-000000001107',
          ),
        ),
        handlers.forget(
          { item: 'Viewer old' },
          toolContext(
            VIEWER_ONE_ID,
            'viewer',
            '0192f0c4-0000-7000-8000-000000001108',
          ),
        ),
        handlers.remember(
          { fact: 'Viewer new' },
          toolContext(
            VIEWER_ONE_ID,
            'viewer',
            '0192f0c4-0000-7000-8000-000000001109',
          ),
        ),
      ]);

      expect(results).toMatchObject([
        { ok: true, tool: 'forget', removed: true },
        { ok: true, tool: 'remember', status: 'remembered' },
        { ok: true, tool: 'forget', removed: true },
        { ok: true, tool: 'remember', status: 'remembered' },
      ]);

      const adminSummary = (await findMemoryRow(ADMIN_ONE_ID))?.summary ?? '';
      const viewerSummary = (await findMemoryRow(VIEWER_ONE_ID))?.summary ?? '';
      expect(adminSummary.split('\n')).toHaveLength(2);
      expect(adminSummary.split('\n')).toEqual(
        expect.arrayContaining(['Admin keep', 'Admin new']),
      );
      expect(adminSummary).not.toContain('Viewer');
      expect(viewerSummary.split('\n')).toHaveLength(2);
      expect(viewerSummary.split('\n')).toEqual(
        expect.arrayContaining(['Viewer keep', 'Viewer new']),
      );
      expect(viewerSummary).not.toContain('Admin');
      expect((await memoryService.getMemory(ADMIN_ONE_ID)).summary).toBe(
        adminSummary,
      );
      expect((await memoryService.getMemory(VIEWER_ONE_ID)).summary).toBe(
        viewerSummary,
      );
    });
  });

  describe('secret handling and validation', () => {
    it('strips secret-like values before storage and never exposes them in responses, prompt context, or logs', async () => {
      await seedAccount({
        id: VIEWER_ONE_ID,
        name: 'Viewer One',
        username: 'viewer.one',
        role: 'viewer',
      });
      const cookie = await signIn(configuredApp, 'viewer.one');

      const secrets = [
        'SuperSecretPass1!',
        'oc_sk_memorytest1234567890',
        'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyIn0.signaturevalue123',
        'BearerTokenValue98765',
        'api-key-value-1234567890',
        'JacketSecret42',
        'سرالمرور12345',
      ];
      const rawSummary = [
        'Prefers concise replies.',
        `password=${secrets[0]}`,
        `key=${secrets[1]}`,
        `context ${secrets[2]}`,
        `Authorization: Bearer ${secrets[3]}`,
        `api_key=${secrets[4]}`,
        `my password is ${secrets[5]}`,
        `كلمة المرور: ${secrets[6]}`,
      ].join('\n');

      const saved = await memoryService.setSummary(VIEWER_ONE_ID, rawSummary);
      expect(saved.summary).toContain('Prefers concise replies.');
      expect(saved.summary).toContain('[REDACTED]');
      for (const secret of secrets) {
        expect(saved.summary).not.toContain(secret);
      }

      const row = await findMemoryRow(VIEWER_ONE_ID);
      expect(row).toBeDefined();
      for (const secret of secrets) {
        expect(row?.summary).not.toContain(secret);
      }

      const response = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', cookie)
        .expect(200);
      expectMemoryShape(response.body as MemoryBody);
      expect((response.body as MemoryBody).summary).toBe(saved.summary);
      for (const secret of secrets) {
        expect(JSON.stringify(response.body)).not.toContain(secret);
      }

      const promptContext = await memoryService.getPromptContext(VIEWER_ONE_ID);
      expect(promptContext).toBe(saved.summary);
      for (const secret of secrets) {
        expect(promptContext).not.toContain(secret);
      }

      const logText = JSON.stringify(readLogLines(logDir));
      for (const secret of secrets) {
        expect(logText).not.toContain(secret);
      }

      // Defense in depth: a legacy/unsafe stored row is also sanitized on read.
      const legacySecret = 'LegacyLeakSecret77';
      await dataSource.query(
        `UPDATE assistant_memories
         SET summary = $2
         WHERE user_id = $1`,
        [VIEWER_ONE_ID, `Likes lighting. password=${legacySecret}`],
      );
      const legacyResponse = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', cookie)
        .expect(200);
      expect((legacyResponse.body as MemoryBody).summary).toContain(
        '[REDACTED]',
      );
      expect(JSON.stringify(legacyResponse.body)).not.toContain(legacySecret);
      expect(await memoryService.getPromptContext(VIEWER_ONE_ID)).not.toContain(
        legacySecret,
      );
    });

    it('rejects an overlong summary with the shared validation envelope and stores nothing', async () => {
      await seedAccount({
        id: ADMIN_ONE_ID,
        name: 'Admin One',
        username: 'admin.one',
        role: 'system_admin',
      });

      let caught: unknown;
      try {
        await memoryService.setSummary(ADMIN_ONE_ID, 'a'.repeat(2001));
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
            field: 'summary',
            code: 'SUMMARY_LENGTH',
            message: 'Summary must be at most 2000 characters',
          },
        ],
      });
      expect(await countMemoryRows()).toBe(0);
    });
  });

  describe('authentication and per-request account checks', () => {
    it('returns 401 UNAUTHORIZED for unauthenticated calls to both memory endpoints without touching data', async () => {
      await seedAccount({
        id: ADMIN_ONE_ID,
        name: 'Admin One',
        username: 'admin.one',
        role: 'system_admin',
      });
      await memoryService.setSummary(ADMIN_ONE_ID, 'Protected summary.');
      const before = await findMemoryRow(ADMIN_ONE_ID);
      const server = configuredApp.getHttpServer();

      const getResponse = await request(server)
        .get('/api/v1/assistant/memory')
        .expect(401);
      expect(getResponse.body).toEqual(UNAUTHORIZED_BODY);

      const deleteResponse = await request(server)
        .delete('/api/v1/assistant/memory')
        .set('Origin', ORIGIN)
        .expect(401);
      expect(deleteResponse.body).toEqual(UNAUTHORIZED_BODY);

      expect(await findMemoryRow(ADMIN_ONE_ID)).toEqual(before);
      expect(await countMemoryRows()).toBe(1);
    });

    it('rejects a disabled account on its next request and leaves memory untouched', async () => {
      await seedAccount({
        id: VIEWER_ONE_ID,
        name: 'Viewer One',
        username: 'viewer.one',
        role: 'viewer',
      });
      const cookie = await signIn(configuredApp, 'viewer.one');
      await memoryService.setSummary(
        VIEWER_ONE_ID,
        'Viewer remembered preference.',
      );
      const before = await findMemoryRow(VIEWER_ONE_ID);

      await dataSource.query(
        `UPDATE users SET status = 'inactive'::account_status WHERE id = $1`,
        [VIEWER_ONE_ID],
      );

      const server = configuredApp.getHttpServer();
      const getResponse = await request(server)
        .get('/api/v1/assistant/memory')
        .set('Cookie', cookie)
        .expect(401);
      expect(getResponse.body).toEqual(UNAUTHORIZED_BODY);

      const deleteResponse = await request(server)
        .delete('/api/v1/assistant/memory')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(401);
      expect(deleteResponse.body).toEqual(UNAUTHORIZED_BODY);

      expect(await findMemoryRow(VIEWER_ONE_ID)).toEqual(before);
      expect(await countMemoryRows()).toBe(1);
    });

    it('applies a changed database role on the next protected request while keeping owner scoping', async () => {
      await seedAllAccounts();
      const cookie = await signIn(configuredApp, 'viewer.one');
      await memoryService.setSummary(
        VIEWER_ONE_ID,
        'Viewer remembered preference.',
      );
      await memoryService.setSummary(
        VIEWER_TWO_ID,
        'Other viewer remembered preference.',
      );

      await dataSource.query(
        `UPDATE users SET role = 'system_admin'::user_role WHERE id = $1`,
        [VIEWER_ONE_ID],
      );

      const me = await request(configuredApp.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Cookie', cookie)
        .expect(200);
      expect((me.body as { role: string }).role).toBe('system_admin');

      const memory = await request(configuredApp.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', cookie)
        .expect(200);
      expect((memory.body as MemoryBody).summary).toBe(
        'Viewer remembered preference.',
      );
      expect((await findMemoryRow(VIEWER_TWO_ID))?.summary).toBe(
        'Other viewer remembered preference.',
      );
    });

    it('documents the memory endpoints and response DTO in the OpenAPI document', async () => {
      const response = await request(configuredApp.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      const document = response.body as {
        paths: Record<string, Record<string, unknown>>;
        components?: {
          schemas?: Record<string, Record<string, unknown>>;
        };
      };

      const memoryPath = document.paths['/api/v1/assistant/memory'];
      expect(memoryPath).toBeDefined();
      expect(memoryPath).toHaveProperty('get');
      expect(memoryPath).toHaveProperty('delete');

      const schemas = document.components?.schemas ?? {};
      expect(schemas).toHaveProperty('AssistantMemoryResponseDto');
      const schema = schemas.AssistantMemoryResponseDto as {
        properties?: Record<string, unknown>;
      };
      expect(Object.keys(schema.properties ?? {})).toEqual(
        expect.arrayContaining(['summary', 'updatedAt']),
      );
    });
  });

  describe('unconfigured assistant', () => {
    beforeAll(async () => {
      unconfiguredApp = await createApp(
        configFor(logDir, false),
        stubHostAdapter(false),
      );
    });

    afterAll(async () => {
      if (unconfiguredApp) {
        await unconfiguredApp.close();
      }
    });

    it('returns the standard 503 unavailable envelope for both endpoints without touching data', async () => {
      await seedAccount({
        id: ADMIN_ONE_ID,
        name: 'Admin One',
        username: 'admin.one',
        role: 'system_admin',
      });
      const cookie = await signIn(unconfiguredApp!, 'admin.one');
      await memoryService.setSummary(
        ADMIN_ONE_ID,
        'Existing protected summary.',
      );
      const before = await findMemoryRow(ADMIN_ONE_ID);
      const server = unconfiguredApp!.getHttpServer();

      const getResponse = await request(server)
        .get('/api/v1/assistant/memory')
        .set('Cookie', cookie)
        .expect(503);
      expect(getResponse.body).toEqual(UNAVAILABLE_BODY);

      const deleteResponse = await request(server)
        .delete('/api/v1/assistant/memory')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(503);
      expect(deleteResponse.body).toEqual(UNAVAILABLE_BODY);

      expect(await findMemoryRow(ADMIN_ONE_ID)).toEqual(before);
      expect(await countMemoryRows()).toBe(1);
    });

    it('returns the unavailable envelope instead of the empty state for a new user and creates no row', async () => {
      await seedAccount({
        id: VIEWER_ONE_ID,
        name: 'Viewer One',
        username: 'viewer.one',
        role: 'viewer',
      });
      const cookie = await signIn(unconfiguredApp!, 'viewer.one');

      const response = await request(unconfiguredApp!.getHttpServer())
        .get('/api/v1/assistant/memory')
        .set('Cookie', cookie)
        .expect(503);
      expect(response.body).toEqual(UNAVAILABLE_BODY);
      expect(response.body as ErrorEnvelope).not.toHaveProperty(
        'error.details',
      );
      expect(await countMemoryRows()).toBe(0);
    });
  });
});
