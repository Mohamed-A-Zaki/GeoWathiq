import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { ASSISTANT_AGENT_ID } from '../../../src/modules/assistant/agent/assistant-agent.definition';
import {
  ASSISTANT_MEMORY_TOOL_NAMES,
  ASSISTANT_READ_TOOL_NAMES,
  ASSISTANT_TOOL_ALLOWLIST,
  ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES,
} from '../../../src/modules/assistant/agent/assistant-agent.allowlist';
import { AssistantSessionLostError } from '../../../src/modules/assistant/services/session-sync';
import {
  AssistantActionType,
  AssistantPendingActionStatus,
} from '../../../src/modules/assistant/entities/assistant-pending-action.entity';
import { AssistantMessageKind } from '../../../src/modules/assistant/entities/assistant-message.entity';
import {
  AssistantUnavailableError,
  type AssistantHostAdapter,
  type AssistantHostEvent,
  type AssistantHostSession,
  type AssistantPromptInput,
  type AssistantRebuildSessionInput,
  type AssistantSessionInput,
  type AssistantToolContext,
} from '../../../src/modules/assistant/opencode/assistant-host.adapter';
import {
  AssistantMemoryService,
  sanitizeMemorySummary,
} from '../../../src/modules/assistant/services/assistant-memory.service';
import {
  AssistantConversationsService,
  conversationNotFound,
} from '../../../src/modules/assistant/services/assistant-conversations.service';
import type {
  AppendAssistantMessageInput,
  AssistantMessageRecord,
  AssistantMessagesService,
} from '../../../src/modules/assistant/services/assistant-messages.service';
import type {
  AssistantPendingActionRecord,
  CreateAssistantPendingActionInput,
} from '../../../src/modules/assistant/services/assistant-pending-actions.service';
import {
  ASSISTANT_TURN_FAILED_CODE,
  ASSISTANT_TURN_FAILED_MESSAGE,
  ASSISTANT_TURN_IN_PROGRESS_CODE,
  AssistantTurnService,
  type AssistantTurnEvent,
  type AssistantTurnProposal,
  type AssistantTurnStream,
} from '../../../src/modules/assistant/services/assistant-turn.service';
import { createAssistantToolBridgeFromHandlers } from '../../../src/modules/assistant/tools/assistant-tool-bridge';
import type { AssistantMemoryToolHandlers } from '../../../src/modules/assistant/tools/assistant-memory.tools';
import type { AssistantReadToolHandlers } from '../../../src/modules/assistant/tools/assistant-read.tools';
import type { AssistantWriteProposalToolHandlers } from '../../../src/modules/assistant/tools/assistant-write-proposal.tools';

