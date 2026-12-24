import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * The shared assistant memory summary for one user (DB-022, TDR-030). Keyed
 * by the owner's user id; a missing row is equivalent to an empty summary.
 * Timestamps are `timestamptz` in UTC (DB-008). Foreign keys are plain
 * columns: services use other modules' exported services instead of their
 * entities (ARCH-006).
 */
@Entity({ name: 'assistant_memories' })
export class AssistantMemory {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'text', default: '' })
  summary: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
