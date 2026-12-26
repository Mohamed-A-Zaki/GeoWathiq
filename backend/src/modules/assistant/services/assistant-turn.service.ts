import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { errorBody, type ApiErrorBody } from '../../../common/errors/api-error';
import { AssetsSearchService } from '../../assets/assets-search.service';
import { AssetsService } from '../../assets/assets.service';
import { CategoriesService } from '../../categories/categories.service';
import { DashboardService } from '../../dashboard/dashboard.service';
import {
  buildAssistantSessionRebuildInput,
  buildRecentAssistantTranscript,
  composeAssistantPrompt,
  isAssistantSessionLostError,
  readStoredAssistantSessionId,
  saveStoredAssistantSessionId,
} from './session-sync';
import {
  AssistantActionType,
  AssistantPendingActionStatus,
} from '../entities/assistant-pending-action.entity';
import { AssistantMessageKind } from '../entities/assistant-message.entity';
import {
  ASSISTANT_HOST_ADAPTER,
  AssistantUnavailableError,
  type AssistantHostAdapter,
  type AssistantHostEvent,
  type AssistantHostSession,
  type AssistantPromptInput,
  type AssistantToolContext,
} from '../groq/assistant-host.adapter';
import {
  createAssistantToolBridgeForServices,
  type AssistantBoundTurn,
  type AssistantToolBridge,
} from '../tools/assistant-tool-bridge';
import {
  isAssistantConversationId,
  isAssistantToolRole,
  type AssistantToolRole,
} from '../tools/tool-context';
import { AssistantConversationsService } from './assistant-conversations.service';
import { AssistantMemoryService } from './assistant-memory.service';
import { AssistantMessagesService } from './assistant-messages.service';
import type { AssistantPendingActionsService } from './assistant-pending-actions.service';

/** Injection token for the validated per-turn tool bridge (TASK-071). */
export const ASSISTANT_TOOL_BRIDGE = Symbol('ASSISTANT_TOOL_BRIDGE');

/** Conflict code raised when a conversation already has an in-flight turn. */
export const ASSISTANT_TURN_IN_PROGRESS_CODE = 'ASSISTANT_TURN_IN_PROGRESS';

/** Safe turn-failure code for non-unavailable runtime failures. */
export const ASSISTANT_TURN_FAILED_CODE = 'ASSISTANT_TURN_FAILED';

export const ASSISTANT_TURN_FAILED_MESSAGE =
  'Something went wrong while getting a reply. Your message was kept and no action was executed.';

export const ASSISTANT_TURN_IN_PROGRESS_MESSAGE =
  'An assistant turn is already in progress for this conversation.';

export const ASSISTANT_ERROR_MESSAGE_KEYS = Object.freeze({
  modelUnavailable: 'errors.modelUnavailable',
  turnError: 'errors.turnError',
});

export interface StartAssistantTurnInput {
  readonly userId: string;
  readonly role: string;
  readonly conversationId: string;
  readonly userMessage: string;
  readonly signal?: AbortSignal;
}

export interface StartNewAssistantConversationTurnInput {
  readonly userId: string;
  readonly role: string;
  readonly userMessage: string;
  readonly signal?: AbortSignal;
}

/** Owner-visible pending action details forwarded in a `proposal` event. */
export interface AssistantTurnProposal {
  readonly pendingActionId: string;
  readonly summary: string;
  readonly operation: AssistantActionType;
  readonly targetId: string | null;
  readonly expiresAt: string;
  readonly status: AssistantPendingActionStatus;
}

export interface AssistantTurnDeltaEvent {
  readonly type: 'delta';
  readonly data: { readonly delta: string };
}

export interface AssistantTurnProposalEvent {
  readonly type: 'proposal';
  readonly data: AssistantTurnProposal;
}

export interface AssistantTurnResultEvent {
  readonly type: 'result';
  readonly data: { readonly messageId: string; readonly content: string };
}

export interface AssistantTurnErrorEvent {
  readonly type: 'error';
  readonly data: ApiErrorBody;
}

/**
 * Turn-level events before the controller maps the natural completion of the
 * iterable to the terminal SSE `done` event (TASK-073).
 */