const USER_A = '0192f0c4-0000-7000-8000-000000000501';
const USER_B = '0192f0c4-0000-7000-8000-000000000503';
const CONVERSATION_A = '0192f0c4-0000-7000-8000-000000001001';
const CONVERSATION_B = '0192f0c4-0000-7000-8000-000000001002';
const MISSING_CONVERSATION = '0192f0c4-0000-7000-8000-000000001099';
const ASSET_ID = '0192f0c4-0000-7000-8000-000000000401';
const PENDING_ACTION_ID = '0192f0c4-0000-7000-8000-000000000601';
const STORED_SESSION = 'stored-session-1';
const REBUILT_SESSION = 'rebuilt-session-1';
const PROPOSAL_SUMMARY = 'Update asset name';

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
  readonly memory = new Map<string, string>();
  readonly callOrder: string[] = [];
  private messageSequence = 0;

  seedConversation(
    id: string,
    userId: string,
    options: {
      title?: string;
      opencodeSessionId?: string | null;
      updatedAt?: Date;
    } = {},
  ): void {
    const now = options.updatedAt ?? new Date('2026-12-25T08:00:00.000Z');
    this.conversations.set(id, {
      id,
      userId,
      title: options.title ?? 'Seeded chat',
      opencodeSessionId: options.opencodeSessionId ?? null,
      createdAt: now,
      updatedAt: now,
    });
  }

  seedMessage(
    conversationId: string,
    kind: AssistantMessageKind,
    content: string,
  ): AssistantMessageRecord {
    return toMessageRecord(
      this.appendMessage(conversationId, { kind, content }),
    );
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

  snapshotMessages(conversationId: string): AssistantMessageRecord[] {
    return this.messages
      .filter((message) => message.conversationId === conversationId)
      .map(toMessageRecord);
  }

  nextConversationId(): string {
    const suffix = String(9001 + this.conversations.size).padStart(12, '0');
    return `0192f0c4-0000-7000-8000-${suffix}`;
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

class FakeHostAdapter implements AssistantHostAdapter {
  configured = true;
  steps: StreamStep[] = [];
  rebuiltIds: string[] = [];
  readonly createdSessionInputs: AssistantSessionInput[] = [];
  readonly rebuiltSessionInputs: AssistantRebuildSessionInput[] = [];
  readonly promptInputs: AssistantPromptInput[] = [];
  readonly subscribeCalls: Array<{
    readonly sessionId: string;
    readonly signal?: AbortSignal;
  }> = [];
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
        sessionId:
          this.rebuiltIds.shift() ??
          `rebuilt-session-${this.rebuiltSessionInputs.length}`,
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

function createHarness(options: { proposal?: boolean } = {}) {
  const store = new FakeStore();
  const host = new FakeHostAdapter();
  const pendingActions = {
    createProposal: jest.fn(
      (
        input: CreateAssistantPendingActionInput,
      ): Promise<AssistantPendingActionRecord> => {
        const now = new Date('2026-12-25T10:00:00.000Z');
        return Promise.resolve({
          id: PENDING_ACTION_ID,
          conversationId: input.conversationId,
          userId: input.userId,
          operation: input.operation as AssistantActionType,
          targetId: input.targetId ?? null,
          payload: (input.payload ?? {}) as Record<string, unknown>,
          summary: input.summary,
          status: AssistantPendingActionStatus.Pending,
          result: null,
          failureReason: null,
          expiresAt: new Date(now.getTime() + 30 * 60 * 1000).toISOString(),
          resolvedAt: null,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        });
      },
    ),
    confirm: jest.fn(),
    cancel: jest.fn(),
  };

  const proposeAssetUpdate = jest.fn(
    async (_input: unknown, context: AssistantToolContext) => {
      const record = await pendingActions.createProposal({
        userId: context.userId,
        conversationId: context.conversationId,
        operation: 'asset_update',
        targetId: ASSET_ID,
        payload: { name: 'Updated asset', note: 'do-not-leak' },
        summary: PROPOSAL_SUMMARY,
      });
      const pendingAction = {
        id: record.id,
        conversationId: record.conversationId,
        operation: record.operation,
        targetId: record.targetId,
        payload: record.payload,
        summary: record.summary,
        status: record.status,
        result: record.result,
        failureReason: record.failureReason,
        expiresAt: record.expiresAt,
        resolvedAt: record.resolvedAt,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      };
      return {
        ok: true,
        tool: 'propose_asset_update',
        requiresConfirmation: true,
        pendingAction,
        message:
          'Proposal prepared for confirmation. No data has been changed.',
      };
    },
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
      name === 'propose_asset_update' && options.proposal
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
    createWithFirstMessage: jest.fn((userId: string, text: string) => {
      const trimmed = text.trim();
      if (trimmed === '') {
        throw new BadRequestException({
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
      }
      const conversationId = store.nextConversationId();
      const now = new Date('2026-12-25T09:00:00.000Z');
      store.conversations.set(conversationId, {
        id: conversationId,
        userId,
        title: Array.from(trimmed).slice(0, 100).join('').trim(),
        opencodeSessionId: null,
        createdAt: now,
        updatedAt: now,
      });
      const message = store.appendMessage(conversationId, {
        kind: AssistantMessageKind.UserMessage,
        content: trimmed,
      });
      store.callOrder.push('persist:user_message');
      return Promise.resolve({ conversationId, messageId: message.id });
    }),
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
      return Promise.resolve({ items: store.snapshotMessages(conversationId) });
    }),
  };

  const memoryService = {
    getPromptContext: jest.fn((userId: string): Promise<string> => {
      return Promise.resolve(store.memory.get(userId) ?? '');
    }),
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

  const service = new AssistantTurnService(
    host,
    bridge,
    dataSource as unknown as DataSource,
    conversationsService as unknown as AssistantConversationsService,
    messagesService as unknown as AssistantMessagesService,
    memoryService as unknown as AssistantMemoryService,
  );

  return {
    service,
    host,
    store,
    bridge,
    conversationsService,
    messagesService,
    memoryService,
    pendingActions,
    proposeAssetUpdate,
  };
}

function deltaStep(delta: string): StreamStep {
  return { kind: 'event', eventType: 'session.text.delta', data: { delta } };
}

function idleStep(): StreamStep {
  return { kind: 'event', eventType: 'session.idle' };
}

async function collectEvents(
  stream: AssistantTurnStream,
): Promise<AssistantTurnEvent[]> {
  const events: AssistantTurnEvent[] = [];
  for await (const event of stream.events) {
    events.push(event);
  }
  return events;
}

async function rejectionOf(action: () => Promise<unknown>): Promise<unknown> {
  try {
    await action();
  } catch (error) {
    return error;
  }
  throw new Error('Expected the promise to reject.');
}

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('AssistantTurnService', () => {
  it('persists the user message before the model call and runs with the locked-down agent and turn-scoped tools', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      opencodeSessionId: STORED_SESSION,
    });
    host.steps = [deltaStep('Hello'), idleStep()];

    let messagesAtPrompt: AssistantMessageRecord[] = [];
    host.onPrompt = () => {
      store.callOrder.push('model:prompt');
      messagesAtPrompt = store.snapshotMessages(CONVERSATION_A);
    };

    const turn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: '  Summarize assets  ',
    });
    expect(turn.conversationId).toBe(CONVERSATION_A);

    const events = await collectEvents(turn);
    expect(events.map((event) => event.type)).toEqual(['delta', 'result']);

    expect(
      store.callOrder.indexOf('persist:user_message'),
    ).toBeGreaterThanOrEqual(0);
    expect(store.callOrder.indexOf('persist:user_message')).toBeLessThan(
      store.callOrder.indexOf('model:prompt'),
    );
    expect(messagesAtPrompt).toHaveLength(1);
    expect(messagesAtPrompt[0]).toMatchObject({
      kind: AssistantMessageKind.UserMessage,
      content: 'Summarize assets',
    });

    expect(host.rebuiltSessionInputs).toHaveLength(0);
    expect(host.createdSessionInputs).toHaveLength(0);
    expect(host.promptInputs).toHaveLength(1);
    const prompt = host.promptInputs[0];
    expect(prompt.sessionId).toBe(STORED_SESSION);
    expect(prompt.context).toMatchObject({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
    });
    expect(prompt.tools?.map((tool) => tool.name)).toEqual([
      ...ASSISTANT_TOOL_ALLOWLIST,
    ]);
    for (const tool of prompt.tools ?? []) {
      expect(tool.description.length).toBeGreaterThan(0);
      expect(tool.inputSchema).toBeDefined();
      expect(tool.name).not.toMatch(/(confirm|cancel|execute|approve)/i);
    }
    expect(prompt.text).toContain('User message:');
    expect(prompt.text).toContain('Summarize assets');
    expect(prompt.text).toContain('Signed-in role: system_admin');
    expect(prompt.text).not.toContain('Remembered summary');
  });

  it('creates a conversation with its first message atomically and runs the first turn with the new session id', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    host.rebuiltIds = [REBUILT_SESSION];
    host.steps = [deltaStep('First reply'), idleStep()];

    const turn = await service.startNewConversationTurn({
      userId: USER_A,
      role: 'system_admin',
      userMessage: '  First question  ',
    });

    expect(turn.conversationId).not.toBe(CONVERSATION_A);
    const conversation = store.conversations.get(turn.conversationId);
    expect(conversation).toMatchObject({
      userId: USER_A,
      title: 'First question',
      opencodeSessionId: REBUILT_SESSION,
    });
    expect(
      harness.conversationsService.createWithFirstMessage,
    ).toHaveBeenCalledTimes(1);
    expect(
      harness.conversationsService.createWithFirstMessage,
    ).toHaveBeenCalledWith(USER_A, 'First question');

    const events = await collectEvents(turn);
    expect(events.map((event) => event.type)).toEqual(['delta', 'result']);
    expect(store.snapshotMessages(turn.conversationId)).toMatchObject([
      {
        kind: AssistantMessageKind.UserMessage,
        content: 'First question',
      },
      {
        kind: AssistantMessageKind.AssistantMessage,
        content: 'First reply',
      },
    ]);

    expect(host.rebuiltSessionInputs).toHaveLength(1);
    expect(host.rebuiltSessionInputs[0]).toMatchObject({
      agent: ASSISTANT_AGENT_ID,
      title: 'First question',
      transcript: [],
    });
    expect(host.promptInputs[0].sessionId).toBe(REBUILT_SESSION);
    expect(host.promptInputs[0].tools?.map((tool) => tool.name)).toEqual([
      ...ASSISTANT_TOOL_ALLOWLIST,
    ]);
  });

  it('rejects invalid input and an unconfigured assistant before persistence or model work', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A);

    const emptyError = await rejectionOf(() =>
      service.startTurn({
        userId: USER_A,
        role: 'system_admin',
        conversationId: CONVERSATION_A,
        userMessage: '   ',
      }),
    );
    expect(emptyError).toBeInstanceOf(BadRequestException);
    expect((emptyError as BadRequestException).getResponse()).toEqual({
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

    const invalidMessageError = await rejectionOf(() =>
      service.startTurn({
        userId: USER_A,
        role: 'system_admin',
        conversationId: CONVERSATION_A,
        userMessage: 42 as unknown as string,
      }),
    );
    expect(
      (invalidMessageError as BadRequestException).getResponse(),
    ).toMatchObject({
      details: [{ field: 'message', code: 'MESSAGE_INVALID' }],
    });

    const invalidConversationError = await rejectionOf(() =>
      service.startTurn({
        userId: USER_A,
        role: 'system_admin',
        conversationId: 'not-a-uuid',
        userMessage: 'Hello',
      }),
    );
    expect(
      (invalidConversationError as BadRequestException).getResponse(),
    ).toMatchObject({
      details: [{ field: 'conversationId', code: 'CONVERSATION_ID_INVALID' }],
    });

    host.configured = false;
    const unavailable = await rejectionOf(() =>
      service.startTurn({
        userId: USER_A,
        role: 'system_admin',
        conversationId: CONVERSATION_A,
        userMessage: 'Hello',
      }),
    );
    expect(unavailable).toBeInstanceOf(AssistantUnavailableError);
    expect(unavailable).toMatchObject({
      code: 'ASSISTANT_UNAVAILABLE',
      reason: 'not_configured',
      message:
        'The assistant is currently unavailable. No action was executed.',
    });

    const unavailableNew = await rejectionOf(() =>
      service.startNewConversationTurn({
        userId: USER_A,
        role: 'system_admin',
        userMessage: 'Hello',
      }),
    );
    expect(unavailableNew).toBeInstanceOf(AssistantUnavailableError);
    expect(
      harness.conversationsService.createWithFirstMessage,
    ).not.toHaveBeenCalled();
    expect(store.messages).toHaveLength(0);
    expect(host.promptInputs).toHaveLength(0);
    expect(host.rebuiltSessionInputs).toHaveLength(0);
    expect(harness.memoryService.getPromptContext).not.toHaveBeenCalled();

    host.configured = true;
    host.steps = [deltaStep('Recovered'), idleStep()];
    const nextTurn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Hello',
    });
    const events = await collectEvents(nextTurn);
    expect(events.map((event) => event.type)).toEqual(['delta', 'result']);
    expect(host.promptInputs).toHaveLength(1);
  });

  it('rejects a missing or foreign-owned conversation with the shared non-disclosing not-found error', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_B, USER_B, {
      opencodeSessionId: STORED_SESSION,
    });

    for (const conversationId of [CONVERSATION_B, MISSING_CONVERSATION]) {
      const error = await rejectionOf(() =>
        service.startTurn({
          userId: USER_A,
          role: 'system_admin',
          conversationId,
          userMessage: 'Hello',
        }),
      );
      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toEqual({
        code: 'CONVERSATION_NOT_FOUND',
        message: 'Conversation not found',
      });
    }

    expect(store.snapshotMessages(CONVERSATION_B)).toHaveLength(0);
    expect(host.promptInputs).toHaveLength(0);
    expect(host.rebuiltSessionInputs).toHaveLength(0);
  });

  it('rebuilds a missing session once from a bounded transcript window and persists the new session id', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      title: 'History chat',
      opencodeSessionId: null,
    });
    for (let index = 0; index < 25; index += 1) {
      store.seedMessage(
        CONVERSATION_A,
        index % 2 === 0
          ? AssistantMessageKind.UserMessage
          : AssistantMessageKind.AssistantMessage,
        `prior-${index}`,
      );
    }
    host.rebuiltIds = [REBUILT_SESSION];
    host.steps = [deltaStep('Answer'), idleStep()];

    const turn = await service.startTurn({
      userId: USER_A,
      role: 'viewer',
      conversationId: CONVERSATION_A,
      userMessage: 'Current question',
    });
    const events = await collectEvents(turn);
    expect(events.map((event) => event.type)).toEqual(['delta', 'result']);

    expect(host.rebuiltSessionInputs).toHaveLength(1);
    const rebuildInput = host.rebuiltSessionInputs[0];
    expect(rebuildInput.agent).toBe(ASSISTANT_AGENT_ID);
    expect(rebuildInput.title).toBe('History chat');
    expect(rebuildInput.transcript).toHaveLength(20);
    expect(rebuildInput.transcript[0]).toEqual({
      role: 'assistant',
      text: 'prior-5',
    });
    expect(rebuildInput.transcript[19]).toEqual({
      role: 'user',
      text: 'prior-24',
    });
    expect(
      rebuildInput.transcript.some((entry) =>
        entry.text.includes('Current question'),
      ),
    ).toBe(false);
    expect(store.conversations.get(CONVERSATION_A)?.opencodeSessionId).toBe(
      REBUILT_SESSION,
    );
    expect(host.promptInputs[0].sessionId).toBe(REBUILT_SESSION);
  });

  it('rebuilds a lost stored session once and continues the turn without a generic retry', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      opencodeSessionId: 'lost-session',
    });
    store.seedMessage(
      CONVERSATION_A,
      AssistantMessageKind.UserMessage,
      'Earlier question',
    );
    store.seedMessage(
      CONVERSATION_A,
      AssistantMessageKind.AssistantMessage,
      'Earlier answer',
    );
    host.rebuiltIds = ['session-recovered'];
    host.steps = [deltaStep('Recovered answer'), idleStep()];

    let attempts = 0;
    host.onPrompt = () => {
      attempts += 1;
      if (attempts === 1) {
        throw new AssistantSessionLostError();
      }
    };

    const turn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'New question',
    });
    const events = await collectEvents(turn);

    expect(events.map((event) => event.type)).toEqual(['delta', 'result']);
    expect(host.promptInputs.map((input) => input.sessionId)).toEqual([
      'lost-session',
      'session-recovered',
    ]);
    expect(host.rebuiltSessionInputs).toHaveLength(1);
    expect(host.rebuiltSessionInputs[0].transcript).toEqual([
      { role: 'user', text: 'Earlier question' },
      { role: 'assistant', text: 'Earlier answer' },
    ]);
    expect(store.conversations.get(CONVERSATION_A)?.opencodeSessionId).toBe(
      'session-recovered',
    );
  });

  it('injects only the current user sanitized memory summary and omits cleared or stale memory', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      opencodeSessionId: STORED_SESSION,
    });
    store.memory.set(
      USER_A,
      sanitizeMemorySummary('Prefers Arabic replies. password=TopSecret42'),
    );
    store.memory.set(USER_B, 'OTHER-USER-MEMORY-SECRET');

    host.steps = [deltaStep('First'), idleStep()];
    const firstTurn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'What did I prefer?',
    });
    await collectEvents(firstTurn);

    const firstPrompt = host.promptInputs[0];
    expect(firstPrompt.text).toContain('password=[REDACTED]');
    expect(firstPrompt.text).not.toContain('TopSecret42');
    expect(firstPrompt.text).not.toContain('OTHER-USER-MEMORY-SECRET');
    expect(firstPrompt.text).toContain('Signed-in role: system_admin');
    expect(firstPrompt.text).toContain(
      'Every write action must be confirmed by the user',
    );
    expect(harness.memoryService.getPromptContext).toHaveBeenCalledWith(USER_A);
    expect(harness.memoryService.getPromptContext).not.toHaveBeenCalledWith(
      USER_B,
    );

    store.memory.delete(USER_A);
    host.steps = [deltaStep('Second'), idleStep()];
    const secondTurn = await service.startTurn({
      userId: USER_A,
      role: 'viewer',
      conversationId: CONVERSATION_A,
      userMessage: 'And now?',
    });
    await collectEvents(secondTurn);

    const secondPrompt = host.promptInputs[1];
    expect(secondPrompt.text).not.toContain('Remembered summary');
    expect(secondPrompt.text).not.toContain('Prefers Arabic replies');
    expect(secondPrompt.text).not.toContain('OTHER-USER-MEMORY-SECRET');
    expect(secondPrompt.text).toContain('Signed-in role: viewer');
    expect(secondPrompt.text).toContain('Read-only access to GeoWathiq data');
  });

  it('emits deltas in order and persists the final assistant message before signaling the result', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      opencodeSessionId: STORED_SESSION,
    });
    host.steps = [
      deltaStep('Hello'),
      deltaStep(' '),
      deltaStep('world'),
      idleStep(),
    ];

    const turn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Greet me',
    });

    const events: AssistantTurnEvent[] = [];
    let messagesAtResult: AssistantMessageRecord[] = [];
    let callOrderAtResult: string[] = [];
    for await (const event of turn.events) {
      events.push(event);
      if (event.type === 'result') {
        messagesAtResult = store.snapshotMessages(CONVERSATION_A);
        callOrderAtResult = [...store.callOrder];
      }
    }

    expect(events.map((event) => event.type)).toEqual([
      'delta',
      'delta',
      'delta',
      'result',
    ]);
    expect(
      events
        .filter(
          (event): event is Extract<AssistantTurnEvent, { type: 'delta' }> =>
            event.type === 'delta',
        )
        .map((event) => event.data.delta)
        .join(''),
    ).toBe('Hello world');

    const resultEvent = events[3];
    expect(resultEvent).toMatchObject({
      type: 'result',
      data: { content: 'Hello world' },
    });
    expect(messagesAtResult.map((message) => message.kind)).toEqual([
      AssistantMessageKind.UserMessage,
      AssistantMessageKind.AssistantMessage,
    ]);
    expect(messagesAtResult[1].content).toBe('Hello world');
    expect(messagesAtResult[1].id).toBe(
      (resultEvent as Extract<AssistantTurnEvent, { type: 'result' }>).data
        .messageId,
    );
    expect(callOrderAtResult).toContain('persist:assistant_message');
    expect(store.snapshotMessages(CONVERSATION_A)).toHaveLength(2);
  });

  it('emits and persists a proposal from a write-proposal tool result without confirming or changing data', async () => {
    const harness = createHarness({ proposal: true });
    const { store, host, service, pendingActions, proposeAssetUpdate } =
      harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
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

    const turn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Rename the asset',
    });

    const events: AssistantTurnEvent[] = [];
    let messagesAtProposal: AssistantMessageRecord[] = [];
    for await (const event of turn.events) {
      events.push(event);
      if (event.type === 'proposal') {
        messagesAtProposal = store.snapshotMessages(CONVERSATION_A);
      }
    }

    expect(events.map((event) => event.type)).toEqual([
      'proposal',
      'delta',
      'result',
    ]);
    const proposalEvent = events[0] as Extract<
      AssistantTurnEvent,
      { type: 'proposal' }
    >;
    const proposal: AssistantTurnProposal = proposalEvent.data;
    expect(proposal).toEqual({
      pendingActionId: PENDING_ACTION_ID,
      summary: PROPOSAL_SUMMARY,
      operation: AssistantActionType.AssetUpdate,
      targetId: ASSET_ID,
      expiresAt: '2026-12-25T10:30:00.000Z',
      status: AssistantPendingActionStatus.Pending,
    });
    expect(proposal).not.toHaveProperty('userId');
    expect(proposal).not.toHaveProperty('payload');
    expect(JSON.stringify(events)).not.toContain('do-not-leak');

    expect(proposeAssetUpdate).toHaveBeenCalledTimes(1);
    expect(pendingActions.createProposal).toHaveBeenCalledTimes(1);
    expect(pendingActions.createProposal).toHaveBeenCalledWith({
      userId: USER_A,
      conversationId: CONVERSATION_A,
      operation: 'asset_update',
      targetId: ASSET_ID,
      payload: { name: 'Updated asset', note: 'do-not-leak' },
      summary: PROPOSAL_SUMMARY,
    });
    expect(pendingActions.confirm).not.toHaveBeenCalled();
    expect(pendingActions.cancel).not.toHaveBeenCalled();

    expect(messagesAtProposal.map((message) => message.kind)).toEqual([
      AssistantMessageKind.UserMessage,
      AssistantMessageKind.Proposal,
    ]);
    const proposalRow = messagesAtProposal[1];
    expect(proposalRow).toMatchObject({
      kind: AssistantMessageKind.Proposal,
      content: PROPOSAL_SUMMARY,
      pendingActionId: PENDING_ACTION_ID,
      metadata: {
        operation: AssistantActionType.AssetUpdate,
        pendingActionId: PENDING_ACTION_ID,
        status: AssistantPendingActionStatus.Pending,
        expiresAt: '2026-12-25T10:30:00.000Z',
        targetId: ASSET_ID,
      },
    });
    expect(
      store.snapshotMessages(CONVERSATION_A).map((message) => message.kind),
    ).toEqual([
      AssistantMessageKind.UserMessage,
      AssistantMessageKind.Proposal,
      AssistantMessageKind.AssistantMessage,
    ]);
  });

  it('rejects a second concurrent turn with a conflict before persistence or a model call and releases the lock afterwards', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      opencodeSessionId: STORED_SESSION,
    });
    const gate = deferred();
    host.steps = [
      deltaStep('first-delta'),
      { kind: 'wait', promise: gate.promise },
      idleStep(),
    ];

    const firstTurn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'First',
    });
    const iterator = firstTurn.events[Symbol.asyncIterator]();
    const firstEvent = await iterator.next();
    expect(firstEvent.value).toMatchObject({
      type: 'delta',
      data: { delta: 'first-delta' },
    });
    expect(host.promptInputs).toHaveLength(1);

    const conflict = await rejectionOf(() =>
      service.startTurn({
        userId: USER_A,
        role: 'system_admin',
        conversationId: CONVERSATION_A,
        userMessage: 'Second concurrent',
      }),
    );
    expect(conflict).toBeInstanceOf(ConflictException);
    expect((conflict as ConflictException).getStatus()).toBe(409);
    expect((conflict as ConflictException).getResponse()).toEqual({
      code: ASSISTANT_TURN_IN_PROGRESS_CODE,
      message:
        'An assistant turn is already in progress for this conversation.',
    });
    expect(host.promptInputs).toHaveLength(1);
    expect(harness.memoryService.getPromptContext).toHaveBeenCalledTimes(1);
    expect(
      store
        .snapshotMessages(CONVERSATION_A)
        .filter((message) => message.kind === AssistantMessageKind.UserMessage),
    ).toHaveLength(1);

    gate.resolve();
    const remaining: AssistantTurnEvent[] = [];
    while (true) {
      const next = await iterator.next();
      if (next.done) {
        break;
      }
      remaining.push(next.value);
    }
    expect(remaining.map((event) => event.type)).toEqual(['result']);
    expect(
      store
        .snapshotMessages(CONVERSATION_A)
        .filter(
          (message) => message.kind === AssistantMessageKind.AssistantMessage,
        ),
    ).toHaveLength(1);

    host.steps = [deltaStep('third'), idleStep()];
    const thirdTurn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Third',
    });
    const thirdEvents = await collectEvents(thirdTurn);
    expect(thirdEvents.map((event) => event.type)).toEqual(['delta', 'result']);
    expect(host.promptInputs).toHaveLength(2);
    expect(
      store
        .snapshotMessages(CONVERSATION_A)
        .filter((message) => message.kind === AssistantMessageKind.UserMessage),
    ).toHaveLength(2);
  });

  it('maps a failed model call to a safe error event and error row with no retry or partial assistant message', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      opencodeSessionId: STORED_SESSION,
    });
    host.onPrompt = () => {
      store.callOrder.push('model:prompt');
      throw new Error('provider failed with sk-secret-value-12345');
    };

    const turn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Please answer',
    });
    const events = await collectEvents(turn);

    expect(events).toEqual([
      {
        type: 'error',
        data: {
          error: {
            code: ASSISTANT_TURN_FAILED_CODE,
            message: ASSISTANT_TURN_FAILED_MESSAGE,
          },
        },
      },
    ]);
    expect(host.promptInputs).toHaveLength(1);
    expect(host.rebuiltSessionInputs).toHaveLength(0);

    const messages = store.snapshotMessages(CONVERSATION_A);
    expect(messages.map((message) => message.kind)).toEqual([
      AssistantMessageKind.UserMessage,
      AssistantMessageKind.Error,
    ]);
    expect(messages[1]).toMatchObject({
      kind: AssistantMessageKind.Error,
      content: ASSISTANT_TURN_FAILED_MESSAGE,
      pendingActionId: null,
      metadata: {
        code: ASSISTANT_TURN_FAILED_CODE,
        messageKey: 'errors.turnError',
      },
    });
    expect(JSON.stringify(events)).not.toContain('sk-secret-value-12345');
    expect(JSON.stringify(messages)).not.toContain('sk-secret-value-12345');

    host.onPrompt = null;
    host.steps = [deltaStep('Recovered'), idleStep()];
    const nextTurn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Try again',
    });
    const nextEvents = await collectEvents(nextTurn);
    expect(nextEvents.map((event) => event.type)).toEqual(['delta', 'result']);
    expect(host.promptInputs).toHaveLength(2);
  });

  it('emits an unavailable error after a partial delta without persisting the partial text or retrying', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      opencodeSessionId: STORED_SESSION,
    });
    host.steps = [
      deltaStep('Partial'),
      {
        kind: 'throw',
        error: new AssistantUnavailableError('stream_failed'),
      },
    ];

    const turn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Answer',
    });
    const events = await collectEvents(turn);

    expect(events.map((event) => event.type)).toEqual(['delta', 'error']);
    expect(events[1]).toEqual({
      type: 'error',
      data: {
        error: {
          code: 'ASSISTANT_UNAVAILABLE',
          message:
            'The assistant is currently unavailable. No action was executed.',
        },
      },
    });
    expect(host.promptInputs).toHaveLength(1);
    expect(host.rebuiltSessionInputs).toHaveLength(0);

    const messages = store.snapshotMessages(CONVERSATION_A);
    expect(messages.map((message) => message.kind)).toEqual([
      AssistantMessageKind.UserMessage,
      AssistantMessageKind.Error,
    ]);
    expect(messages[1]).toMatchObject({
      content:
        'The assistant is currently unavailable. No action was executed.',
      metadata: {
        code: 'ASSISTANT_UNAVAILABLE',
        messageKey: 'errors.modelUnavailable',
      },
    });
    expect(JSON.stringify(messages)).not.toContain('Partial');

    host.steps = [deltaStep('Later'), idleStep()];
    const laterTurn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Later',
    });
    const laterEvents = await collectEvents(laterTurn);
    expect(laterEvents.map((event) => event.type)).toEqual(['delta', 'result']);
  });

  it('releases the lock on abort without persisting partial output and accepts a later turn', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      opencodeSessionId: STORED_SESSION,
    });
    const gate = deferred();
    const controller = new AbortController();
    host.steps = [
      deltaStep('Partial before abort'),
      { kind: 'wait', promise: gate.promise },
      idleStep(),
    ];

    const turn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Abort me',
      signal: controller.signal,
    });
    const iterator = turn.events[Symbol.asyncIterator]();
    const first = await iterator.next();
    expect(first.value).toMatchObject({
      type: 'delta',
      data: { delta: 'Partial before abort' },
    });
    expect(host.subscribeCalls[0].signal).toBe(controller.signal);

    controller.abort();
    const done = await iterator.next();
    expect(done.done).toBe(true);
    expect(
      store.snapshotMessages(CONVERSATION_A).map((message) => message.kind),
    ).toEqual([AssistantMessageKind.UserMessage]);

    gate.resolve();
    host.steps = [deltaStep('After abort'), idleStep()];
    const nextTurn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Next',
    });
    const nextEvents = await collectEvents(nextTurn);
    expect(nextEvents.map((event) => event.type)).toEqual(['delta', 'result']);
    expect(host.promptInputs).toHaveLength(2);
  });

  it('releases the lock when the consumer abandons the iterator', async () => {
    const harness = createHarness();
    const { store, host, service } = harness;
    store.seedConversation(CONVERSATION_A, USER_A, {
      opencodeSessionId: STORED_SESSION,
    });
    host.steps = [deltaStep('One'), deltaStep('Two'), idleStep()];

    const turn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'Abandon me',
    });
    const iterator = turn.events[Symbol.asyncIterator]();
    const first = await iterator.next();
    expect(first.value).toMatchObject({ type: 'delta' });
    await iterator.return?.();

    expect(
      store.snapshotMessages(CONVERSATION_A).map((message) => message.kind),
    ).toEqual([AssistantMessageKind.UserMessage]);

    host.steps = [deltaStep('Fresh'), idleStep()];
    const nextTurn = await service.startTurn({
      userId: USER_A,
      role: 'system_admin',
      conversationId: CONVERSATION_A,
      userMessage: 'After abandon',
    });
    const events = await collectEvents(nextTurn);
    expect(events.map((event) => event.type)).toEqual(['delta', 'result']);
  });
});
