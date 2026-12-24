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

/** The seven fixed assistant write operations (DB-021, PRD-051/052). */
export enum AssistantActionType {
  AssetCreate = 'asset_create',
  AssetUpdate = 'asset_update',
  AssetStatusChange = 'asset_status_change',
  AssetSoftDelete = 'asset_soft_delete',
  CategoryCreate = 'category_create',
  CategoryUpdate = 'category_update',
  CategoryDelete = 'category_delete',
}

/** The six pending-action lifecycle states (DB-021, TDR-028). */
export enum AssistantPendingActionStatus {
  Pending = 'pending',
  Executed = 'executed',
  Failed = 'failed',
  Cancelled = 'cancelled',
  Superseded = 'superseded',
  Expired = 'expired',
}

/**
 * A validated assistant write proposal awaiting explicit confirmation
 * (DB-021). IDs are app-generated UUID v7 values (DB-001); timestamps are
 * `timestamptz` in UTC (DB-008). Only one `pending` row may exist per
 * conversation (partial unique index), and the database default expiry is 30
 * minutes. `payload` is the proposed operation data; `result` is the actual
 * outcome after confirmation. Foreign keys are plain columns: services use
 * other modules' exported services instead of their entities (ARCH-006).
 */
@Entity({ name: 'assistant_pending_actions' })
@Index('uix_assistant_pending_actions_one_pending', ['conversationId'], {
  unique: true,
  where: '"status" = \'pending\'',
})
@Index('ix_assistant_pending_actions_user_status', ['userId', 'status'])
@Index('ix_assistant_pending_actions_conversation_id', ['conversationId'])
@Index('ix_assistant_pending_actions_expires_at', ['expiresAt'], {
  where: '"status" = \'pending\'',
})
export class AssistantPendingAction {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'conversation_id', type: 'uuid' })
  conversationId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({
    type: 'enum',
    enum: AssistantActionType,
    enumName: 'assistant_action_type',
  })
  operation: AssistantActionType;

  @Column({ name: 'target_id', type: 'uuid', nullable: true })
  targetId: string | null;

  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({ type: 'text' })
  summary: string;

  @Column({
    type: 'enum',
    enum: AssistantPendingActionStatus,
    enumName: 'assistant_pending_action_status',
    default: AssistantPendingActionStatus.Pending,
  })
  status: AssistantPendingActionStatus;

  @Column({ type: 'jsonb', nullable: true })
  result: Record<string, unknown> | null;

  @Column({ name: 'failure_reason', type: 'text', nullable: true })
  failureReason: string | null;

  @Column({
    name: 'expires_at',
    type: 'timestamptz',
    default: () => "now() + interval '30 minutes'",
  })
  expiresAt: Date;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @BeforeInsert()
  generateId(): void {
    this.id ??= uuidv7();
  }
}