export type AssistantTurnEvent =
  | AssistantTurnDeltaEvent
  | AssistantTurnProposalEvent
  | AssistantTurnResultEvent
  | AssistantTurnErrorEvent;

export interface AssistantTurnStream {
  readonly conversationId: string;
  readonly events: AsyncIterable<AssistantTurnEvent>;
}

type NextHostResult =
  | {
      readonly ok: true;
      readonly result: IteratorResult<AssistantHostEvent>;
    }
  | { readonly ok: false; readonly error: unknown };

interface TurnExecutionContext {
  readonly userId: string;
  readonly role: AssistantToolRole;
  readonly conversationId: string;
  readonly conversationTitle: string;
  readonly currentUserMessageId: string;
  readonly userMessage: string;
  readonly promptText: string;
  readonly historyText: string;
  readonly sessionId: string;
  readonly sessionRebuilt: boolean;
  readonly signal?: AbortSignal;
}

interface SessionAddress {
  readonly userId: string;
  readonly conversationId: string;
}

interface RuntimeErrorInfo {
  readonly envelope: ApiErrorBody;
  readonly messageKey: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validationError(
  field: string,
  code: string,
  message: string,
): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: 'Validation failed',
    details: [{ field, code, message }],
  });
}

function validateUserId(userId: unknown): string {
  if (typeof userId !== 'string' || userId.trim() === '') {
    throw validationError('userId', 'USER_REQUIRED', 'User id is required');
  }
  return userId.trim();
}

function validateRole(role: unknown): AssistantToolRole {
  if (!isAssistantToolRole(role)) {
    throw validationError('role', 'ROLE_INVALID', 'Assistant role is invalid');
  }
  return role;
}

function validateConversationId(conversationId: unknown): string {
  if (!isAssistantConversationId(conversationId)) {
    throw validationError(
      'conversationId',
      'CONVERSATION_ID_INVALID',
      'Conversation id is invalid',
    );
  }
  return conversationId;
}

function validateUserMessage(userMessage: unknown): string {
  if (typeof userMessage !== 'string') {
    throw validationError(
      'message',
      'MESSAGE_INVALID',
      'Message must be a string',
    );
  }
  const trimmed = userMessage.trim();
  if (trimmed === '') {
    throw validationError('message', 'MESSAGE_REQUIRED', 'Message is required');
  }
  return trimmed;
}

function assistantTurnInProgress(): ConflictException {
  return new ConflictException({
    code: ASSISTANT_TURN_IN_PROGRESS_CODE,
    message: ASSISTANT_TURN_IN_PROGRESS_MESSAGE,
  });
}

function normalizeSessionCreateFailure(error: unknown): Error {
  if (error instanceof AssistantUnavailableError) {
    return error;
  }
  return new AssistantUnavailableError('session_create_failed');
}

function toRuntimeErrorInfo(error: unknown): RuntimeErrorInfo {
  if (error instanceof AssistantUnavailableError) {
    return {
      envelope: errorBody(error.code, error.message),
      messageKey: ASSISTANT_ERROR_MESSAGE_KEYS.modelUnavailable,
    };
  }
  if (isAssistantSessionLostError(error)) {
    const unavailable = new AssistantUnavailableError('prompt_failed');
    return {
      envelope: errorBody(unavailable.code, unavailable.message),
      messageKey: ASSISTANT_ERROR_MESSAGE_KEYS.modelUnavailable,
    };
  }
  return {
    envelope: errorBody(
      ASSISTANT_TURN_FAILED_CODE,
      ASSISTANT_TURN_FAILED_MESSAGE,
    ),
    messageKey: ASSISTANT_ERROR_MESSAGE_KEYS.turnError,
  };
}

/**
 * Extracts the pending-action details from a successful write-proposal tool
 * result. Unknown or failure results are ignored so only a server-created
 * pending action becomes a proposal event; nothing here can confirm or execute.
 */
