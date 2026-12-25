import 'reflect-metadata';

import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { EventEmitter } from 'node:events';
import {
  request as httpRequest,
  type IncomingMessage,
  type Server,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { DataSource } from 'typeorm';
import { ApiExceptionFilter } from '../../../src/common/errors/api-exception.filter';
import { validationExceptionFactory } from '../../../src/common/errors/validation-error.mapper';
import { AuthGuard } from '../../../src/common/guards/auth.guard';
import { RolesGuard } from '../../../src/common/guards/roles.guard';
import {
  SESSION_AUTHENTICATOR,
  type AuthenticatedUser,
  type SessionAuthenticator,
  type SessionAuthenticationResult,
} from '../../../src/common/guards/session-authenticator';
import {
  ASSISTANT_MEMORY_TOOL_NAMES,
  ASSISTANT_READ_TOOL_NAMES,
  ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES,
} from '../../../src/modules/assistant/agent/assistant-agent.allowlist';
import { AssistantSseController } from '../../../src/modules/assistant/controllers/assistant-sse.controller';
import {
  AssistantActionType,
  AssistantPendingActionStatus,
} from '../../../src/modules/assistant/entities/assistant-pending-action.entity';
import { AssistantMessageKind } from '../../../src/modules/assistant/entities/assistant-message.entity';
import {
  ASSISTANT_HOST_ADAPTER,
  AssistantUnavailableError,
  type AssistantHostAdapter,
  type AssistantHostEvent,
  type AssistantHostSession,
  type AssistantPromptInput,
  type AssistantRebuildSessionInput,
  type AssistantSessionInput,
} from '../../../src/modules/assistant/opencode/assistant-host.adapter';
import {
  deriveConversationTitle,
  conversationNotFound,
  type AssistantConversationsService,
} from '../../../src/modules/assistant/services/assistant-conversations.service';
import type { AssistantMemoryService } from '../../../src/modules/assistant/services/assistant-memory.service';
import type {
  AppendAssistantMessageInput,
  AssistantMessageRecord,
  AssistantMessagesService,
} from '../../../src/modules/assistant/services/assistant-messages.service';
import {
  ASSISTANT_TURN_FAILED_CODE,
  ASSISTANT_TURN_IN_PROGRESS_CODE,
  AssistantTurnService,
} from '../../../src/modules/assistant/services/assistant-turn.service';
import { createAssistantToolBridgeFromHandlers } from '../../../src/modules/assistant/tools/assistant-tool-bridge';
import type { AssistantMemoryToolHandlers } from '../../../src/modules/assistant/tools/assistant-memory.tools';
import type { AssistantReadToolHandlers } from '../../../src/modules/assistant/tools/assistant-read.tools';
import type { AssistantWriteProposalToolHandlers } from '../../../src/modules/assistant/tools/assistant-write-proposal.tools';

const ADMIN_ID = '0192f0c4-0000-7000-8000-000000000401';
const VIEWER_ID = '0192f0c4-0000-7000-8000-000000000402';
const OTHER_USER_ID = '0192f0c4-0000-7000-8000-000000000403';
const CONVERSATION_A = '0192f0c4-0000-7000-8000-000000001001';
const CONVERSATION_B = '0192f0c4-0000-7000-8000-000000001002';
const MISSING_CONVERSATION = '0192f0c4-0000-7000-8000-000000001099';
const ASSET_ID = '0192f0c4-0000-7000-8000-000000000701';
const PENDING_ACTION_ID = '0192f0c4-0000-7000-8000-000000000801';
const STORED_SESSION = 'stored-session-sse';
const PROPOSAL_SUMMARY = 'Update asset name';
const UNAVAILABLE_BODY = {
  error: {
    code: 'ASSISTANT_UNAVAILABLE',
    message: 'The assistant is currently unavailable. No action was executed.',
  },
};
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

type TestRole = 'system_admin' | 'viewer' | 'guest';

interface TestUser extends Omit<AuthenticatedUser, 'role'> {
  readonly role: TestRole;
}

const USERS: Readonly<Record<string, TestUser>> = {
  'admin-token': {
    id: ADMIN_ID,
    name: 'Admin',
    username: 'admin',
    role: 'system_admin',
    status: 'active',
  },
  'viewer-token': {
    id: VIEWER_ID,
    name: 'Viewer',
    username: 'viewer',
    role: 'viewer',
    status: 'active',
  },
  'inactive-token': {
    id: OTHER_USER_ID,
    name: 'Inactive',
    username: 'inactive',
    role: 'viewer',
    status: 'inactive',
  },
  'guest-token': {
    id: OTHER_USER_ID,
    name: 'Guest',
    username: 'guest',
    role: 'guest',
    status: 'active',
  },
};

interface StoredConversation {
  id: string;
  userId: string;
  title: string;
  opencodeSessionId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredMessage extends AssistantMessageRecord {
  conversationId: string;
}

function toMessageRecord(message: StoredMessage): AssistantMessageRecord {
  return {
    id: message.id,
    seq: message.seq,
    kind: message.kind,
    content: message.content,
    metadata: message.metadata,
    pendingActionId: message.pendingActionId,
    createdAt: message.createdAt,
  };
}

class FakeStore {
  readonly conversations = new Map<string, StoredConversation>();
  readonly messages: StoredMessage[] = [];
  readonly callOrder: string[] = [];
  readonly createWithFirstMessageCalls: Array<{
    userId: string;
    text: string;
  }> = [];
  transactionCount = 0;
  private messageSequence = 0;

  seedConversation(
    id: string,
    userId: string,
    options: { title?: string; opencodeSessionId?: string | null } = {},
  ): void {
    const now = new Date('2026-12-25T08:00:00.000Z');
    this.conversations.set(id, {
      id,
      userId,
      title: options.title ?? 'Seeded chat',
      opencodeSessionId: options.opencodeSessionId ?? null,
      createdAt: now,
      updatedAt: now,
    });
  }

  appendMessage(
    conversationId: string,
    input: AppendAssistantMessageInput,
  ): StoredMessage {
    this.messageSequence += 1;
    const message: StoredMessage = {
      id: `message-${this.messageSequence}`,
      conversationId,
      seq: this.messageSequence,
      kind: input.kind,
      content: input.content,
      metadata: input.metadata ?? null,
      pendingActionId: input.pendingActionId ?? null,
      createdAt: new Date(
        Date.UTC(2026, 11, 25, 8, 0, this.messageSequence),
      ).toISOString(),
    };
    this.messages.push(message);
    return message;
  }

  assertOwned(userId: string, conversationId: string): StoredConversation {
    const conversation = this.conversations.get(conversationId);
    if (!conversation || conversation.userId !== userId) {
      throw conversationNotFound();
    }
    return conversation;
  }

  createWithFirstMessage(
    userId: string,
    messageText: string,
  ): { conversationId: string; messageId: string } {
    const trimmed = messageText.trim();
    this.createWithFirstMessageCalls.push({ userId, text: trimmed });
    const suffix = String(9001 + this.conversations.size).padStart(12, '0');
    const conversationId = `0192f0c4-0000-7000-8000-${suffix}`;
    const now = new Date('2026-12-25T09:00:00.000Z');
    this.transactionCount += 1;
    this.conversations.set(conversationId, {
      id: conversationId,
      userId,
      title: deriveConversationTitle(trimmed),
      opencodeSessionId: null,
      createdAt: now,
      updatedAt: now,
    });
    const message = this.appendMessage(conversationId, {
      kind: AssistantMessageKind.UserMessage,
      content: trimmed,
    });
    this.callOrder.push('persist:create_with_first_message');
    return { conversationId, messageId: message.id };
  }

  snapshotMessages(conversationId: string): AssistantMessageRecord[] {
    return this.messages
      .filter((message) => message.conversationId === conversationId)
      .map(toMessageRecord);
  }
}

type StreamStep =
  | {
      readonly kind: 'event';
      readonly eventType: string;
      readonly data?: Record<string, unknown>;
    }
  | { readonly kind: 'wait'; readonly promise: Promise<void> }
  | { readonly kind: 'throw'; readonly error: unknown };

interface SubscribeCall {
  readonly sessionId: string;
  readonly signal?: AbortSignal;
}

class FakeHostAdapter implements AssistantHostAdapter {
  configured = true;
  steps: StreamStep[] = [];
  readonly createdSessionInputs: AssistantSessionInput[] = [];
  readonly rebuiltSessionInputs: AssistantRebuildSessionInput[] = [];
  readonly promptInputs: AssistantPromptInput[] = [];
  readonly subscribeCalls: SubscribeCall[] = [];
  onPrompt:
    | ((
        input: AssistantPromptInput,
        host: FakeHostAdapter,
      ) => void | Promise<void>)
    | null = null;

  isConfigured(): boolean {
    return this.configured;
  }

  async start(): Promise<void> {}

  createSession = jest.fn(
    (input: AssistantSessionInput = {}): Promise<AssistantHostSession> => {
      this.createdSessionInputs.push(input);
      return Promise.resolve({
        sessionId: `created-session-${this.createdSessionInputs.length}`,
      });
    },
  );

  rebuildSession = jest.fn(
    (input: AssistantRebuildSessionInput): Promise<AssistantHostSession> => {
      this.rebuiltSessionInputs.push(input);
      return Promise.resolve({
        sessionId: `rebuilt-session-${this.rebuiltSessionInputs.length}`,
      });
    },
  );

  prompt = jest.fn(async (input: AssistantPromptInput): Promise<void> => {
    this.promptInputs.push(input);
    if (this.onPrompt !== null) {
      await this.onPrompt(input, this);
    }
  });

  subscribe(
    sessionId: string,
    signal?: AbortSignal,
  ): AsyncIterable<AssistantHostEvent> {
    this.subscribeCalls.push({ sessionId, signal });
    const steps = this.steps;
    return (async function* (): AsyncGenerator<AssistantHostEvent> {
      for (const step of steps) {
        if (step.kind === 'event') {
          if (signal?.aborted) {
            return;
          }
          yield {
            type: step.eventType,
            sessionId,
            data: { sessionID: sessionId, ...(step.data ?? {}) },
          };
        } else if (step.kind === 'wait') {
          if (signal?.aborted) {
            return;
          }
          if (signal !== undefined) {
            await new Promise<void>((resolve) => {
              let settled = false;
              const finish = (): void => {
                if (!settled) {
                  settled = true;
                  resolve();
                }
              };
              signal.addEventListener('abort', finish, { once: true });
              void step.promise.then(() => {
                signal.removeEventListener('abort', finish);
                finish();
              });
            });
          } else {
            await step.promise;
          }
          if (signal?.aborted) {
            return;
          }
        } else {
          throw step.error;
        }
      }
    })();
  }

  async close(): Promise<void> {}
}

function deltaStep(delta: string): StreamStep {
  return { kind: 'event', eventType: 'session.text.delta', data: { delta } };
}

function idleStep(): StreamStep {
  return { kind: 'event', eventType: 'session.idle' };
}

function parseSse(text: string): Array<{
  event: string;
  data: unknown;
  dataLines: number;
}> {
  return text
    .split('\n\n')
    .filter((frame) => frame.trim() !== '')
    .map((frame) => {
      const lines = frame.split('\n');
      const eventLines = lines.filter((line) => line.startsWith('event: '));
      const dataLines = lines.filter((line) => line.startsWith('data: '));
      if (eventLines.length !== 1 || dataLines.length !== 1) {
        throw new Error(`Malformed SSE frame: ${JSON.stringify(frame)}`);
      }
      return {
        event: eventLines[0].slice('event: '.length),
        data: JSON.parse(dataLines[0].slice('data: '.length)) as unknown,
        dataLines: dataLines.length,
      };
    });
}

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function waitFor(
  condition: () => boolean,
  timeoutMs = 3000,
): Promise<void> {
  const started = Date.now();
  while (!condition()) {
    if (Date.now() - started > timeoutMs) {
      throw new Error('Timed out waiting for test condition.');
    }
    await delay(5);
  }
}

function createHarness() {
  const store = new FakeStore();
  const host = new FakeHostAdapter();

  const proposeAssetUpdate = jest.fn(() =>
    Promise.resolve({
      ok: true,
      tool: 'propose_asset_update',
      requiresConfirmation: true,
      message: 'Proposal prepared for confirmation. No data has been changed.',
      pendingAction: {
        id: PENDING_ACTION_ID,
        conversationId: CONVERSATION_A,
        operation: AssistantActionType.AssetUpdate,
        targetId: ASSET_ID,
        payload: { name: 'Updated asset', note: 'do-not-leak' },
        summary: PROPOSAL_SUMMARY,
        status: AssistantPendingActionStatus.Pending,
        result: null,
        failureReason: null,
        expiresAt: '2026-12-25T10:30:00.000Z',
        resolvedAt: null,
        createdAt: '2026-12-25T10:00:00.000Z',
        updatedAt: '2026-12-25T10:00:00.000Z',
      },
    }),
  );

  const readHandlers = Object.fromEntries(
    ASSISTANT_READ_TOOL_NAMES.map((name) => [
      name,
      jest.fn(() => Promise.resolve({ ok: true, tool: name })),
    ]),
  ) as unknown as AssistantReadToolHandlers;

  const memoryHandlers = Object.fromEntries(
    ASSISTANT_MEMORY_TOOL_NAMES.map((name) => [
      name,
      jest.fn(() => Promise.resolve({ ok: true, tool: name })),
    ]),
  ) as unknown as AssistantMemoryToolHandlers;

  const writeHandlers = Object.fromEntries(
    ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES.map((name) => [
      name,
      name === 'propose_asset_update'
        ? proposeAssetUpdate
        : jest.fn(() => Promise.resolve({ ok: true, tool: name })),
    ]),
  ) as unknown as AssistantWriteProposalToolHandlers;

  const bridge = createAssistantToolBridgeFromHandlers({
    read: readHandlers,
    writeProposal: writeHandlers,
    memory: memoryHandlers,
  });

  const conversationsService = {
    getOwned: jest.fn((userId: string, conversationId: string) => {
      const row = store.assertOwned(userId, conversationId);
      return Promise.resolve({
        id: row.id,
        title: row.title,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      });
    }),
    createWithFirstMessage: jest.fn((userId: string, text: string) =>
      Promise.resolve(store.createWithFirstMessage(userId, text)),
    ),
  };

  const messagesService = {
    appendEvent: jest.fn(
      (
        userId: string,
        conversationId: string,
        event: AppendAssistantMessageInput,
      ): Promise<AssistantMessageRecord> => {
        store.assertOwned(userId, conversationId);
        store.callOrder.push(`persist:${event.kind}`);
        return Promise.resolve(
          toMessageRecord(store.appendMessage(conversationId, event)),
        );
      },
    ),
    listOwned: jest.fn((userId: string, conversationId: string) => {
      store.assertOwned(userId, conversationId);
      return Promise.resolve({
        items: store.snapshotMessages(conversationId),
      });
    }),
  };

  const memoryService = {
    getPromptContext: jest.fn(() => Promise.resolve('')),
  };

  const dataSource = {
    getRepository: jest.fn(() => ({
      findOne: jest.fn(
        (options: {
          where: { id: string; userId: string };
        }): Promise<{
          id: string;
          opencodeSessionId: string | null;
        } | null> => {
          const row = store.conversations.get(options.where.id);
          if (!row || row.userId !== options.where.userId) {
            return Promise.resolve(null);
          }
          return Promise.resolve({
            id: row.id,
            opencodeSessionId: row.opencodeSessionId,
          });
        },
      ),
      update: jest.fn(
        (
          criteria: { id: string; userId: string },
          patch: { opencodeSessionId?: string; updatedAt?: Date },
        ): Promise<{ affected: number }> => {
          const row = store.conversations.get(criteria.id);
          if (!row || row.userId !== criteria.userId) {
            return Promise.resolve({ affected: 0 });
          }
          if (patch.opencodeSessionId !== undefined) {
            row.opencodeSessionId = patch.opencodeSessionId;
          }
          if (patch.updatedAt !== undefined) {
            row.updatedAt = patch.updatedAt;
          }
          return Promise.resolve({ affected: 1 });
        },
      ),
    })),
  };

  const authenticator: SessionAuthenticator = {
    authenticate: jest.fn(
      (token: string): Promise<SessionAuthenticationResult> => {
        const user = USERS[token];
        if (!user) {
          return Promise.resolve({
            authenticated: false,
            reason: 'invalid_token',
          });
        }
        if (user.status !== 'active') {
          return Promise.resolve({
            authenticated: false,
            reason: 'inactive_account',
          });
        }
        return Promise.resolve({
          authenticated: true,
          user: {
            id: user.id,
            name: user.name,
            username: user.username,
            role: user.role as AuthenticatedUser['role'],
            status: user.status,
          },
        });
      },
    ),
  };

  const appConfig = {
    logDir: join(tmpdir(), 'geowathiq-assistant-sse-tests'),
    logLevel: 'error',
    logRetentionDays: 90,
  };
  const configService = {
    getOrThrow: jest.fn(() => appConfig),
  };

  const turnService = new AssistantTurnService(
    host,
    bridge,
    dataSource as unknown as DataSource,
    conversationsService as unknown as AssistantConversationsService,
    messagesService as unknown as AssistantMessagesService,
    memoryService as unknown as AssistantMemoryService,
  );

  return {
    store,
    host,
    bridge,
    proposeAssetUpdate,
    conversationsService,
    messagesService,
    memoryService,
    dataSource,
    authenticator,
    configService,
    turnService,
  };
}

type Harness = ReturnType<typeof createHarness>;

async function createTestApp(harness: Harness): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    controllers: [AssistantSseController],
    providers: [
      { provide: AssistantTurnService, useValue: harness.turnService },
      { provide: ASSISTANT_HOST_ADAPTER, useValue: harness.host },
      { provide: ConfigService, useValue: harness.configService },
      { provide: SESSION_AUTHENTICATOR, useValue: harness.authenticator },
      { provide: APP_GUARD, useClass: AuthGuard },
      { provide: APP_GUARD, useClass: RolesGuard },
    ],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  await app.init();
  return app;
}

function cookieFor(token: string): string {
  return `gw_session=${token}`;
}

describe('AssistantSseController', () => {
  let harness: Harness;
  let app: INestApplication<App>;

  beforeEach(async () => {
    harness = createHarness();
    app = await createTestApp(harness);
  });

  afterEach(async () => {
    await app.close();
  });

  it('creates one conversation and its first user message atomically and streams the first turn ending in one done', async () => {
    const { store, host } = harness;
    host.steps = [
      deltaStep('Lighting assets in Riyadh: '),
      deltaStep('12.'),
      idleStep(),
    ];

    const response = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations')
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: '  Show lighting assets  ' })
      .expect(200);

    expect(response.headers['content-type']).toContain('text/event-stream');
    expect(response.headers['cache-control']).toBe('no-cache, no-transform');
    expect(response.headers['x-accel-buffering']).toBe('no');
    expect(response.headers.connection).toBe('keep-alive');

    const events = parseSse(response.text);
    expect(events.map((event) => event.event)).toEqual([
      'delta',
      'delta',
      'result',
      'done',
    ]);
    expect(events.filter((event) => event.event === 'done')).toHaveLength(1);
    expect(events[events.length - 1]?.event).toBe('done');
    expect(events[0]?.data).toEqual({
      delta: 'Lighting assets in Riyadh: ',
    });
    expect(events[1]?.data).toEqual({ delta: '12.' });
    const resultData = events[2]?.data as {
      messageId?: unknown;
      content?: unknown;
    };
    expect(resultData.content).toBe('Lighting assets in Riyadh: 12.');
    expect(typeof resultData.messageId).toBe('string');
    expect((resultData.messageId as string).length).toBeGreaterThan(0);

    expect(
      harness.conversationsService.createWithFirstMessage,
    ).toHaveBeenCalledTimes(1);
    expect(
      harness.conversationsService.createWithFirstMessage,
    ).toHaveBeenCalledWith(ADMIN_ID, 'Show lighting assets');
    expect(store.transactionCount).toBe(1);
    expect(store.conversations.size).toBe(1);
    const created = [...store.conversations.values()][0];
    expect(created).toMatchObject({
      userId: ADMIN_ID,
      title: 'Show lighting assets',
      opencodeSessionId: 'rebuilt-session-1',
    });
    expect(events[3]?.data).toEqual({ conversationId: created.id });

    const userMessages = store
      .snapshotMessages(created.id)
      .filter((message) => message.kind === AssistantMessageKind.UserMessage);
    expect(userMessages).toHaveLength(1);
    expect(userMessages[0]?.content).toBe('Show lighting assets');
    expect(
      store.snapshotMessages(created.id).map((message) => message.kind),
    ).toEqual([
      AssistantMessageKind.UserMessage,
      AssistantMessageKind.AssistantMessage,
    ]);
  });

  it('persists the user message before the model call on an owned conversation and lets a viewer use the route', async () => {
    const { store, host } = harness;
    store.seedConversation(CONVERSATION_A, VIEWER_ID, {
      opencodeSessionId: STORED_SESSION,
    });
    host.steps = [deltaStep('Here is the answer.'), idleStep()];

    let messagesAtPrompt: AssistantMessageRecord[] = [];
    let callOrderAtPrompt: string[] = [];
    host.onPrompt = () => {
      store.callOrder.push('model:prompt');
      messagesAtPrompt = store.snapshotMessages(CONVERSATION_A);
      callOrderAtPrompt = [...store.callOrder];
    };

    const response = await request(app.getHttpServer())
      .post(`/api/v1/assistant/conversations/${CONVERSATION_A}/messages`)
      .set('Cookie', cookieFor('viewer-token'))
      .send({ message: '  Next question  ' })
      .expect(200);

    const events = parseSse(response.text);
    expect(events.map((event) => event.event)).toEqual([
      'delta',
      'result',
      'done',
    ]);
    expect(events[0]?.data).toEqual({ delta: 'Here is the answer.' });
    const resultData = events[1]?.data as {
      messageId?: unknown;
      content?: unknown;
    };
    expect(resultData.content).toBe('Here is the answer.');
    expect(typeof resultData.messageId).toBe('string');
    expect((resultData.messageId as string).length).toBeGreaterThan(0);
    expect(events[2]?.data).toEqual({ conversationId: CONVERSATION_A });
    expect(messagesAtPrompt).toHaveLength(1);
    expect(messagesAtPrompt[0]).toMatchObject({
      kind: AssistantMessageKind.UserMessage,
      content: 'Next question',
    });
    expect(
      callOrderAtPrompt.indexOf('persist:user_message'),
    ).toBeGreaterThanOrEqual(0);
    expect(callOrderAtPrompt.indexOf('persist:user_message')).toBeLessThan(
      callOrderAtPrompt.indexOf('model:prompt'),
    );
    expect(
      store.snapshotMessages(CONVERSATION_A).map((message) => message.kind),
    ).toEqual([
      AssistantMessageKind.UserMessage,
      AssistantMessageKind.AssistantMessage,
    ]);
  });

  it('emits delta, proposal, result, and a single terminal done with JSON data shapes matching the OpenAPI DTOs', async () => {
    const { store, host } = harness;
    store.seedConversation(CONVERSATION_A, ADMIN_ID, {
      opencodeSessionId: STORED_SESSION,
    });
    host.steps = [deltaStep('Please confirm.'), idleStep()];
    host.onPrompt = async (input) => {
      const tool = input.tools?.find(
        (definition) => definition.name === 'propose_asset_update',
      );
      expect(tool).toBeDefined();
      await tool!.handler({ name: 'Updated asset' }, input.context!);
    };

    const response = await request(app.getHttpServer())
      .post(`/api/v1/assistant/conversations/${CONVERSATION_A}/messages`)
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: 'Rename the asset' })
      .expect(200);

    const events = parseSse(response.text);
    expect(events.map((event) => event.event)).toEqual([
      'proposal',
      'delta',
      'result',
      'done',
    ]);
    expect(events.every((event) => event.dataLines === 1)).toBe(true);
    expect(events[0]?.data).toEqual({
      pendingActionId: PENDING_ACTION_ID,
      summary: PROPOSAL_SUMMARY,
      operation: AssistantActionType.AssetUpdate,
      targetId: ASSET_ID,
      expiresAt: '2026-12-25T10:30:00.000Z',
      status: AssistantPendingActionStatus.Pending,
    });
    expect(events[0]?.data).not.toHaveProperty('userId');
    expect(events[0]?.data).not.toHaveProperty('payload');
    expect(response.text).not.toContain('do-not-leak');
    expect(events[1]?.data).toEqual({ delta: 'Please confirm.' });
    const resultData = events[2]?.data as {
      messageId?: unknown;
      content?: unknown;
    };
    expect(resultData.content).toBe('Please confirm.');
    expect(typeof resultData.messageId).toBe('string');
    expect((resultData.messageId as string).length).toBeGreaterThan(0);
    expect(events[3]?.data).toEqual({ conversationId: CONVERSATION_A });
    for (const event of events) {
      expect(
        Object.keys(event.data as Record<string, unknown>).length,
      ).toBeGreaterThan(0);
    }
  });

  it('rejects invalid bodies and invalid conversation ids with the JSON error envelope before streaming and creates nothing', async () => {
    const { store, host } = harness;

    const blank = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations')
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: '   ' })
      .expect(400);
    expect(blank.headers['content-type']).toContain('application/json');
    expect(blank.text).not.toContain('event:');
    expect(blank.body).toMatchObject({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details: [
          {
            field: 'message',
            code: 'MESSAGE_REQUIRED',
          },
        ],
      },
    });
    expect(
      typeof (
        blank.body as {
          error: { details: Array<{ message: unknown }> };
        }
      ).error.details[0]?.message,
    ).toBe('string');
    expect(
      (
        blank.body as {
          error: { details: Array<{ message: string }> };
        }
      ).error.details[0]?.message.length,
    ).toBeGreaterThan(0);

    const missing = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations')
      .set('Cookie', cookieFor('admin-token'))
      .send({})
      .expect(400);
    expect(missing.body).toMatchObject({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details: [
          {
            field: 'message',
            code: 'MESSAGE_INVALID',
          },
        ],
      },
    });

    const nonString = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations')
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: 42 })
      .expect(400);
    expect(nonString.body).toMatchObject({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details: [{ field: 'message', code: 'MESSAGE_INVALID' }],
      },
    });

    const unknownField = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations')
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: 'Hello', userId: OTHER_USER_ID })
      .expect(400);
    expect(unknownField.body).toMatchObject({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details: [{ field: 'userId', code: 'UNKNOWN_FIELD' }],
      },
    });

    const badConversationId = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations/not-a-uuid/messages')
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: 'Hello' })
      .expect(400);
    expect(badConversationId.body).toEqual({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details: [
          {
            field: 'conversationId',
            code: 'CONVERSATION_ID_INVALID',
            message: 'conversationId must be a valid UUID',
          },
        ],
      },
    });

    expect(store.transactionCount).toBe(0);
    expect(store.conversations.size).toBe(0);
    expect(store.messages).toHaveLength(0);
    expect(
      harness.conversationsService.createWithFirstMessage,
    ).not.toHaveBeenCalled();
    expect(host.prompt).not.toHaveBeenCalled();
    expect(host.subscribeCalls).toHaveLength(0);
  });

  it('rejects unauthenticated, disabled, and non-assistant-role accounts before streaming', async () => {
    const { store, host } = harness;

    const anonymous = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations')
      .send({ message: 'Hello' })
      .expect(401);
    expect(anonymous.headers['content-type']).toContain('application/json');
    expect(anonymous.body).toEqual(UNAUTHORIZED_BODY);

    const inactive = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations')
      .set('Cookie', cookieFor('inactive-token'))
      .send({ message: 'Hello' })
      .expect(401);
    expect(inactive.body).toEqual(UNAUTHORIZED_BODY);

    const guest = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations')
      .set('Cookie', cookieFor('guest-token'))
      .send({ message: 'Hello' })
      .expect(403);
    expect(guest.headers['content-type']).toContain('application/json');
    expect(guest.body).toEqual({
      error: {
        code: 'NOT_AUTHORIZED',
        message: 'Not authorized',
      },
    });

    expect(store.conversations.size).toBe(0);
    expect(store.messages).toHaveLength(0);
    expect(
      harness.conversationsService.createWithFirstMessage,
    ).not.toHaveBeenCalled();
    expect(host.prompt).not.toHaveBeenCalled();
  });

  it('returns the JSON unavailable envelope without creating rows when the assistant is not configured', async () => {
    const { store, host } = harness;
    host.configured = false;

    const response = await request(app.getHttpServer())
      .post('/api/v1/assistant/conversations')
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: 'Hello' })
      .expect(503);

    expect(response.headers['content-type']).toContain('application/json');
    expect(response.headers['content-type']).not.toContain('text/event-stream');
    expect(response.text).not.toContain('event:');
    expect(response.body).toEqual(UNAVAILABLE_BODY);
    expect(store.conversations.size).toBe(0);
    expect(store.messages).toHaveLength(0);
    expect(store.transactionCount).toBe(0);
    expect(
      harness.conversationsService.createWithFirstMessage,
    ).not.toHaveBeenCalled();
    expect(host.prompt).not.toHaveBeenCalled();
  });

  it('returns the same non-disclosing not-found envelope for missing and foreign conversations before streaming', async () => {
    const { store, host } = harness;
    store.seedConversation(CONVERSATION_B, OTHER_USER_ID, {
      opencodeSessionId: STORED_SESSION,
    });

    const foreign = await request(app.getHttpServer())
      .post(`/api/v1/assistant/conversations/${CONVERSATION_B}/messages`)
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: 'Try reading another user chat' })
      .expect(404);
    expect(foreign.headers['content-type']).toContain('application/json');
    expect(foreign.headers['content-type']).not.toContain('text/event-stream');
    expect(foreign.text).not.toContain('event:');
    expect(foreign.body).toEqual(NOT_FOUND_BODY);

    const missing = await request(app.getHttpServer())
      .post(`/api/v1/assistant/conversations/${MISSING_CONVERSATION}/messages`)
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: 'Missing conversation' })
      .expect(404);
    expect(missing.body).toEqual(NOT_FOUND_BODY);
    expect(missing.body).toEqual(foreign.body);

    expect(store.messages).toHaveLength(0);
    expect(host.prompt).not.toHaveBeenCalled();
    expect(host.subscribeCalls).toHaveLength(0);
  });

  it('rejects a conversation with an in-flight turn with 409 before persisting a message or starting SSE', async () => {
    const { store, host, turnService } = harness;
    store.seedConversation(CONVERSATION_A, ADMIN_ID, {
      opencodeSessionId: STORED_SESSION,
    });
    const held = await turnService.startTurn({
      userId: ADMIN_ID,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Hold the lock',
    });
    const iterator = held.events[Symbol.asyncIterator]();

    try {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/assistant/conversations/${CONVERSATION_A}/messages`)
        .set('Cookie', cookieFor('admin-token'))
        .send({ message: 'Concurrent message' })
        .expect(409);

      expect(response.headers['content-type']).toContain('application/json');
      expect(response.headers['content-type']).not.toContain(
        'text/event-stream',
      );
      expect(response.text).not.toContain('event:');
      expect(response.body).toEqual({
        error: {
          code: ASSISTANT_TURN_IN_PROGRESS_CODE,
          message:
            'An assistant turn is already in progress for this conversation.',
        },
      });
      expect(store.snapshotMessages(CONVERSATION_A)).toHaveLength(1);
      expect(store.snapshotMessages(CONVERSATION_A)[0]?.content).toBe(
        'Hold the lock',
      );
      expect(host.prompt).not.toHaveBeenCalled();
      expect(host.subscribeCalls).toHaveLength(0);
    } finally {
      await iterator.return?.();
    }
  });

  it('writes an error event with the standard envelope followed by exactly one done when the turn fails after streaming starts', async () => {
    const { store, host } = harness;
    store.seedConversation(CONVERSATION_A, ADMIN_ID, {
      opencodeSessionId: STORED_SESSION,
    });
    host.steps = [
      deltaStep('Partial answer'),
      { kind: 'throw', error: new Error('upstream failed') },
    ];

    const response = await request(app.getHttpServer())
      .post(`/api/v1/assistant/conversations/${CONVERSATION_A}/messages`)
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: 'Start then fail' })
      .expect(200);

    expect(response.headers['content-type']).toContain('text/event-stream');
    const events = parseSse(response.text);
    expect(events.map((event) => event.event)).toEqual([
      'delta',
      'error',
      'done',
    ]);
    expect(events[0]?.data).toEqual({ delta: 'Partial answer' });
    expect(events[1]?.data).toEqual({
      error: {
        code: ASSISTANT_TURN_FAILED_CODE,
        message:
          'Something went wrong while getting a reply. Your message was kept and no action was executed.',
      },
    });
    expect(events[2]?.data).toEqual({ conversationId: CONVERSATION_A });
    expect(events.filter((event) => event.event === 'done')).toHaveLength(1);
    expect(
      store.snapshotMessages(CONVERSATION_A).map((message) => message.kind),
    ).toEqual([AssistantMessageKind.UserMessage, AssistantMessageKind.Error]);
  });

  it('writes an unavailable error event and terminal done when the host fails after headers are sent', async () => {
    const { store, host } = harness;
    store.seedConversation(CONVERSATION_A, ADMIN_ID, {
      opencodeSessionId: STORED_SESSION,
    });
    host.steps = [
      {
        kind: 'throw',
        error: new AssistantUnavailableError('stream_failed'),
      },
    ];

    const response = await request(app.getHttpServer())
      .post(`/api/v1/assistant/conversations/${CONVERSATION_A}/messages`)
      .set('Cookie', cookieFor('admin-token'))
      .send({ message: 'Fail immediately inside the stream' })
      .expect(200);

    const events = parseSse(response.text);
    expect(events.map((event) => event.event)).toEqual(['error', 'done']);
    expect(events[0]?.data).toEqual(UNAVAILABLE_BODY);
    expect(events[1]?.data).toEqual({ conversationId: CONVERSATION_A });
    expect(
      store.snapshotMessages(CONVERSATION_A).map((message) => message.kind),
    ).toEqual([AssistantMessageKind.UserMessage, AssistantMessageKind.Error]);
  });

  it('aborts the turn on client disconnect, releases the lock, keeps rows consistent, and accepts the next message', async () => {
    const { store, host } = harness;
    store.seedConversation(CONVERSATION_A, ADMIN_ID, {
      opencodeSessionId: STORED_SESSION,
    });
    const gate = deferred();
    host.steps = [
      deltaStep('First partial'),
      { kind: 'wait', promise: gate.promise },
      idleStep(),
    ];

    await app.listen(0);
    const server = app.getHttpServer() as unknown as Server;
    const port = (server.address() as AddressInfo).port;

    await new Promise<void>((resolve, reject) => {
      const body = JSON.stringify({ message: 'First message' });
      const clientRequest = httpRequest(
        {
          hostname: '127.0.0.1',
          port,
          path: `/api/v1/assistant/conversations/${CONVERSATION_A}/messages`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
            Cookie: cookieFor('admin-token'),
          },
        },
        (response: IncomingMessage) => {
          if (response.statusCode !== 200) {
            reject(
              new Error(`Unexpected status: ${String(response.statusCode)}`),
            );
            return;
          }
          if (
            !String(response.headers['content-type'] ?? '').includes(
              'text/event-stream',
            )
          ) {
            reject(new Error('Expected text/event-stream response headers.'));
            return;
          }
          let buffer = '';
          response.on('data', (chunk: Buffer) => {
            buffer += chunk.toString('utf8');
            if (buffer.includes('event: delta')) {
              clientRequest.destroy();
              resolve();
            }
          });
          response.on('error', () => {
            // The client intentionally destroys the socket below.
          });
        },
      );
      clientRequest.on('error', () => {
        // ECONNRESET after synchronous destroy is expected.
      });
      clientRequest.end(body);
    });

    await waitFor(
      () =>
        host.subscribeCalls.length > 0 &&
        host.subscribeCalls.some((call) => call.signal?.aborted === true),
    );

    // Wait until the aborted turn releases its in-flight lock. A 409 while
    // abort unwinds is allowed, but no further message may be persisted.
    let secondResponse: { status: number; text: string } | undefined;
    host.steps = [deltaStep('Second reply'), idleStep()];
    for (let attempt = 0; attempt < 50; attempt += 1) {
      secondResponse = await request(app.getHttpServer())
        .post(`/api/v1/assistant/conversations/${CONVERSATION_A}/messages`)
        .set('Cookie', cookieFor('admin-token'))
        .send({ message: 'Second message' });
      if (secondResponse.status === 200) {
        break;
      }
      expect(secondResponse.status).toBe(409);
      await delay(10);
    }
    expect(secondResponse?.status).toBe(200);
    const events = parseSse(secondResponse!.text);
    expect(events.map((event) => event.event)).toEqual([
      'delta',
      'result',
      'done',
    ]);
    expect(events[0]?.data).toEqual({ delta: 'Second reply' });

    // The aborted first turn persisted its user message but no assistant or
    // error row; the second turn persisted its user message and result.
    const messages = store.snapshotMessages(CONVERSATION_A);
    expect(
      messages.map((message) => ({
        kind: message.kind,
        content: message.content,
      })),
    ).toEqual([
      { kind: AssistantMessageKind.UserMessage, content: 'First message' },
      { kind: AssistantMessageKind.UserMessage, content: 'Second message' },
      {
        kind: AssistantMessageKind.AssistantMessage,
        content: 'Second reply',
      },
    ]);
  });

  it('detaches the named response close and request aborted listeners after every turn', async () => {
    const events: AsyncIterable<never> = {
      [Symbol.asyncIterator]: () => ({
        next: () => Promise.resolve({ done: true as const, value: undefined }),
      }),
    };
    const startNewConversationTurn = jest.fn(() =>
      Promise.resolve({ conversationId: CONVERSATION_A, events }),
    );
    const controller = new AssistantSseController({
      startNewConversationTurn,
    } as unknown as AssistantTurnService);

    const response = new EventEmitter();
    Object.assign(response, {
      writableEnded: false,
      writableFinished: false,
      destroyed: false,
      headersSent: false,
      setHeader: jest.fn(),
      flushHeaders: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    });
    const request = new EventEmitter();
    Object.assign(request, {
      user: { id: ADMIN_ID, role: 'system_admin' },
    });

    for (let turn = 0; turn < 2; turn += 1) {
      await controller.createConversationTurn(
        { message: 'Hello' },
        request as never,
        response as never,
      );
      expect(response.listenerCount('close')).toBe(0);
      expect(request.listenerCount('aborted')).toBe(0);
    }
    expect(startNewConversationTurn).toHaveBeenCalledTimes(2);
  });

  it('documents both SSE routes, the request DTO, the error envelope, and all five named events in OpenAPI', () => {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('GeoWathiq API').setVersion('1.0').build(),
    );
    const paths = document.paths as Record<
      string,
      Record<string, Record<string, unknown>>
    >;

    const collectionPath = paths['/api/v1/assistant/conversations'];
    const messagesPath =
      paths['/api/v1/assistant/conversations/{conversationId}/messages'];
    expect(collectionPath).toBeDefined();
    expect(messagesPath).toBeDefined();

    const collectionPost = collectionPath.post;
    const messagesPost = messagesPath.post;
    expect(collectionPost).toBeDefined();
    expect(messagesPost).toBeDefined();

    for (const [operation, expectedErrors] of [
      [collectionPost, ['400', '401', '403', '503']],
      [messagesPost, ['400', '401', '403', '404', '409', '503']],
    ] as const) {
      expect(operation.requestBody).toBeDefined();
      expect(operation['x-sse-events']).toEqual({
        eventNames: ['delta', 'proposal', 'result', 'error', 'done'],
        terminalEvent: 'done',
        errorEnvelope: 'standard',
        dataFormat: 'json',
        eventPayloads: {
          delta: { $ref: '#/components/schemas/AssistantSseDeltaDataDto' },
          proposal: {
            $ref: '#/components/schemas/AssistantSseProposalDataDto',
          },
          result: { $ref: '#/components/schemas/AssistantSseResultDataDto' },
          error: { $ref: '#/components/schemas/AssistantSseErrorEnvelopeDto' },
          done: { $ref: '#/components/schemas/AssistantSseDoneDataDto' },
        },
      });
      const responses = operation.responses as Record<
        string,
        {
          content?: Record<
            string,
            {
              examples?: Record<string, unknown>;
              schema?: Record<string, unknown>;
            }
          >;
        }
      >;
      const stream = responses['200']?.content?.['text/event-stream'];
      expect(stream).toBeDefined();
      expect(Object.keys(stream?.examples ?? {})).toEqual([
        'delta',
        'proposal',
        'result',
        'error',
        'done',
      ]);
      expect(
        (stream?.examples?.delta as { value?: string } | undefined)?.value,
      ).toContain('event: delta\ndata: ');
      expect(
        (stream?.examples?.done as { value?: string } | undefined)?.value,
      ).toContain('event: done\ndata: ');
      for (const status of expectedErrors) {
        expect(responses[status]).toBeDefined();
      }
    }

    const schemas = document.components?.schemas ?? {};
    expect(schemas).toHaveProperty('SendAssistantMessageDto');
    expect(schemas).toHaveProperty('AssistantSseDeltaDataDto');
    expect(schemas).toHaveProperty('AssistantSseProposalDataDto');
    expect(schemas).toHaveProperty('AssistantSseResultDataDto');
    expect(schemas).toHaveProperty('AssistantSseErrorEnvelopeDto');
    expect(schemas).toHaveProperty('AssistantSseDoneDataDto');

    const propertyKeys = (name: string): string[] =>
      Object.keys(
        (schemas[name] as { properties?: Record<string, unknown> })
          .properties ?? {},
      );
    expect(propertyKeys('SendAssistantMessageDto')).toEqual(['message']);
    expect(propertyKeys('AssistantSseDeltaDataDto')).toEqual(['delta']);
    expect(propertyKeys('AssistantSseProposalDataDto')).toEqual([
      'pendingActionId',
      'summary',
      'operation',
      'targetId',
      'expiresAt',
      'status',
    ]);
    expect(propertyKeys('AssistantSseResultDataDto')).toEqual([
      'messageId',
      'content',
    ]);
    expect(propertyKeys('AssistantSseErrorEnvelopeDto')).toEqual(['error']);
    expect(propertyKeys('AssistantSseDoneDataDto')).toEqual(['conversationId']);
  });
});
