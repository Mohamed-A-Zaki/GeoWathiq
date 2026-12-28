import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DataSource, type EntityManager, type Repository } from 'typeorm';
import { uuidv7 } from 'uuidv7';
import { validationExceptionFactory } from '../../../common/errors/validation-error.mapper';
import { StructuredLogger } from '../../../common/interceptors/structured-logger';
import type { AppConfig } from '../../../config/configuration';
import {
  AssetsService,
  type AssetMutationContext,
  type AssetResponse,
} from '../../assets/assets.service';
import {
  CategoriesService,
  type CategoryMutationContext,
  type CategoryResponse,
} from '../../categories/categories.service';
import {
  AssistantAssetCreatePayloadDto,
  AssistantAssetStatusChangePayloadDto,
  AssistantAssetUpdatePayloadDto,
  AssistantCategoryCreatePayloadDto,
  AssistantCategoryUpdatePayloadDto,
} from '../dto/assistant-pending-action.dto';
import { AssistantConversation } from '../entities/assistant-conversation.entity';
import { AssistantMessageKind } from '../entities/assistant-message.entity';
import {
  AssistantActionType,
  AssistantPendingAction,
  AssistantPendingActionStatus,
} from '../entities/assistant-pending-action.entity';
import {
  AssistantConversationsService,
  conversationNotFound,
} from './assistant-conversations.service';

type CreateAssetInput = Parameters<AssetsService['createAsset']>[0];
type UpdateAssetInput = Parameters<AssetsService['updateAsset']>[1];
type CreateCategoryInput = Parameters<CategoriesService['createCategory']>[0];
type UpdateCategoryInput = Parameters<CategoriesService['updateCategory']>[1];