function extractProposal(value: unknown): AssistantTurnProposal | null {
  if (
    !isRecord(value) ||
    value.ok !== true ||
    value.requiresConfirmation !== true ||
    !isRecord(value.pendingAction)
  ) {
    return null;
  }

  const pending = value.pendingAction;
  const id = pending.id;
  const summary = pending.summary;
  const operation = pending.operation;
  const targetId = pending.targetId;
  const expiresAt = pending.expiresAt;
  const status = pending.status;

  if (
    typeof id !== 'string' ||
    id.trim() === '' ||
    typeof summary !== 'string' ||
    typeof operation !== 'string' ||
    (targetId !== null && typeof targetId !== 'string') ||
    typeof expiresAt !== 'string' ||
    typeof status !== 'string'
  ) {
    return null;
  }

  return {
    pendingActionId: id,
    summary,
    operation: operation as AssistantActionType,
    targetId,
    expiresAt,
    status: status as AssistantPendingActionStatus,
  };
}

function wrapBoundTurnForProposals(
  boundTurn: AssistantBoundTurn,
  capture: (proposal: AssistantTurnProposal) => void,
): AssistantBoundTurn {
  const wrappedTools = boundTurn.tools.map((tool) => ({
    ...tool,
    handler: async (input: unknown, context: AssistantToolContext) => {
      const result = await tool.handler(input, context);
      const proposal = extractProposal(result);
      if (proposal) {
        capture(proposal);
      }
      return result;
    },
  }));

  return { ...boundTurn, tools: wrappedTools };
}

/**
 * Turn orchestration for the locked-down assistant (TASK-072, TDR-029,
 * TDR-031, ARCH-055, ARCH-061, ARCH-063).
 *
 * A turn validates input and configuration before any write, verifies
 * ownership, acquires one in-process lock per conversation, persists the user
 * message before the model call, reuses or rebuilds the host session from the
 * bounded stored transcript, injects the current user's sanitized memory
 * summary and server role context, streams host deltas and proposal events,
 * and persists the final assistant message or safe error before the iterable
 * completes. There is no automatic model retry: only an explicit lost-session
 * error may trigger one session rebuild and re-prompt.
 */
@Injectable()
export class AssistantTurnService {
  private readonly inFlightConversationIds = new Set<string>();

  constructor(
    @Inject(ASSISTANT_HOST_ADAPTER)
    private readonly hostAdapter: AssistantHostAdapter,
    @Inject(ASSISTANT_TOOL_BRIDGE)
    private readonly toolBridge: AssistantToolBridge,
    @Inject(DataSource) private readonly dataSource: DataSource,
    private readonly conversationsService: AssistantConversationsService,
    private readonly messagesService: AssistantMessagesService,
    private readonly memoryService: AssistantMemoryService,
  ) {}

  /**
   * Starts a turn on an existing owned conversation. Pre-stream validation,
   * configuration, ownership, lock, message persistence, and session setup
   * failures reject before a stream is returned.
   */
  async startTurn(
    input: StartAssistantTurnInput,
  ): Promise<AssistantTurnStream> {
    const userId = validateUserId(input?.userId);
    const role = validateRole(input?.role);
    const conversationId = validateConversationId(input?.conversationId);
    const userMessage = validateUserMessage(input?.userMessage);
    this.requireConfigured();

    const conversation = await this.conversationsService.getOwned(
      userId,
      conversationId,
    );
    this.tryAcquireLock(conversationId);

    try {
      const persisted = await this.messagesService.appendEvent(
        userId,
        conversationId,
        {
          kind: AssistantMessageKind.UserMessage,
          content: userMessage,
        },
      );

      return await this.beginTurn({
        userId,
        role,
        conversation,
        currentUserMessageId: persisted.id,
        userMessage,
        signal: input.signal,
      });
    } catch (error) {
      this.releaseLock(conversationId);
      throw error;
    }
  }

