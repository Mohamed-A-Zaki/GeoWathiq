import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsUUID, ValidateIf } from 'class-validator';
import {
  IsValidAssetLocation,
  IsValidAssetName,
  IsValidAssetNotes,
  IsValidCategoryDescription,
  IsValidCategoryNameAr,
  IsValidCategoryNameEn,
} from '../../../common/validation';
import {
  AssistantActionType,
  AssistantPendingActionStatus,
} from '../entities/assistant-pending-action.entity';

/** Asset status values accepted by assistant write payloads (PRD-014). */
export const ASSISTANT_ASSET_STATUSES = [
  'good',
  'needs_maintenance',
  'out_of_service',
] as const;

export type AssistantAssetStatus = (typeof ASSISTANT_ASSET_STATUSES)[number];

/** Asset location payload shape shared with the assets module DTO (PRD-021). */
export class AssistantAssetLocationPayloadDto {
  @ApiProperty({ example: 24.7136 })
  latitude: number;

  @ApiProperty({ example: 46.6753 })
  longitude: number;
}

/**
 * Canonical `asset_create` pending-action payload (TASK-068, TASK-070). Field
 * names and rules match the existing asset creation DTO; no photo is carried
 * by a write proposal.
 */
export class AssistantAssetCreatePayloadDto {
  @ApiProperty({ example: 'Street light 1' })
  @IsValidAssetName()
  name: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('all', { message: 'CATEGORY_ID_INVALID' })
  categoryId: string;

  @ApiPropertyOptional({ enum: ASSISTANT_ASSET_STATUSES })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(ASSISTANT_ASSET_STATUSES, { message: 'ASSET_STATUS_INVALID' })
  status?: AssistantAssetStatus;

  @ApiProperty({ type: AssistantAssetLocationPayloadDto })
  @IsValidAssetLocation()
  location: AssistantAssetLocationPayloadDto;

  @ApiPropertyOptional({ nullable: true, maxLength: 1_000 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidAssetNotes()
  notes?: string | null;
}

/** Canonical `asset_update` payload: at least one editable asset field. */
export class AssistantAssetUpdatePayloadDto {
  @ApiPropertyOptional({ example: 'Street light 1 - updated' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidAssetName()
  name?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID('all', { message: 'CATEGORY_ID_INVALID' })
  categoryId?: string;

  @ApiPropertyOptional({ enum: ASSISTANT_ASSET_STATUSES })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(ASSISTANT_ASSET_STATUSES, { message: 'ASSET_STATUS_INVALID' })
  status?: AssistantAssetStatus;

  @ApiPropertyOptional({ type: AssistantAssetLocationPayloadDto })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidAssetLocation()
  location?: AssistantAssetLocationPayloadDto;

  @ApiPropertyOptional({ nullable: true, maxLength: 1_000 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidAssetNotes()
  notes?: string | null;
}

/** Canonical `asset_status_change` payload: exactly the new status. */
export class AssistantAssetStatusChangePayloadDto {
  @ApiProperty({ enum: ASSISTANT_ASSET_STATUSES })
  @IsIn(ASSISTANT_ASSET_STATUSES, { message: 'ASSET_STATUS_INVALID' })
  status: AssistantAssetStatus;
}

/** Canonical `category_create` payload; field names match the category DTO. */
export class AssistantCategoryCreatePayloadDto {
  @ApiProperty({ example: 'أعمدة الإنارة' })
  @IsValidCategoryNameAr()
  nameAr: string;

  @ApiProperty({ example: 'Light poles' })
  @IsValidCategoryNameEn()
  nameEn: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 500 })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsValidCategoryDescription()
  description?: string | null;
}

/** Canonical `category_update` payload: at least one editable field. */
export class AssistantCategoryUpdatePayloadDto {
  @ApiPropertyOptional({ example: 'أعمدة الإنارة' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidCategoryNameAr()
  nameAr?: string;

  @ApiPropertyOptional({ example: 'Light poles' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidCategoryNameEn()
  nameEn?: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 500 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidCategoryDescription()
  description?: string | null;
}

/** Canonical payload for delete operations: no fields are accepted. */
export class AssistantEmptyPayloadDto {}

/**
 * Owner-visible pending-action fields shared by the lifecycle service and the
 * confirm/cancel API contract (DB-021, TDR-028).
 */
export class AssistantPendingActionResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000701',
  })
  id: string;

  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000501',
  })
  conversationId: string;

  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000401',
    description: 'Owner user id of the pending action',
  })
  userId: string;

  @ApiProperty({
    enum: AssistantActionType,
    example: AssistantActionType.AssetUpdate,
    description: 'Exact supported write operation proposed by the assistant',
  })
  operation: AssistantActionType;

  @ApiProperty({
    format: 'uuid',
    nullable: true,
    type: String,
    example: null,
    description:
      'Existing asset or category id targeted by the proposal, or null for a create operation',
  })
  targetId: string | null;

  @ApiProperty({
    type: Object,
    description:
      'Validated proposed operation data; never executed at proposal time',
  })
  payload: Record<string, unknown>;

  @ApiProperty({
    example: 'Update lighting asset AST-000001 status to needs maintenance',
    description: 'Human-readable summary shown with the pending proposal',
  })
  summary: string;

  @ApiProperty({
    enum: AssistantPendingActionStatus,
    example: AssistantPendingActionStatus.Pending,
  })
  status: AssistantPendingActionStatus;

  @ApiProperty({
    type: Object,
    nullable: true,
    description:
      'Stored outcome after a confirmed execution; null before execution',
  })
  result: Record<string, unknown> | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Reason a confirmed action failed; null otherwise',
  })
  failureReason: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-24T08:30:00.000Z',
    description:
      'When the pending proposal expires (created time plus the configured TTL)',
  })
  expiresAt: string;

  @ApiProperty({
    format: 'date-time',
    nullable: true,
    type: String,
    description:
      'When the action entered a terminal state (executed, failed, cancelled, superseded, expired); null while pending',
  })
  resolvedAt: string | null;

  @ApiProperty({ format: 'date-time', example: '2026-12-24T08:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ format: 'date-time', example: '2026-12-24T08:00:00.000Z' })
  updatedAt: string;
}
