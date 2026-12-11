import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
  UpdateDateColumn,
  type ValueTransformer,
} from 'typeorm';
import { uuidv7 } from 'uuidv7';

/** The three asset statuses (DB-005, PRD-014); new assets default to `good`. */
export enum AssetStatus {
  Good = 'good',
  NeedsMaintenance = 'needs_maintenance',
  OutOfService = 'out_of_service',
}

/** GeoJSON Point: coordinates are `[longitude, latitude]` (WGS 84 / SRID 4326). */
export interface GeoJsonPoint {
  type: 'Point';
  coordinates: [number, number];
}

/**
 * TypeORM reads spatial columns back as `ST_AsGeoJSON(...)::json`, so the
 * driver already yields a GeoJSON object. This transformer keeps the column
 * typed as a GeoJSON point and tolerates a JSON string from other paths.
 */
export const geoJsonPointTransformer: ValueTransformer = {
  to: (value: GeoJsonPoint): GeoJsonPoint => value,
  from: (value: GeoJsonPoint | string): GeoJsonPoint =>
    typeof value === 'string' ? (JSON.parse(value) as GeoJsonPoint) : value,
};

/**
 * A field asset. IDs are app-generated UUID v7 values (DB-001). `asset_number`
 * is assigned by the database from `asset_number_seq` and is never written by
 * the application (DB-002). `location` is a `geography(Point,4326)` exposed as
 * GeoJSON (DB-006). Foreign keys are plain columns: services use other
 * modules' exported services instead of their entities (ARCH-006).
 */
@Entity({ name: 'assets' })
@Index('uix_assets_asset_number', ['assetNumber'], { unique: true })
@Index('ix_assets_category_id', ['categoryId'])
@Index('ix_assets_status', ['status'])
@Index('ix_assets_created_by', ['createdByUserId'])
@Index('gix_assets_location', ['location'], { type: 'gist' })
@Index('gin_assets_name_trgm', { synchronize: false })
export class Asset {
  @PrimaryColumn('uuid')
  id: string;

  @Column({
    name: 'asset_number',
    type: 'text',
    insert: false,
    update: false,
    default: () => "'AST-' || lpad(nextval('asset_number_seq')::text, 6, '0')",
  })
  assetNumber: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ name: 'category_id', type: 'uuid' })
  categoryId: string;

  @Column({
    type: 'enum',
    enum: AssetStatus,
    enumName: 'asset_status',
    default: AssetStatus.Good,
  })
  status: AssetStatus;

  @Column({
    type: 'geography',
    spatialFeatureType: 'Point',
    srid: 4326,
    transformer: geoJsonPointTransformer,
  })
  location: GeoJsonPoint;

  @Column({ name: 'photo_path', type: 'text' })
  photoPath: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'created_by_user_id', type: 'uuid' })
  createdByUserId: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @BeforeInsert()
  generateId(): void {
    this.id ??= uuidv7();
  }
}