  /**
   * Creates the conversation and first user message atomically, then starts
   * the first turn. Invalid input or an unconfigured assistant rejects before
   * creating anything.
   */
  async startNewConversationTurn(
    input: StartNewAssistantConversationTurnInput,
  ): Promise<AssistantTurnStream> {
    const userId = validateUserId(input?.userId);
    const role = validateRole(input?.role);
    const userMessage = validateUserMessage(input?.userMessage);
    this.requireConfigured();

    const created = await this.conversationsService.createWithFirstMessage(
      userId,
      userMessage,
    );
    const { conversationId, messageId } = created;
    this.tryAcquireLock(conversationId);

    try {
      const conversation = await this.conversationsService.getOwned(
        userId,
        conversationId,
      );
      return await this.beginTurn({
        userId,
        role,
        conversation,
        currentUserMessageId: messageId,
        userMessage,
        signal: input.signal,
      });
    } catch (error) {
      this.releaseLock(conversationId);
      throw error;
    }
  }

  private requireConfigured(): void {
    if (!this.hostAdapter.isConfigured()) {
      throw new AssistantUnavailableError('not_configured');
    }
  }

  private tryAcquireLock(conversationId: string): void {
    if (this.inFlightConversationIds.has(conversationId)) {
      throw assistantTurnInProgress();
    }
    this.inFlightConversationIds.add(conversationId);
  }

  private releaseLock(conversationId: string): void {
    this.inFlightConversationIds.delete(conversationId);
  }

  private async beginTurn(params: {
    readonly userId: string;
    readonly role: AssistantToolRole;
    readonly conversation: { readonly id: string; readonly title: string };
    readonly currentUserMessageId: string;
    readonly userMessage: string;
    readonly signal?: AbortSignal;
  }): Promise<AssistantTurnStream> {
    const conversationId = params.conversation.id;
    const address: SessionAddress = {
      userId: params.userId,
      conversationId,
    };

    const memorySummary = await this.memoryService.getPromptContext(
      params.userId,
    );
    const storedSessionId = await readStoredAssistantSessionId(
      this.dataSource,
      address,
    );

    let sessionId: string;
    let sessionRebuilt: boolean;
    if (storedSessionId === null) {
      sessionId = await this.rebuildAndSaveSession(
        address,
        params.conversation.title,
        params.currentUserMessageId,
      );
      sessionRebuilt = true;
    } else {
      sessionId = storedSessionId;
      sessionRebuilt = false;
    }

    const promptText = composeAssistantPrompt({
      userMessage: params.userMessage,
      role: params.role,
      memorySummary,
    });

    const context: TurnExecutionContext = {
      userId: params.userId,
      role: params.role,
      conversationId,
      conversationTitle: params.conversation.title,
      currentUserMessageId: params.currentUserMessageId,
      userMessage: params.userMessage,
      promptText,
      historyText: params.userMessage,
      sessionId,
      sessionRebuilt,
      signal: params.signal,
    };

    const events = this.wrapStreamWithLock(context);
    return { conversationId, events };
  }

  private async rebuildAndSaveSession(
    address: SessionAddress,
    title: string,
    currentUserMessageId: string,
  ): Promise<string> {
    const transcriptList = await this.messagesService.listOwned(
      address.userId,
      address.conversationId,
    );
    const transcript = buildRecentAssistantTranscript(
      transcriptList.items,
      currentUserMessageId,
    );

    let rebuilt: AssistantHostSession;
    try {
      rebuilt = await this.hostAdapter.rebuildSession(
        buildAssistantSessionRebuildInput(this.toolBridge, title, transcript),
      );
    } catch (error) {
      throw normalizeSessionCreateFailure(error);
    }

    if (
      !isRecord(rebuilt) ||
      typeof rebuilt.sessionId !== 'string' ||
      rebuilt.sessionId.trim() === ''
    ) {
      throw new AssistantUnavailableError('session_create_failed');
    }

    const sessionId = rebuilt.sessionId.trim();
    await saveStoredAssistantSessionId(this.dataSource, address, sessionId);
    return sessionId;
  }

