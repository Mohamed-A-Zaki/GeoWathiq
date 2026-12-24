import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { uuidv7 } from 'uuidv7';

/**
 * A private per-user AI assistant conversation (DB-019). IDs are app-generated
 * UUID v7 values (DB-001); timestamps are `timestamptz` in UTC (DB-008).
 * PostgreSQL is the source of truth for conversations and their messages
 * (TDR-029); `opencode_session_id` is a mapped execution detail, never exposed
 * to users. Foreign keys are plain columns: services use other modules'
 * exported services instead of their entities (ARCH-006).
 */
@Entity({ name: 'assistant_conversations' })
@Index('ix_assistant_conversations_user_updated', { synchronize: false })
@Index('uix_assistant_conversations_opencode_session', ['opencodeSessionId'], {
  unique: true,
  where: '"opencode_session_id" IS NOT NULL',
})
@Index('ix_assistant_conversations_user_id', ['userId'])
export class AssistantConversation {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ name: 'opencode_session_id', type: 'text', nullable: true })
  opencodeSessionId: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @BeforeInsert()
  generateId(): void {
    this.id ??= uuidv7();
  }
}
