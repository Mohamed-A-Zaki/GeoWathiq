import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
} from 'typeorm';
import { uuidv7 } from 'uuidv7';

/** The seven assistant conversation event kinds (DB-020, PRD-052/053/056). */
export enum AssistantMessageKind {
  UserMessage = 'user_message',
  AssistantMessage = 'assistant_message',
  Proposal = 'proposal',
  Confirmation = 'confirmation',
  Cancellation = 'cancellation',
  Result = 'result',
  Error = 'error',
}

/**
 * An append-only event in an assistant conversation (DB-020). IDs are
 * app-generated UUID v7 values (DB-001); timestamps are `timestamptz` in UTC
 * (DB-008). `seq` is a database-generated identity value used only for
 * deterministic ordering and is never written by the application.
 * Foreign keys are plain columns: services use other modules' exported
 * services instead of their entities (ARCH-006).
 */
@Entity({ name: 'assistant_messages' })
@Index('ix_assistant_messages_conversation_seq', ['conversationId', 'seq'])
@Index('ix_assistant_messages_pending_action_id', ['pendingActionId'], {
  where: '"pending_action_id" IS NOT NULL',
})
@Index('uix_assistant_messages_seq', ['seq'], { unique: true })
export class AssistantMessage {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'conversation_id', type: 'uuid' })
  conversationId: string;

  @Column({
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
    insert: false,
    update: false,
  })
  seq: string;

  @Column({
    type: 'enum',
    enum: AssistantMessageKind,
    enumName: 'assistant_message_kind',
  })
  kind: AssistantMessageKind;

  @Column({ type: 'text', default: '' })
  content: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @Column({ name: 'pending_action_id', type: 'uuid', nullable: true })
  pendingActionId: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @BeforeInsert()
  generateId(): void {
    this.id ??= uuidv7();
  }
}