  /**
   * Wraps the turn generator so the conversation lock is released when the
   * iterator completes, throws, is returned/abandoned, or errors.
   */
  private wrapStreamWithLock(
    context: TurnExecutionContext,
  ): AsyncIterable<AssistantTurnEvent> {
    const generator = this.executeTurn(context);
    const iterator = generator[Symbol.asyncIterator]();
    const conversationId = context.conversationId;
    let released = false;

    const releaseOnce = (): void => {
      if (!released) {
        released = true;
        this.releaseLock(conversationId);
      }
    };

    const wrapped: AsyncIterableIterator<AssistantTurnEvent> = {
      next: async () => {
        try {
          const result = await iterator.next();
          if (result.done) {
            releaseOnce();
          }
          return result;
        } catch (error) {
          releaseOnce();
          throw error;
        }
      },
      return: async (value?: unknown) => {
        try {
          const result = await iterator.return?.(value);
          return result ?? { done: true, value: undefined };
        } finally {
          releaseOnce();
        }
      },
      throw: async (error?: unknown) => {
        try {
          const result = await iterator.throw?.(error);
          return result ?? { done: true, value: undefined };
        } finally {
          releaseOnce();
        }
      },
      [Symbol.asyncIterator]() {
        return this;
      },
    };

    return wrapped;
  }

