import { AssistantPendingActionsService } from './assistant-pending-actions.service';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DataSource, type EntityManager, type Repository } from 'typeorm';
import { uuidv7 } from 'uuidv7';
import { AssistantConversation } from '../entities/assistant-conversation.entity';
import {
  AssistantMessage,
  AssistantMessageKind,
} from '../entities/assistant-message.entity';
import { sanitizeMemorySummary } from './assistant-memory.service';
import {
  AssistantConversationsService,
  conversationNotFound,
} from './assistant-conversations.service';

/** Owner-visible transcript event fields returned by the messages endpoint. */
export interface AssistantMessageRecord {
  id: string;
  seq: number;
  kind: AssistantMessageKind;
  content: string;
  metadata: Record<string, unknown> | null;
  pendingActionId: string | null;
  createdAt: string;
}

/** Owner-scoped conversation transcript in ascending `seq` order. */
export interface AssistantMessageList {
  items: AssistantMessageRecord[];
}

/** Input accepted when appending one immutable transcript event. */
export interface AppendAssistantMessageInput {
  kind: AssistantMessageKind;
  content: string;
  metadata?: Record<string, unknown> | null;
  pendingActionId?: string | null;
}

interface MessageRow {
  id: string;
  seq: string | number;
  kind: AssistantMessageKind;
  content: string;
  metadata: Record<string, unknown> | null;
  pendingActionId: string | null;
  createdAt: Date | string;
}

const MESSAGE_KINDS = new Set<string>(Object.values(AssistantMessageKind));

function messageValidationError(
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

function validateKind(kind: unknown): AssistantMessageKind {
  if (typeof kind !== 'string' || !MESSAGE_KINDS.has(kind)) {
    throw messageValidationError(
      'kind',
      'MESSAGE_KIND_INVALID',
      'Message kind is invalid',
    );
  }
  return kind as AssistantMessageKind;
}

function validateContent(content: unknown): string {
  if (typeof content !== 'string') {
    throw messageValidationError(
      'content',
      'MESSAGE_CONTENT_INVALID',
      'Message content must be a string',
    );
  }
  return content;
}

function sanitizeMetadataValue(value: unknown): unknown {
  if (typeof value === 'string') {
    return sanitizeMemorySummary(value);
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeMetadataValue);
  }
  if (value !== null && typeof value === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(
      value as Record<string, unknown>,
    )) {
      sanitized[key] = sanitizeMetadataValue(nested);
    }
    return sanitized;
  }
  return value;
}

/**
 * Sanitizes structured event metadata recursively so secret-like values are
 * replaced before storage (DB-020: metadata never contains secrets).
 */
function sanitizeMetadata(metadata: unknown): Record<string, unknown> | null {
  if (metadata === null || metadata === undefined) {
    return null;
  }
  if (typeof metadata !== 'object' || Array.isArray(metadata)) {
    throw messageValidationError(
      'metadata',
      'MESSAGE_METADATA_INVALID',
      'Message metadata must be an object',
    );
  }
  return sanitizeMetadataValue(metadata) as Record<string, unknown>;
}

function toIsoString(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function toMessageRecord(row: {
  id: string;
  seq: string | number;
  kind: AssistantMessageKind;
  content: string;
  metadata: Record<string, unknown> | null;
  pendingActionId: string | null;
  createdAt: Date | string;
}): AssistantMessageRecord {
  return {
    id: row.id,
    seq: Number(row.seq),
    kind: row.kind,
    content: row.content,
    metadata: row.metadata,
    pendingActionId: row.pendingActionId,
    createdAt: toIsoString(row.createdAt),
  };
}

/**
 * Append-only owner-scoped assistant transcript storage (DB-020, TDR-029,
 * ARCH-061). Existing message rows are never updated or deleted here; they are
 * removed only when their conversation is deleted.
 */
@Injectable()
export class AssistantMessagesService {
  constructor(
    @Inject(DataSource) private readonly dataSource: DataSource,
    private readonly pending: AssistantPendingActionsService,
    private readonly conversationsService: AssistantConversationsService,
  ) {}

  private repository(): Repository<AssistantMessage> {
    return this.dataSource.getRepository(AssistantMessage);
  }

  /**
   * Verifies conversation ownership, then returns its messages in ascending
   * `seq` order. Missing and foreign conversations fail identically.
   */
  async listOwned(
    userId: string,
    conversationId: string,
  ): Promise<AssistantMessageList> {
    await this.conversationsService.getOwned(userId, conversationId);
    const rows = await this.repository().find({
      where: { conversationId },
      order: { seq: 'ASC' },
    });
    const items = rows.map(toMessageRecord);
    if (items.some((item) => item.kind === AssistantMessageKind.Proposal)) {
      const actions = await this.pending.listCurrentForConversation(
        userId,
        conversationId,
      );
      for (const item of items) {
        if (item.kind !== AssistantMessageKind.Proposal) continue;
        const id = item.pendingActionId ?? item.metadata?.pendingActionId;
        const current = typeof id === 'string' ? actions.get(id) : undefined;
        item.metadata = {
          ...item.metadata,
          ...(current
            ? sanitizeMetadata(current)
            : { status: null, result: null, failureReason: null }),
        };
      }
    }
    return { items };
  }

  /**
   * Appends one immutable transcript event for an owned conversation and
   * updates the conversation's `updated_at` inside the same transaction.
   */
  async appendEvent(
    userId: string,
    conversationId: string,
    event: AppendAssistantMessageInput,
  ): Promise<AssistantMessageRecord> {
    const kind = validateKind(event.kind);
    const content = validateContent(event.content);
    const metadata = sanitizeMetadata(event.metadata);
    const pendingActionId = event.pendingActionId ?? null;
    const messageId = uuidv7();

    return this.dataSource.transaction(async (manager) => {
      const conversationRepository = manager.getRepository(
        AssistantConversation,
      );
      const owned = await conversationRepository.findOne({
        where: { id: conversationId, userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!owned) {
        throw conversationNotFound();
      }

      const rows = await manager.query<MessageRow[]>(
        `INSERT INTO "assistant_messages"
           ("id", "conversation_id", "kind", "content", "metadata", "pending_action_id", "created_at")
         VALUES ($1, $2, $3::assistant_message_kind, $4, $5::jsonb, $6, now())
         RETURNING "id", "seq", "kind", "content", "metadata",
                   "pending_action_id" AS "pendingActionId",
                   "created_at" AS "createdAt"`,
        [
          messageId,
          conversationId,
          kind,
          content,
          metadata === null ? null : JSON.stringify(metadata),
          pendingActionId,
        ],
      );
      const row = rows[0];
      if (!row) {
        throw new Error('Message insert returned no row');
      }

      await this.touchConversationWithManager(manager, userId, conversationId);
      return toMessageRecord(row);
    });
  }

  /** Updates an owned conversation's `updated_at` to now. */
  async touchConversation(
    userId: string,
    conversationId: string,
  ): Promise<void> {
    const result = await this.dataSource
      .getRepository(AssistantConversation)
      .update({ id: conversationId, userId }, { updatedAt: new Date() });
    if (!result.affected) {
      throw conversationNotFound();
    }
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
