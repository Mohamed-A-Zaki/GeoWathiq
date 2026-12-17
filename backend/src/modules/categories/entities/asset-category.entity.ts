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
 * An asset category with required bilingual names (DB-017). IDs are
 * app-generated UUID v7 values (DB-001); timestamps are `timestamptz` in UTC
 * (DB-008).
 */
@Entity({ name: 'asset_categories' })
@Index('uix_asset_categories_name_ar', ['nameAr'], { unique: true })
@Index('uix_asset_categories_name_en_lower', { synchronize: false })
export class AssetCategory {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'name_ar', type: 'text' })
  nameAr: string;

  @Column({ name: 'name_en', type: 'text' })
  nameEn: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @BeforeInsert()
  generateId(): void {
    this.id ??= uuidv7();
  }
}