  private async *executeTurn(
    context: TurnExecutionContext,
  ): AsyncGenerator<AssistantTurnEvent> {
    const { userId, role, conversationId, signal } = context;
    const proposals: AssistantTurnProposal[] = [];
    let wakeProposal: (() => void) | null = null;

    let abortResolve: (() => void) | null = null;
    const abortPromise = new Promise<'abort'>((resolve) => {
      if (signal === undefined) {
        return;
      }
      if (signal.aborted) {
        resolve('abort');
        return;
      }
      abortResolve = () => resolve('abort');
      signal.addEventListener('abort', abortResolve, { once: true });
    });

    const captureProposal = (proposal: AssistantTurnProposal): void => {
      proposals.push(proposal);
      const wake = wakeProposal;
      wakeProposal = null;
      wake?.();
    };

    const boundTurn = wrapBoundTurnForProposals(
      this.toolBridge.bindTurn({ userId, role, conversationId }),
      captureProposal,
    );

    const persistProposal = async (
      proposal: AssistantTurnProposal,
    ): Promise<void> => {
      const metadata: Record<string, unknown> = {
        operation: proposal.operation,
        pendingActionId: proposal.pendingActionId,
        status: proposal.status,
        expiresAt: proposal.expiresAt,
        ...(proposal.targetId === null ? {} : { targetId: proposal.targetId }),
      };
      await this.messagesService.appendEvent(userId, conversationId, {
        kind: AssistantMessageKind.Proposal,
        content: proposal.summary,
        metadata,
        pendingActionId: proposal.pendingActionId,
      });
    };

    let accumulatedText = '';
    let hasOutput = false;
    let currentSessionId = context.sessionId;
    let sessionRebuilt = context.sessionRebuilt;
    try {
      while (true) {
        let iterator: AsyncIterator<AssistantHostEvent> | null = null;
        let currentNext: Promise<NextHostResult> | null = null;

        const nextHost = (): Promise<NextHostResult> => {
          if (currentNext === null) {
            currentNext = iterator!.next().then(
              (result) => ({ ok: true as const, result }),
              (error: unknown) => ({ ok: false as const, error }),
            );
          }
          return currentNext;
        };

        try {
          const promptInput: AssistantPromptInput = {
            signal,
            historyText: context.historyText,
            ...this.toolBridge.createPromptInput(boundTurn, {
              sessionId: currentSessionId,
              text: context.promptText,
            }),
          };
          await this.hostAdapter.prompt(promptInput);

          if (signal?.aborted) {
            return;
          }

          iterator = this.hostAdapter
            .subscribe(currentSessionId, signal)
            [Symbol.asyncIterator]();

          let idle = false;
          while (!idle) {
            while (proposals.length > 0) {
              if (signal?.aborted) {
                return;
              }
              const proposal = proposals.shift()!;
              await persistProposal(proposal);
              hasOutput = true;
              yield { type: 'proposal', data: proposal };
            }

            if (signal?.aborted) {
              return;
            }

            const hostOutcome = nextHost().then((outcome) => ({
              kind: 'host' as const,
              outcome,
            }));
            const proposalOutcome = new Promise<{ kind: 'proposal' }>(
              (resolve) => {
                wakeProposal = () => resolve({ kind: 'proposal' });
              },
            );

            const outcome = await Promise.race([
              hostOutcome,
              proposalOutcome,
              abortPromise.then(() => ({ kind: 'abort' as const })),
            ]);

            if (outcome.kind === 'abort') {
              return;
            }
            if (outcome.kind === 'proposal') {
              continue;
            }

            wakeProposal = null;
            currentNext = null;
            if (!outcome.outcome.ok) {
              throw outcome.outcome.error;
            }
            if (outcome.outcome.result.done) {
              throw new AssistantUnavailableError('stream_failed');
            }

            const event = outcome.outcome.result.value;
            if (event.type === 'session.text.delta') {
              const delta = event.data.delta;
              if (typeof delta === 'string' && delta !== '') {
                accumulatedText += delta;
                hasOutput = true;
                yield { type: 'delta', data: { delta } };
              }
            } else if (event.type === 'session.idle') {
              idle = true;
            } else if (
              event.type === 'session.execution.failed' ||
              event.type === 'session.step.failed'
            ) {
              throw new AssistantUnavailableError('prompt_failed');
            }
          }

          break;
        } catch (error) {
          if (signal?.aborted) {
            return;
          }
          if (
            isAssistantSessionLostError(error) &&
            !sessionRebuilt &&
            !hasOutput
          ) {
            sessionRebuilt = true;
            currentSessionId = await this.rebuildAndSaveSession(
              { userId, conversationId },
              context.conversationTitle,
              context.currentUserMessageId,
            );
            continue;
          }
          throw error;
        } finally {
          if (iterator !== null && iterator.return !== undefined) {
            await iterator.return().catch(() => undefined);
          }
        }
      }

      if (signal?.aborted) {
        return;
      }

      while (proposals.length > 0) {
        if (signal?.aborted) {
          return;
        }
        const proposal = proposals.shift()!;
        await persistProposal(proposal);
        hasOutput = true;
        yield { type: 'proposal', data: proposal };
      }

      if (signal?.aborted) {
        return;
      }

      const assistantMessage = await this.messagesService.appendEvent(
        userId,
        conversationId,
        {
          kind: AssistantMessageKind.AssistantMessage,
          content: accumulatedText,
        },
      );
      yield {
        type: 'result',
        data: { messageId: assistantMessage.id, content: accumulatedText },
      };
    } catch (error) {
      if (signal?.aborted) {
        return;
      }
      const info = toRuntimeErrorInfo(error);
      try {
        await this.messagesService.appendEvent(userId, conversationId, {
          kind: AssistantMessageKind.Error,
          content: info.envelope.error.message,
          metadata: {
            code: info.envelope.error.code,
            messageKey: info.messageKey,
          },
        });
      } catch {
        // The safe error event still reaches the stream if persisting the row fails.
      }
      yield { type: 'error', data: info.envelope };
    } finally {
      wakeProposal = null;
      if (signal !== undefined && abortResolve !== null) {
        signal.removeEventListener('abort', abortResolve);
      }
      this.releaseLock(conversationId);
    }
  }
}

/**
 * Builds the production tool bridge backed by the existing module services.
 * Kept here so `assistant.module.ts` can register the token in one provider.
 */
export function createAssistantTurnToolBridge(dependencies: {
  readonly assetsService: AssetsService;
  readonly assetsSearchService: AssetsSearchService;
  readonly categoriesService: CategoriesService;
  readonly dashboardService: DashboardService;
  readonly memoryService: AssistantMemoryService;
  readonly pendingActionsService: Pick<
    AssistantPendingActionsService,
    'createProposal'
  >;
}): AssistantToolBridge {
  return createAssistantToolBridgeForServices({
    memoryService: dependencies.memoryService,
    read: {
      assetsService: dependencies.assetsService,
      assetsSearchService: dependencies.assetsSearchService,
      categoriesService: dependencies.categoriesService,
      dashboardService: dependencies.dashboardService,
    },
    writeProposal: {
      assetsService: dependencies.assetsService,
      categoriesService: dependencies.categoriesService,
      pendingActionsService: dependencies.pendingActionsService,
    },
  });
}
