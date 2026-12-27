import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, type Repository } from 'typeorm';
import { uuidv7 } from 'uuidv7';
import {
  ASSISTANT_CONVERSATION_TITLE_MAX_LENGTH,
  getConversationTitleError,
} from '../dto/assistant-conversation.dto';
import { AssistantConversation } from '../entities/assistant-conversation.entity';
import {
  AssistantMessage,
  AssistantMessageKind,
} from '../entities/assistant-message.entity';
import { AssistantPendingAction } from '../entities/assistant-pending-action.entity';

/** Owner-visible conversation fields returned by the conversation endpoints. */
export interface AssistantConversationRecord {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

/** Owner-scoped conversation list ordered newest first. */
export interface AssistantConversationList {
  items: AssistantConversationRecord[];
}

/** Identifiers returned by the atomic create-with-first-message helper. */
export interface AssistantConversationMessageIds {
  conversationId: string;
  messageId: string;
}

/**
 * Shared non-disclosing not-found failure: missing and foreign-owned
 * conversations produce the exact same envelope (PRD-053, ARCH-061).
 */
export function conversationNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'CONVERSATION_NOT_FOUND',
    message: 'Conversation not found',
  });
}

function titleValidationError(
  code: string,
  message: string,
): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: 'Validation failed',
    details: [
      {
        field: 'title',
        code,
        message,
      },
    ],
  });
}

function messageValidationError(
  code: string,
  message: string,
): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: 'Validation failed',
    details: [
      {
        field: 'message',
        code,
        message,
      },
    ],
  });
}

function validateConversationTitle(title: unknown): string {
  const error = getConversationTitleError(title);
  if (error === 'TITLE_REQUIRED') {
    throw titleValidationError('TITLE_REQUIRED', 'Title is required');
  }
  if (error === 'TITLE_LENGTH') {
    throw titleValidationError(
      'TITLE_LENGTH',
      `Title must be at most ${ASSISTANT_CONVERSATION_TITLE_MAX_LENGTH} characters`,
    );
  }
  return (title as string).trim();
}

function validateFirstMessageText(text: unknown): string {
  if (typeof text !== 'string') {
    throw messageValidationError('MESSAGE_INVALID', 'Message must be a string');
  }
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    throw messageValidationError('MESSAGE_REQUIRED', 'Message is required');
  }
  return trimmed;
}

/** DB-019 derived title: trimmed first message truncated to 100 code points. */
export function deriveConversationTitle(text: string): string {
  return Array.from(text.trim())
    .slice(0, ASSISTANT_CONVERSATION_TITLE_MAX_LENGTH)
    .join('')
    .trim();
}

function toIsoString(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function toConversationRecord(
  row: AssistantConversation,
): AssistantConversationRecord {
  return {
    id: row.id,
    title: row.title,
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

/**
 * Owner-scoped assistant conversation persistence (DB-019, TDR-029,
 * ARCH-061). Every query and mutation is scoped by the authenticated user id,
 * and missing or foreign-owned conversations fail with the same non-disclosing
 * not-found envelope. No method calls the model or requires assistant
 * configuration.
 */
@Injectable()
export class AssistantConversationsService {
  constructor(@Inject(DataSource) private readonly dataSource: DataSource) {}

  private repository(): Repository<AssistantConversation> {
    return this.dataSource.getRepository(AssistantConversation);
  }

  /** Lists the caller's conversations ordered by `updated_at DESC`. */
  async list(userId: string): Promise<AssistantConversationList> {
    const rows = await this.repository().find({
      where: { userId },
      order: { updatedAt: 'DESC', id: 'DESC' },
    });
    return { items: rows.map(toConversationRecord) };
  }

  /**
   * Returns one owned conversation or throws the shared not-found envelope
   * when it is missing or belongs to another user.
   */
  async getOwned(
    userId: string,
    conversationId: string,
  ): Promise<AssistantConversationRecord> {
    const row = await this.repository().findOne({
      where: { id: conversationId, userId },
    });
    if (!row) {
      throw conversationNotFound();
    }
    return toConversationRecord(row);
  }

  /**
   * Validates and saves a trimmed non-empty title of at most 100 code points
   * and updates `updated_at`.
   */
  async rename(
    userId: string,
    conversationId: string,
    title: string,
  ): Promise<AssistantConversationRecord> {
    const normalized = validateConversationTitle(title);
    const result = await this.repository().update(
      { id: conversationId, userId },
      { title: normalized, updatedAt: new Date() },
    );
    if (!result.affected) {
      throw conversationNotFound();
    }

    const row = await this.repository().findOne({
      where: { id: conversationId, userId },
    });
    if (!row) {
      throw conversationNotFound();
    }
    return toConversationRecord(row);
  }

  /**
   * Permanently deletes an owned conversation, its messages, and its pending
   * actions in one transaction following the FK child-before-parent order
   * (DB-020, DB-021). A missing or foreign conversation changes nothing.
   */
  async delete(userId: string, conversationId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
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

      await manager.getRepository(AssistantMessage).delete({ conversationId });
      await manager
        .getRepository(AssistantPendingAction)
        .delete({ conversationId });
      await conversationRepository.delete({ id: conversationId, userId });
    });
  }

  /**
   * Atomically inserts a new conversation with a DB-019 derived title and its
   * first `user_message` event (ARCH-063). Invalid/empty text is rejected
   * before any row is created; no model call or assistant output happens here.
   */
  async createWithFirstMessage(
    userId: string,
    text: string,
  ): Promise<AssistantConversationMessageIds> {
    const content = validateFirstMessageText(text);
    const title = deriveConversationTitle(content);

    return this.dataSource.transaction(async (manager) => {
      const conversationRepository = manager.getRepository(
        AssistantConversation,
      );
      const conversation = conversationRepository.create({
        userId,
        title,
        opencodeSessionId: null,
      });
      const savedConversation = await conversationRepository.save(conversation);

      const messageId = uuidv7();
      await manager.query(
        `INSERT INTO "assistant_messages"
           ("id", "conversation_id", "kind", "content", "metadata", "pending_action_id", "created_at")
         VALUES ($1, $2, $3::assistant_message_kind, $4, NULL, NULL, now())`,
        [
          messageId,
          savedConversation.id,
          AssistantMessageKind.UserMessage,
          content,
        ],
      );

      return { conversationId: savedConversation.id, messageId };
    });
  }
}