/** Owner-visible reasoning fields for one pending action row (DB-021). */
export interface AssistantPendingActionRecord {
  id: string;
  conversationId: string;
  userId: string;
  operation: AssistantActionType;
  targetId: string | null;
  payload: Record<string, unknown>;
  summary: string;
  status: AssistantPendingActionStatus;
  result: Record<string, unknown> | null;
  failureReason: string | null;
  expiresAt: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Input accepted when a validated write proposal is stored (TDR-028). */
export interface CreateAssistantPendingActionInput {
  userId: string;
  conversationId: string;
  operation: string;
  targetId?: string | null;
  payload: unknown;
  summary: string;
}

/** Owner-scoped cancel request for one pending action. */
export interface CancelAssistantPendingActionInput {
  userId: string;
  conversationId: string;
  pendingActionId: string;
}

/** Per-request session context supplied by the confirm controller. */
export interface AssistantConfirmContext {
  actorRole?: string;
  requestId?: string;
  route?: string;
  clientIp?: string;
  method?: string;
}

/** Owner-scoped confirm request for one pending action. */
export interface ConfirmAssistantPendingActionInput {
  userId: string;
  conversationId: string;
  pendingActionId: string;
  context?: AssistantConfirmContext;
}

type PendingActionRow = {
  id: string;
  conversationId: string;
  userId: string;
  operation: AssistantActionType;
  targetId: string | null;
  payload: Record<string, unknown>;
  summary: string;
  status: AssistantPendingActionStatus;
  result: Record<string, unknown> | null;
  failureReason: string | null;
  expiresAt: Date | string;
  resolvedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type IneligibleAction =
  | { outcome: 'expired' }
  | { outcome: 'not_pending' }
  | { outcome: 'not_found' };

type CancelOutcome =
  | { outcome: 'cancelled'; record: AssistantPendingActionRecord }
  | IneligibleAction;

type EntityType = 'asset' | 'category';

interface AppliedOperation {
  result: Record<string, unknown>;
  entityType: EntityType;
  entityId: string;
  content: string;
}

interface LoggedExecutionOutcome {
  operation: AssistantActionType;
  entityType: EntityType;
  targetId: string | null;
  entityId: string | null;
  outcome: 'executed' | 'failed';
  failureReason?: string;
  failureCode?: string;
}

type ConfirmOutcome =
  | {
      outcome: 'executed';
      record: AssistantPendingActionRecord;
      logged: LoggedExecutionOutcome;
    }
  | {
      outcome: 'failed';
      record: AssistantPendingActionRecord;
      logged: LoggedExecutionOutcome;
    }
  | IneligibleAction;

const PENDING_ACTION_COLUMNS = `
  "id",
  "conversation_id" AS "conversationId",
  "user_id" AS "userId",
  "operation",
  "target_id" AS "targetId",
  "payload",
  "summary",
  "status",
  "result",
  "failure_reason" AS "failureReason",
  "expires_at" AS "expiresAt",
  "resolved_at" AS "resolvedAt",
  "created_at" AS "createdAt",
  "updated_at" AS "updatedAt"`;

const ACTION_TYPES = new Set<string>(Object.values(AssistantActionType));
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toIsoString(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function toOptionalIsoString(value: Date | string | null): string | null {
  return value === null ? null : toIsoString(value);
}

function toPendingActionRecord(
  row: PendingActionRow,
): AssistantPendingActionRecord {
  return {
    id: row.id,
    conversationId: row.conversationId,
    userId: row.userId,
    operation: row.operation,
    targetId: row.targetId,
    payload: row.payload,
    summary: row.summary,
    status: row.status,
    result: row.result,
    failureReason: row.failureReason,
    expiresAt: toIsoString(row.expiresAt),
    resolvedAt: toOptionalIsoString(row.resolvedAt),
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

function toRecordFromEntity(
  row: AssistantPendingAction,
): AssistantPendingActionRecord {
  return toPendingActionRecord({
    id: row.id,
    conversationId: row.conversationId,
    userId: row.userId,
    operation: row.operation,
    targetId: row.targetId,
    payload: row.payload,
    summary: row.summary,
    status: row.status,
    result: row.result,
    failureReason: row.failureReason,
    expiresAt: row.expiresAt,
    resolvedAt: row.resolvedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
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

/** Shared non-disclosing not-found envelope for missing or foreign rows. */
function pendingActionNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'PENDING_ACTION_NOT_FOUND',
    message: 'Pending action not found',
  });
}

function pendingActionExpired(): ConflictException {
  return new ConflictException({
    code: 'PENDING_ACTION_EXPIRED',
    message: 'Pending action has expired',
  });
}

function pendingActionNotPending(): ConflictException {
  return new ConflictException({
    code: 'PENDING_ACTION_NOT_PENDING',
    message: 'Pending action is no longer pending',
  });
}

function pendingActionConflict(): ConflictException {
  return new ConflictException({
    code: 'PENDING_ACTION_CONFLICT',
    message: 'A pending action already exists for this conversation',
  });
}

function isUniquePendingViolation(error: unknown): boolean {
  if (error === null || typeof error !== 'object') {
    return false;
  }
  const candidate = error as {
    code?: unknown;
    constraint?: unknown;
    driverError?: { code?: unknown; constraint?: unknown };
  };
  const code = candidate.driverError?.code ?? candidate.code;
  const constraint = candidate.driverError?.constraint ?? candidate.constraint;
  return (
    code === '23505' &&
    (constraint === undefined ||
      constraint === 'uix_assistant_pending_actions_one_pending')
  );
}

function validateOperation(operation: unknown): AssistantActionType {
  if (typeof operation !== 'string' || !ACTION_TYPES.has(operation)) {
    throw validationError(
      'operation',
      'OPERATION_INVALID',
      'Operation must be a supported assistant write action',
    );
  }
  return operation as AssistantActionType;
}

function validateSummary(summary: unknown): string {
  if (typeof summary !== 'string' || summary.trim() === '') {
    throw validationError('summary', 'SUMMARY_REQUIRED', 'Summary is required');
  }
  return summary.trim();
}

function validatePayload(payload: unknown): Record<string, unknown> {
  if (
    payload === null ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    throw validationError(
      'payload',
      'PAYLOAD_INVALID',
      'Payload must be a JSON object',
    );
  }
  try {
    JSON.stringify(payload);
  } catch {
    throw validationError(
      'payload',
      'PAYLOAD_INVALID',
      'Payload must be JSON-serializable',
    );
  }
  return payload as Record<string, unknown>;
}

function validateTargetId(targetId: unknown): string | null {
  if (targetId === undefined || targetId === null) {
    return null;
  }
  if (typeof targetId !== 'string' || !UUID_PATTERN.test(targetId)) {
    throw validationError(
      'targetId',
      'TARGET_ID_INVALID',
      'Target id must be a UUID',
    );
  }
  return targetId;
}

async function validatePayloadDto<T extends object>(
  payloadClass: new () => T,
  payload: Record<string, unknown>,
): Promise<T> {
  const instance = plainToInstance(payloadClass, payload);
  const errors = await validate(instance, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length > 0) {
    throw validationExceptionFactory(errors);
  }
  return instance;
}

function validateEmptyPayload(payload: Record<string, unknown>): void {
  const [unknownField] = Object.keys(payload);
  if (unknownField !== undefined) {
    throw validationError(
      unknownField,
      'UNKNOWN_FIELD',
      `Property ${unknownField} should not exist`,
    );
  }
}

function requireTargetId(
  targetId: string | null,
  operation: AssistantActionType,
): string {
  if (targetId === null || !UUID_PATTERN.test(targetId)) {
    throw validationError(
      'targetId',
      'TARGET_ID_INVALID',
      `targetId must be a UUID for ${operation}`,
    );
  }
  return targetId;
}

function requireNullTargetId(
  targetId: string | null,
  operation: AssistantActionType,
): void {
  if (targetId !== null) {
    throw validationError(
      'targetId',
      'TARGET_ID_INVALID',
      `targetId must be null for ${operation}`,
    );
  }
}

function entityTypeForOperation(operation: AssistantActionType): EntityType {
  return operation.startsWith('asset_') ? 'asset' : 'category';
}

interface FailureDescription {
  message: string;
  code: string;
}

function describeFailure(error: unknown): FailureDescription {
  if (error instanceof HttpException) {
    const response = error.getResponse();
    if (typeof response === 'string') {
      return {
        message: response,
        code: `HTTP_${error.getStatus()}`,
      };
    }
    if (response !== null && typeof response === 'object') {
      const body = response as {
        code?: unknown;
        message?: unknown;
        error?: unknown;
        details?: unknown;
      };
      let message =
        typeof body.message === 'string'
          ? body.message
          : Array.isArray(body.message)
            ? body.message.map(String).join('; ')
            : typeof body.error === 'string'
              ? body.error
              : `Request failed with status ${error.getStatus()}`;
      if (Array.isArray(body.details) && body.details.length > 0) {
        const parts = body.details.map((detail) => {
          if (detail !== null && typeof detail === 'object') {
            const entry = detail as { field?: unknown; code?: unknown };
            const field =
              typeof entry.field === 'string' ? entry.field : 'body';
            const code =
              typeof entry.code === 'string' ? entry.code : 'INVALID';
            return `${field}: ${code}`;
          }
          return String(detail);
        });
        message = `${message}: ${parts.join(', ')}`;
      }
      const code =
        typeof body.code === 'string' ? body.code : `HTTP_${error.getStatus()}`;
      return { message, code };
    }
  }
  return {
    message: 'The action could not be completed',
    code: 'INTERNAL_ERROR',
  };
}

/**
 * Owner-scoped pending-action lifecycle (DB-021, TDR-028, ARCH-051/052).
 * Every lookup takes the server-session `userId`, and every state transition is
 * a single atomic conditional update from `pending` to one terminal state.
 * This service creates proposals, supersedes older pending proposals, cancels,
 * marks expiry, and executes a confirmed proposal once through the exported
 * assets/categories services inside one transaction. Only this service's
 * `confirm`/`cancel` methods mutate an existing proposal; no model-exposed tool
 * calls them.
 */
@Injectable()
export class AssistantPendingActionsService {
  private readonly ttlMinutes: number;
  private readonly logger: StructuredLogger;

  constructor(
    @Inject(DataSource) private readonly dataSource: DataSource,
    private readonly conversationsService: AssistantConversationsService,
    configService: ConfigService,
    @Optional() private readonly assetsService?: AssetsService,
    @Optional() private readonly categoriesService?: CategoriesService,
  ) {
    const config = configService.getOrThrow<AppConfig>('app');
    const ttl = config.assistant.pendingActionTtlMinutes;
    if (!Number.isSafeInteger(ttl) || ttl < 1) {
      throw new Error(
        'ASSISTANT_PENDING_ACTION_TTL_MINUTES must be a positive integer',
      );
    }
    this.ttlMinutes = ttl;
    this.logger = new StructuredLogger({
      logDir: config.logDir,
      logLevel: config.logLevel,
      logRetentionDays: config.logRetentionDays,
    });
  }

  private repository(): Repository<AssistantPendingAction> {
    return this.dataSource.getRepository(AssistantPendingAction);
  }

  /**
   * Validates and stores a write proposal as the conversation's only
   * `pending` row. Any older pending row in the same conversation is marked
   * `superseded` with `resolved_at` in the same transaction; no business data
   * is touched.
   */
  async createProposal(
    input: CreateAssistantPendingActionInput,
  ): Promise<AssistantPendingActionRecord> {
    const operation = validateOperation(input.operation);
    const summary = validateSummary(input.summary);
    const payload = validatePayload(input.payload);
    const targetId = validateTargetId(input.targetId);
    const { userId, conversationId } = input;

    await this.conversationsService.getOwned(userId, conversationId);

    try {
      return await this.dataSource.transaction(async (manager) => {
        await this.lockOwnedConversation(manager, userId, conversationId);

        const now = new Date();
        await manager.getRepository(AssistantPendingAction).update(
          {
            conversationId,
            userId,
            status: AssistantPendingActionStatus.Pending,
          },
          {
            status: AssistantPendingActionStatus.Superseded,
            resolvedAt: now,
            updatedAt: now,
          },
        );

        const rows = await manager.query<PendingActionRow[]>(
          `INSERT INTO "assistant_pending_actions"
             ("id", "conversation_id", "user_id", "operation", "target_id",
              "payload", "summary", "status", "expires_at", "created_at", "updated_at")
           VALUES ($1, $2, $3, $4::assistant_action_type, $5, $6::jsonb, $7,
                   'pending'::assistant_pending_action_status,
                   now() + make_interval(mins => $8), now(), now())
           RETURNING ${PENDING_ACTION_COLUMNS}`,
          [
            uuidv7(),
            conversationId,
            userId,
            operation,
            targetId,
            JSON.stringify(payload),
            summary,
            this.ttlMinutes,
          ],
        );
        const row = rows[0];
        if (!row) {
          throw new Error('Pending action insert returned no row');
        }
        return toPendingActionRecord(row);
      });
    } catch (error) {
      if (isUniquePendingViolation(error)) {
        throw pendingActionConflict();
      }
      throw error;
    }
  }

  /**
   * Atomically cancels an owned, non-expired `pending` proposal. An owned
   * pending proposal past `expires_at` is transitioned to `expired` and then
   * rejected; terminal states are rejected unchanged; missing or foreign rows
   * fail with the same non-disclosing not-found envelope.
   */
  async cancel(
    input: CancelAssistantPendingActionInput,
  ): Promise<AssistantPendingActionRecord> {
    const { userId, conversationId, pendingActionId } = input;
    await this.conversationsService.getOwned(userId, conversationId);
    if (!UUID_PATTERN.test(pendingActionId)) {
      throw pendingActionNotFound();
    }

    const outcome = await this.dataSource.transaction<CancelOutcome>(
      async (manager) => {
        await this.lockOwnedConversation(manager, userId, conversationId);
        const eligibility = await this.lockEligibleAction(manager, {
          userId,
          conversationId,
          id: pendingActionId,
        });
        if (eligibility.outcome !== 'eligible') {
          return eligibility;
        }
        const { row, now } = eligibility;

        const updateResult = await manager.query<[PendingActionRow[], number]>(
          `UPDATE "assistant_pending_actions"
           SET "status" = 'cancelled'::assistant_pending_action_status,
               "resolved_at" = $1,
               "updated_at" = $1
           WHERE "id" = $2
             AND "conversation_id" = $3
             AND "user_id" = $4
             AND "status" = 'pending'::assistant_pending_action_status
             AND "expires_at" > $1
           RETURNING ${PENDING_ACTION_COLUMNS}`,
          [now, pendingActionId, conversationId, userId],
        );
        const updated = updateResult[0][0];
        if (!updated) {
          return { outcome: 'not_pending' };
        }
        await this.appendEventWithManager(
          manager,
          conversationId,
          AssistantMessageKind.Cancellation,
          'User cancelled the pending action.',
          {
            operation: row.operation,
            pendingActionId: row.id,
            status: AssistantPendingActionStatus.Cancelled,
          },
          row.id,
        );
        await this.touchConversationWithManager(
          manager,
          userId,
          conversationId,
        );
        return { outcome: 'cancelled', record: toPendingActionRecord(updated) };
      },
    );

    if (outcome.outcome === 'cancelled') {
      return outcome.record;
    }
    if (outcome.outcome === 'expired') {
      throw pendingActionExpired();
    }
    if (outcome.outcome === 'not_pending') {
      throw pendingActionNotPending();
    }
    throw pendingActionNotFound();
  }

  /**
   * Executes one owned, non-expired `pending` proposal exactly once. In a
   * single transaction the row is atomically transitioned to `executed` only
   * while still `pending`, the stored payload is re-validated against the
   * operation's contract, the matching existing assets/categories service
   * applies the change on the same transaction manager, the result is stored,
   * and `confirmation` + `result` events are appended. Any rejection rolls the
   * transaction back and records the action as `failed` in a separate
   * committed write with the real reason. Emits one assistant-marked
   * StructuredLogger entry for the executed or failed outcome.
   */
  async confirm(
    input: ConfirmAssistantPendingActionInput,
  ): Promise<AssistantPendingActionRecord> {
    const { userId, conversationId, pendingActionId, context } = input;
    if (
      context?.actorRole !== undefined &&
      context.actorRole !== 'system_admin'
    ) {
      throw new ForbiddenException({
        code: 'NOT_AUTHORIZED',
        message: 'Not authorized',
      });
    }
    await this.conversationsService.getOwned(userId, conversationId);
    if (!UUID_PATTERN.test(pendingActionId)) {
      throw pendingActionNotFound();
    }
    const dependencies = this.executionDependencies();

    let outcome: ConfirmOutcome;
    try {
      outcome = await this.dataSource.transaction<ConfirmOutcome>(
        async (manager) => {
          await this.lockOwnedConversation(manager, userId, conversationId);
          const eligibility = await this.lockEligibleAction(manager, {
            userId,
            conversationId,
            id: pendingActionId,
          });
          if (eligibility.outcome !== 'eligible') {
            return eligibility;
          }
          const { row, now } = eligibility;

          const claimResult = await manager.query<[PendingActionRow[], number]>(
            `UPDATE "assistant_pending_actions"
             SET "status" = 'executed'::assistant_pending_action_status,
                 "resolved_at" = $1,
                 "updated_at" = $1
             WHERE "id" = $2
               AND "conversation_id" = $3
               AND "user_id" = $4
               AND "status" = 'pending'::assistant_pending_action_status
               AND "expires_at" > $1
             RETURNING ${PENDING_ACTION_COLUMNS}`,
            [now, pendingActionId, conversationId, userId],
          );
          const claimed = claimResult[0][0];
          if (!claimed) {
            return { outcome: 'not_pending' };
          }

          const mutationContext = this.buildMutationContext(
            { conversationId, pendingActionId, userId },
            context,
          );
          const applied = await this.applyOperation(
            row,
            manager,
            mutationContext,
            dependencies.assets,
            dependencies.categories,
          );

          const resultUpdate = await manager.query<
            [PendingActionRow[], number]
          >(
            `UPDATE "assistant_pending_actions"
             SET "result" = $1::jsonb,
                 "updated_at" = now()
             WHERE "id" = $2
               AND "status" = 'executed'::assistant_pending_action_status
             RETURNING ${PENDING_ACTION_COLUMNS}`,
            [JSON.stringify(applied.result), pendingActionId],
          );
          const executedRow = resultUpdate[0][0];
          if (!executedRow) {
            throw new Error('Pending action result update returned no row');
          }

          await this.appendEventWithManager(
            manager,
            conversationId,
            AssistantMessageKind.Confirmation,
            'User confirmed the pending action.',
            {
              operation: row.operation,
              pendingActionId: row.id,
              status: AssistantPendingActionStatus.Executed,
            },
            row.id,
          );
          await this.appendEventWithManager(
            manager,
            conversationId,
            AssistantMessageKind.Result,
            applied.content,
            {
              operation: row.operation,
              pendingActionId: row.id,
              status: AssistantPendingActionStatus.Executed,
              entityType: applied.entityType,
              entityId: applied.entityId,
              result: applied.result,
            },
            row.id,
          );
          await this.touchConversationWithManager(
            manager,
            userId,
            conversationId,
          );

          return {
            outcome: 'executed',
            record: toPendingActionRecord(executedRow),
            logged: {
              operation: row.operation,
              entityType: applied.entityType,
              targetId: row.targetId,
              entityId: applied.entityId,
              outcome: 'executed',
            },
          };
        },
      );
    } catch (error) {
      outcome = await this.recordExecutionFailure(
        { userId, conversationId, pendingActionId, context },
        error,
      );
    }

    if (outcome.outcome === 'executed' || outcome.outcome === 'failed') {
      this.logExecutionOutcome(outcome.logged, {
        userId,
        conversationId,
        pendingActionId,
        context,
      });
      return outcome.record;
    }
    if (outcome.outcome === 'expired') {
      throw pendingActionExpired();
    }
    if (outcome.outcome === 'not_pending') {
      throw pendingActionNotPending();
    }
    throw pendingActionNotFound();
  }

  /**
   * Atomically transitions the given `pending` row to `expired` when
   * `expires_at <= now`; returns the updated row or null when no transition
   * happened. Used by confirm/cancel/read paths so expired rows cannot act.
   */
  async markExpiredIfNeeded(
    row: AssistantPendingActionRecord,
    now: Date = new Date(),
  ): Promise<AssistantPendingActionRecord | null> {
    if (row.status !== AssistantPendingActionStatus.Pending) {
      return null;
    }
    const expiresAt = new Date(row.expiresAt);
    if (
      Number.isNaN(expiresAt.getTime()) ||
      expiresAt.getTime() > now.getTime()
    ) {
      return null;
    }
    return this.markExpiredWithManager(
      this.dataSource.manager,
      row.id,
      row.userId,
      row.conversationId,
      now,
    );
  }

  async listCurrentForConversation(userId: string, conversationId: string) {
    const where = { userId, conversationId };
    const rows = await this.repository().find({ where });
    const now = new Date();
    let refresh = false;
    for (const row of rows) {
      if (
        row.status === AssistantPendingActionStatus.Pending &&
        row.expiresAt <= now
      ) {
        await this.markExpiredIfNeeded(toRecordFromEntity(row), now);
        refresh = true;
      }
    }
    const current = refresh ? await this.repository().find({ where }) : rows;
    return new Map(
      current.map((row) => [
        row.id,
        {
          status: row.status,
          result: row.result,
          failureReason: row.failureReason,
          expiresAt: row.expiresAt.toISOString(),
        },
      ]),
    );
  }

  /**
   * Returns the owned conversation's current non-expired pending proposal, or
   * null when none exists. An expired pending row is transitioned to
   * `expired` and treated as absent.
   */
  async findPendingForConversation(
    userId: string,
    conversationId: string,
  ): Promise<AssistantPendingActionRecord | null> {
    await this.conversationsService.getOwned(userId, conversationId);
    const row = await this.repository().findOne({
      where: {
        conversationId,
        userId,
        status: AssistantPendingActionStatus.Pending,
      },
      order: { createdAt: 'DESC' },
    });
    if (!row) {
      return null;
    }
    const now = new Date();
    if (row.expiresAt.getTime() <= now.getTime()) {
      await this.markExpiredWithManager(
        this.dataSource.manager,
        row.id,
        row.userId,
        row.conversationId,
        now,
      );
      return null;
    }
    return toRecordFromEntity(row);
  }

  private async lockOwnedConversation(
    manager: EntityManager,
    userId: string,
    conversationId: string,
  ): Promise<void> {
    const owned = await manager.getRepository(AssistantConversation).findOne({
      where: { id: conversationId, userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!owned) {
      throw conversationNotFound();
    }
  }

  private async lockEligibleAction(
    manager: EntityManager,
    where: Pick<AssistantPendingAction, 'id' | 'conversationId' | 'userId'>,
  ): Promise<
    | { outcome: 'eligible'; row: AssistantPendingAction; now: Date }
    | IneligibleAction
  > {
    const row = await manager.getRepository(AssistantPendingAction).findOne({
      where,
      lock: { mode: 'pessimistic_write' },
    });
    if (!row) {
      return { outcome: 'not_found' };
    }
    if (row.status === AssistantPendingActionStatus.Expired) {
      return { outcome: 'expired' };
    }
    if (row.status !== AssistantPendingActionStatus.Pending) {
      return { outcome: 'not_pending' };
    }

    const now = new Date();
    if (row.expiresAt.getTime() <= now.getTime()) {
      await this.markExpiredWithManager(
        manager,
        row.id,
        row.userId,
        row.conversationId,
        now,
      );
      return { outcome: 'expired' };
    }

    return { outcome: 'eligible', row, now };
  }

  private async markExpiredWithManager(
    manager: EntityManager,
    rowId: string,
    userId: string,
    conversationId: string,
    now: Date,
  ): Promise<AssistantPendingActionRecord | null> {
    const updateResult = await manager.query<[PendingActionRow[], number]>(
      `UPDATE "assistant_pending_actions"
       SET "status" = 'expired'::assistant_pending_action_status,
           "resolved_at" = $1,
           "updated_at" = $1
       WHERE "id" = $2
         AND "user_id" = $3
         AND "conversation_id" = $4
         AND "status" = 'pending'::assistant_pending_action_status
         AND "expires_at" <= $1
       RETURNING ${PENDING_ACTION_COLUMNS}`,
      [now, rowId, userId, conversationId],
    );
    const updated = updateResult[0][0];
    return updated ? toPendingActionRecord(updated) : null;
  }

  private executionDependencies(): {
    assets: AssetsService;
    categories: CategoriesService;
  } {
    if (!this.assetsService || !this.categoriesService) {
      throw new Error(
        'AssistantPendingActionsService confirm requires AssetsService and CategoriesService',
      );
    }
    return {
      assets: this.assetsService,
      categories: this.categoriesService,
    };
  }

  private buildMutationContext(
    params: {
      conversationId: string;
      pendingActionId: string;
      userId: string;
    },
    context?: AssistantConfirmContext,
  ): AssetMutationContext & CategoryMutationContext {
    return {
      actorId: params.userId,
      actorRole: 'system_admin',
      requestId: context?.requestId ?? uuidv7(),
      route:
        context?.route ??
        `/api/v1/assistant/conversations/${params.conversationId}/pending-actions/${params.pendingActionId}/confirm`,
      clientIp: context?.clientIp ?? 'unknown',
      method: context?.method ?? 'POST',
      // The assistant service emits one marked outcome entry instead.
      logEvents: false,
    };
  }

  private async applyOperation(
    row: AssistantPendingAction,
    manager: EntityManager,
    context: AssetMutationContext & CategoryMutationContext,
    assets: AssetsService,
    categories: CategoriesService,
  ): Promise<AppliedOperation> {
    const payload = validatePayload(row.payload);
    switch (row.operation) {
      case AssistantActionType.AssetCreate: {
        requireNullTargetId(row.targetId, row.operation);
        const dto = await validatePayloadDto(
          AssistantAssetCreatePayloadDto,
          payload,
        );
        const createDto: CreateAssetInput = {
          name: dto.name,
          categoryId: dto.categoryId,
          status: dto.status as CreateAssetInput['status'],
          location: {
            latitude: dto.location.latitude,
            longitude: dto.location.longitude,
          },
          notes: dto.notes,
        };
        const created = await assets.createAsset(
          createDto,
          null,
          context,
          manager,
        );
        return this.assetResult('created', created);
      }
      case AssistantActionType.AssetUpdate: {
        const targetId = requireTargetId(row.targetId, row.operation);
        const dto = await validatePayloadDto(
          AssistantAssetUpdatePayloadDto,
          payload,
        );
        const updateDto: UpdateAssetInput = {};
        if (dto.name !== undefined) updateDto.name = dto.name;
        if (dto.categoryId !== undefined) updateDto.categoryId = dto.categoryId;
        if (dto.status !== undefined) {
          updateDto.status = dto.status as UpdateAssetInput['status'];
        }
        if (dto.location !== undefined) {
          updateDto.location = {
            latitude: dto.location.latitude,
            longitude: dto.location.longitude,
          };
        }
        if (dto.notes !== undefined) updateDto.notes = dto.notes;
        const updated = await assets.updateAsset(
          targetId,
          updateDto,
          context,
          manager,
        );
        return this.assetResult('updated', updated);
      }
      case AssistantActionType.AssetStatusChange: {
        const targetId = requireTargetId(row.targetId, row.operation);
        const dto = await validatePayloadDto(
          AssistantAssetStatusChangePayloadDto,
          payload,
        );
        const updateDto: UpdateAssetInput = {
          status: dto.status as UpdateAssetInput['status'],
        };
        const updated = await assets.updateAsset(
          targetId,
          updateDto,
          context,
          manager,
        );
        return this.assetResult('status_changed', updated);
      }
      case AssistantActionType.AssetSoftDelete: {
        const targetId = requireTargetId(row.targetId, row.operation);
        validateEmptyPayload(payload);
        await assets.deleteAsset(targetId, context, manager);
        return {
          entityType: 'asset',
          entityId: targetId,
          result: {
            entityType: 'asset',
            entityId: targetId,
            outcome: 'deleted',
          },
          content: `Deleted asset ${targetId}.`,
        };
      }
      case AssistantActionType.CategoryCreate: {
        requireNullTargetId(row.targetId, row.operation);
        const dto = await validatePayloadDto(
          AssistantCategoryCreatePayloadDto,
          payload,
        );
        const createDto: CreateCategoryInput = {
          nameAr: dto.nameAr,
          nameEn: dto.nameEn,
          description: dto.description,
        };
        const created = await categories.createCategory(
          createDto,
          context,
          manager,
        );
        return this.categoryResult('created', created);
      }
      case AssistantActionType.CategoryUpdate: {
        const targetId = requireTargetId(row.targetId, row.operation);
        const dto = await validatePayloadDto(
          AssistantCategoryUpdatePayloadDto,
          payload,
        );
        const updateDto: UpdateCategoryInput = {};
        if (dto.nameAr !== undefined) updateDto.nameAr = dto.nameAr;
        if (dto.nameEn !== undefined) updateDto.nameEn = dto.nameEn;
        if (dto.description !== undefined) {
          updateDto.description = dto.description;
        }
        const updated = await categories.updateCategory(
          targetId,
          updateDto,
          context,
          manager,
        );
        return this.categoryResult('updated', updated);
      }
      case AssistantActionType.CategoryDelete: {
        const targetId = requireTargetId(row.targetId, row.operation);
        validateEmptyPayload(payload);
        await categories.deleteCategory(targetId, context, manager);
        return {
          entityType: 'category',
          entityId: targetId,
          result: {
            entityType: 'category',
            entityId: targetId,
            outcome: 'deleted',
          },
          content: `Deleted category ${targetId}.`,
        };
      }
    }
  }

  private assetResult(
    outcome: 'created' | 'updated' | 'status_changed',
    asset: AssetResponse,
  ): AppliedOperation {
    const verb =
      outcome === 'created'
        ? 'Created'
        : outcome === 'status_changed'
          ? 'Changed status of'
          : 'Updated';
    return {
      entityType: 'asset',
      entityId: asset.id,
      result: {
        entityType: 'asset',
        entityId: asset.id,
        outcome,
        assetNumber: asset.assetNumber,
        name: asset.name,
        status: asset.status,
      },
      content:
        outcome === 'status_changed'
          ? `${verb} asset ${asset.assetNumber} (${asset.name}) to ${asset.status}.`
          : `${verb} asset ${asset.assetNumber} (${asset.name}).`,
    };
  }

  private categoryResult(
    outcome: 'created' | 'updated',
    category: CategoryResponse,
  ): AppliedOperation {
    const verb = outcome === 'created' ? 'Created' : 'Updated';
    return {
      entityType: 'category',
      entityId: category.id,
      result: {
        entityType: 'category',
        entityId: category.id,
        outcome,
        nameAr: category.nameAr,
        nameEn: category.nameEn,
      },
      content: `${verb} category ${category.nameEn} (${category.nameAr}).`,
    };
  }

  private async recordExecutionFailure(
    params: {
      userId: string;
      conversationId: string;
      pendingActionId: string;
      context?: AssistantConfirmContext;
    },
    error: unknown,
  ): Promise<ConfirmOutcome> {
    const { userId, conversationId, pendingActionId } = params;
    const failure = describeFailure(error);
    const now = new Date();

    const failed = await this.dataSource.transaction(
      async (manager): Promise<AssistantPendingActionRecord | null> => {
        await this.lockOwnedConversation(manager, userId, conversationId);
        const updateResult = await manager.query<[PendingActionRow[], number]>(
          `UPDATE "assistant_pending_actions"
           SET "status" = 'failed'::assistant_pending_action_status,
               "failure_reason" = $1,
               "resolved_at" = $2,
               "updated_at" = $2
           WHERE "id" = $3
             AND "conversation_id" = $4
             AND "user_id" = $5
             AND "status" = 'pending'::assistant_pending_action_status
           RETURNING ${PENDING_ACTION_COLUMNS}`,
          [failure.message, now, pendingActionId, conversationId, userId],
        );
        const updated = updateResult[0][0];
        if (!updated) {
          return null;
        }
        await this.appendEventWithManager(
          manager,
          conversationId,
          AssistantMessageKind.Result,
          `The action failed: ${failure.message}`,
          {
            operation: updated.operation,
            pendingActionId: updated.id,
            status: AssistantPendingActionStatus.Failed,
            failureReason: failure.message,
            failureCode: failure.code,
          },
          updated.id,
        );
        await this.touchConversationWithManager(
          manager,
          userId,
          conversationId,
        );
        return toPendingActionRecord(updated);
      },
    );

    if (!failed) {
      throw pendingActionNotPending();
    }

    const entityType = entityTypeForOperation(failed.operation);
    const logged: LoggedExecutionOutcome = {
      operation: failed.operation,
      entityType,
      targetId: failed.targetId,
      entityId: null,
      outcome: 'failed',
      failureReason: failure.message,
      failureCode: failure.code,
    };
    return { outcome: 'failed', record: failed, logged };
  }

  private logExecutionOutcome(
    logged: LoggedExecutionOutcome,
    params: {
      userId: string;
      conversationId: string;
      pendingActionId: string;
      context?: AssistantConfirmContext;
    },
  ): void {
    const { context } = params;
    const event =
      logged.outcome === 'executed'
        ? 'assistant_action_executed'
        : 'assistant_action_failed';
    this.logger.securityEvent(
      event,
      {
        requestId: context?.requestId ?? '',
        method: context?.method ?? 'POST',
        route:
          context?.route ??
          `/api/v1/assistant/conversations/${params.conversationId}/pending-actions/${params.pendingActionId}/confirm`,
        statusCode: logged.outcome === 'executed' ? 200 : 400,
        actorId: params.userId,
        actorRole: 'system_admin',
        source: 'ai_assistant',
        assistantSource: 'ai_assistant',
        operation: logged.operation,
        action: logged.operation,
        entityType: logged.entityType,
        entityId: logged.entityId ?? logged.targetId,
        targetId: logged.targetId,
        outcome: logged.outcome,
        conversationId: params.conversationId,
        pendingActionId: params.pendingActionId,
        ...(logged.failureReason
          ? { failureReason: logged.failureReason }
          : {}),
        ...(logged.failureCode ? { failureCode: logged.failureCode } : {}),
        clientIp: context?.clientIp ?? 'unknown',
      },
      logged.outcome === 'failed' ? 'error' : 'info',
    );
  }

  private async appendEventWithManager(
    manager: EntityManager,
    conversationId: string,
    kind: AssistantMessageKind,
    content: string,
    metadata: Record<string, unknown>,
    pendingActionId: string,
  ): Promise<void> {
    await manager.query(
      `INSERT INTO "assistant_messages"
         ("id", "conversation_id", "kind", "content", "metadata", "pending_action_id", "created_at")
       VALUES ($1, $2, $3::assistant_message_kind, $4, $5::jsonb, $6, now())`,
      [
        uuidv7(),
        conversationId,
        kind,
        content,
        JSON.stringify(metadata),
        pendingActionId,
      ],
    );
  }

  private async touchConversationWithManager(
    manager: EntityManager,
    userId: string,
    conversationId: string,
  ): Promise<void> {
    await manager
      .getRepository(AssistantConversation)
      .update({ id: conversationId, userId }, { updatedAt: new Date() });
  }
}
