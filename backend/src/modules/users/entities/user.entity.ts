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

/** The two system roles (DB-005, PRD-001). */
export enum UserRole {
  SystemAdmin = 'system_admin',
  Viewer = 'viewer',
}

/** The two account statuses (DB-005, PRD-003, PRD-047). */
export enum AccountStatus {
  Active = 'active',
  Inactive = 'inactive',
}

/**
 * A system account. IDs are app-generated UUID v7 values (DB-001); timestamps
 * are `timestamptz` in UTC (DB-008). There is no email or forced-password-change
 * flag in v2 (DB-016).
 */
@Entity({ name: 'users' })
@Index('uix_users_username_lower', { synchronize: false })
export class User {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text' })
  username: string;

  @Column({ name: 'password_hash', type: 'text' })
  passwordHash: string;

  @Column({ type: 'enum', enum: UserRole, enumName: 'user_role' })
  role: UserRole;

  @Column({
    type: 'enum',
    enum: AccountStatus,
    enumName: 'account_status',
    default: AccountStatus.Active,
  })
  status: AccountStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @BeforeInsert()
  generateId(): void {
    this.id ??= uuidv7();
  }
}
