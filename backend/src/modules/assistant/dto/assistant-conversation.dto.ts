import { ApiProperty } from '@nestjs/swagger';
import { registerDecorator, type ValidationOptions } from 'class-validator';
import { countCodePoints } from '../../../common/validation/rules';
import { AssistantMessageKind } from '../entities/assistant-message.entity';

/** Maximum length of an assistant conversation title in Unicode code points (DB-019). */
export const ASSISTANT_CONVERSATION_TITLE_MAX_LENGTH = 100;

export type ConversationTitleErrorCode = 'TITLE_REQUIRED' | 'TITLE_LENGTH';

function isMissingTitle(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '')
  );
}

/**
 * Conversation titles are required, trimmed, and 1-100 Unicode code points
 * (DB-019, PRD-053). Shared by the rename DTO and the service.
 */
export function getConversationTitleError(
  value: unknown,
): ConversationTitleErrorCode | null {
  if (isMissingTitle(value)) {
    return 'TITLE_REQUIRED';
  }

  if (typeof value !== 'string') {
    return 'TITLE_LENGTH';
  }

  if (countCodePoints(value.trim()) > ASSISTANT_CONVERSATION_TITLE_MAX_LENGTH) {
    return 'TITLE_LENGTH';
  }

  return null;
}

function IsValidConversationTitle(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (object: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'isValidConversationTitle',
      target: object.constructor,
      propertyName: propertyName.toString(),
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          return getConversationTitleError(value) === null;
        },
        defaultMessage(args?: { value?: unknown }): string {
          return getConversationTitleError(args?.value) ?? '';
        },
      },
    });
  };
}

/** Conversation summary returned by the assistant conversation endpoints. */
export class AssistantConversationResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000501',
  })
  id: string;

  @ApiProperty({
    example: 'Lighting assets in Riyadh',
    description: 'Conversation title (1-100 characters, derived or renamed)',
  })
  title: string;

  @ApiProperty({ format: 'date-time', example: '2026-12-24T08:00:00.000Z' })
  createdAt: string;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-24T08:05:00.000Z',
    description:
      'Last update time (new message, rename, or title defaulting); the list is ordered by this timestamp, newest first',
  })
  updatedAt: string;
}

/** Unpaginated owner-scoped conversation list, newest first. */
export class AssistantConversationListResponseDto {
  @ApiProperty({ type: [AssistantConversationResponseDto] })
  items: AssistantConversationResponseDto[];
}

/** One immutable transcript event of an assistant conversation (DB-020). */
export class AssistantMessageResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000601',
  })
  id: string;

  @ApiProperty({
    example: 1,
    description:
      'Monotonic database-generated insertion order; messages are listed ascending by this value',
  })
  seq: number;

  @ApiProperty({
    enum: AssistantMessageKind,
    example: AssistantMessageKind.UserMessage,
  })
  kind: AssistantMessageKind;

  @ApiProperty({
    example: 'Show lighting assets in Riyadh',
    description:
      'User message text, assistant reply text, proposal summary, decision, result text, or localized error text',
  })
  content: string;

  @ApiProperty({
    type: Object,
    nullable: true,
    description:
      'Optional structured event data with secret-like values removed; null when absent. Proposals include current status, result, failureReason and expiresAt on read',
  })
  metadata: Record<string, unknown> | null;

  @ApiProperty({
    format: 'uuid',
    nullable: true,
    type: String,
    example: null,
    description:
      'Pending write action linked to a proposal, decision, or result event; null otherwise',
  })
  pendingActionId: string | null;

  @ApiProperty({ format: 'date-time', example: '2026-12-24T08:00:00.000Z' })
  createdAt: string;
}

/** Owner-scoped conversation transcript in ascending `seq` order. */
export class AssistantMessageListResponseDto {
  @ApiProperty({ type: [AssistantMessageResponseDto] })
  items: AssistantMessageResponseDto[];
}

/** Rename payload for an owned assistant conversation (PRD-053, DB-019). */
export class RenameAssistantConversationDto {
  @ApiProperty({
    example: 'Lighting assets in Riyadh',
    description:
      'New conversation title (trimmed, 1-100 characters; whitespace-only is rejected)',
  })
  @IsValidConversationTitle()
  title: string;
}
