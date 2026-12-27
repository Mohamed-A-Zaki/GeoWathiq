import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiExtension,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiProduces,
  ApiResponse,
  ApiServiceUnavailableResponse,
  ApiUnauthorizedResponse,
  ApiProperty,
  ApiPropertyOptional,
  getSchemaPath,
} from '@nestjs/swagger';
import { registerDecorator, type ValidationOptions } from 'class-validator';
import {
  AssistantActionType,
  AssistantPendingActionStatus,
} from '../entities/assistant-pending-action.entity';
import {
  ASSISTANT_SSE_EVENT_NAMES,
  ASSISTANT_SSE_EVENTS,
} from '../sse/assistant-sse-writer';

export type AssistantMessageValidationErrorCode =
  'MESSAGE_REQUIRED' | 'MESSAGE_INVALID';

/**
 * Validates the user message text accepted by the SSE turn endpoints
 * (PRD-053, TASK-073). It matches the existing turn helper: any non-empty
 * string after trimming is accepted and no numeric maximum is invented.
 */
export function getAssistantMessageError(
  value: unknown,
): AssistantMessageValidationErrorCode | null {
  if (typeof value !== 'string') {
    return 'MESSAGE_INVALID';
  }
  if (value.trim() === '') {
    return 'MESSAGE_REQUIRED';
  }
  return null;
}

function IsValidAssistantMessage(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (object: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'isValidAssistantMessage',
      target: object.constructor,
      propertyName: propertyName.toString(),
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          return getAssistantMessageError(value) === null;
        },
        defaultMessage(args?: { value?: unknown }): string {
          return getAssistantMessageError(args?.value) ?? '';
        },
      },
    });
  };
}

/** Request body accepted by both SSE turn endpoints (TASK-073). */
export class SendAssistantMessageDto {
  @ApiProperty({
    example: 'Show lighting assets in Riyadh',
    description:
      'User message text; must be a non-empty string after trimming. No numeric maximum length is defined in the approved specs.',
  })
  @IsValidAssistantMessage()
  message: string;
}

/** JSON `data` payload of a `delta` SSE event. */
export class AssistantSseDeltaDataDto {
  @ApiProperty({
    example: 'Lighting assets in Riyadh: 12.',
    description: 'Incremental assistant reply text to append in order.',
  })
  delta: string;
}

/** JSON `data` payload of a `proposal` SSE event (owner-visible fields only). */
export class AssistantSseProposalDataDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000701',
    description: 'Pending action created for the proposed write; not executed.',
  })
  pendingActionId: string;

  @ApiProperty({
    example: 'Update lighting asset AST-000001 status to needs maintenance',
    description: 'Human-readable summary shown with the pending proposal.',
  })
  summary: string;

  @ApiProperty({
    enum: AssistantActionType,
    example: AssistantActionType.AssetUpdate,
    description: 'One of the seven fixed supported write operations.',
  })
  operation: AssistantActionType;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    type: String,
    example: '0192f0c4-0000-7000-8000-000000000401',
    description:
      'Existing asset or category targeted by the proposal, or null for creates.',
  })
  targetId: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-24T08:30:00.000Z',
    description: 'When the pending proposal expires unless resolved.',
  })
  expiresAt: string;

  @ApiProperty({
    enum: AssistantPendingActionStatus,
    example: AssistantPendingActionStatus.Pending,
    description: 'Lifecycle status of the pending action when proposed.',
  })
  status: AssistantPendingActionStatus;
}

/** JSON `data` payload of a `result` SSE event. */
export class AssistantSseResultDataDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000801',
    description: 'Persisted terminal assistant message id.',
  })
  messageId: string;

  @ApiProperty({
    example: 'Lighting assets in Riyadh: 12.',
    description: 'Complete persisted assistant reply text.',
  })
  content: string;
}

/** One field-level validation failure inside the standard error envelope. */
export class AssistantSseErrorDetailDto {
  @ApiProperty({ example: 'message' })
  field: string;

  @ApiProperty({ example: 'MESSAGE_REQUIRED' })
  code: string;

  @ApiProperty({ example: 'Message is required' })
  message: string;
}

/** Standard `{ error: { code, message, details? } }` error body (ARCH-028). */
export class AssistantSseErrorEnvelopeDto {
  @ApiProperty({ type: Object })
  error: {
    code: string;
    message: string;
    details?: AssistantSseErrorDetailDto[];
  };
}

/** JSON `data` payload of the terminal `done` SSE event. */
export class AssistantSseDoneDataDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000501',
    description:
      'Conversation id of the completed turn; for the create route this is the newly created conversation id.',
  })
  conversationId: string;
}

function sseFrame(event: string, payload: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
}

/** Wire-format examples documented for each of the five named SSE events. */
export const ASSISTANT_SSE_EVENT_EXAMPLES = {
  [ASSISTANT_SSE_EVENTS.delta]: {
    summary: 'delta: incremental assistant text',
    value: sseFrame(ASSISTANT_SSE_EVENTS.delta, {
      delta: 'Lighting assets in Riyadh: 12.',
    }),
  },
  [ASSISTANT_SSE_EVENTS.proposal]: {
    summary: 'proposal: pending write action awaiting confirmation',
    value: sseFrame(ASSISTANT_SSE_EVENTS.proposal, {
      pendingActionId: '0192f0c4-0000-7000-8000-000000000701',
      summary: 'Update lighting asset AST-000001 status to needs maintenance',
      operation: AssistantActionType.AssetUpdate,
      targetId: '0192f0c4-0000-7000-8000-000000000401',
      expiresAt: '2026-12-24T08:30:00.000Z',
      status: AssistantPendingActionStatus.Pending,
    }),
  },
  [ASSISTANT_SSE_EVENTS.result]: {
    summary: 'result: persisted terminal assistant message',
    value: sseFrame(ASSISTANT_SSE_EVENTS.result, {
      messageId: '0192f0c4-0000-7000-8000-000000000801',
      content: 'Lighting assets in Riyadh: 12.',
    }),
  },
  [ASSISTANT_SSE_EVENTS.error]: {
    summary: 'error: standard error envelope for a failed turn',
    value: sseFrame(ASSISTANT_SSE_EVENTS.error, {
      error: {
        code: 'ASSISTANT_UNAVAILABLE',
        message:
          'The assistant is currently unavailable. No action was executed.',
      },
    }),
  },
  [ASSISTANT_SSE_EVENTS.done]: {
    summary: 'done: single terminal event',
    value: sseFrame(ASSISTANT_SSE_EVENTS.done, {
      conversationId: '0192f0c4-0000-7000-8000-000000000501',
    }),
  },
};

export const ASSISTANT_SSE_STREAM_DESCRIPTION = [
  'Server-Sent Events response (`text/event-stream`).',
  'Events are separated by a blank line and each has one `event:` line with a JSON `data:` line.',
  `Named events: ${ASSISTANT_SSE_EVENT_NAMES.map((name) => `\`${name}\``).join(', ')}.`,
  '`delta` carries incremental assistant text, `proposal` announces an unexecuted pending write action, `result` carries the persisted terminal assistant message, `error` carries the standard `{ error: { code, message, details? } }` envelope, and `done` is always the single terminal event carrying the conversation id.',
  'Failures before streaming starts return the standard JSON error envelope with the matching 4xx/5xx status and do not start an SSE stream.',
].join(' ');

export interface AssistantSseErrorsOptions {
  readonly includeNotFound?: boolean;
  readonly includeConflict?: boolean;
}

/**
 * Documents the SSE response contract for both turn routes: media type, the
 * event-name extension, and one wire-format example for every named event.
 */
export function ApiAssistantSseStream(): MethodDecorator {
  return applyDecorators(
    ApiExtraModels(
      AssistantSseDeltaDataDto,
      AssistantSseProposalDataDto,
      AssistantSseResultDataDto,
      AssistantSseErrorEnvelopeDto,
      AssistantSseDoneDataDto,
    ),
    ApiExtension('x-sse-events', {
      eventNames: [...ASSISTANT_SSE_EVENT_NAMES],
      terminalEvent: ASSISTANT_SSE_EVENTS.done,
      errorEnvelope: 'standard',
      dataFormat: 'json',
      eventPayloads: {
        delta: { $ref: getSchemaPath(AssistantSseDeltaDataDto) },
        proposal: { $ref: getSchemaPath(AssistantSseProposalDataDto) },
        result: { $ref: getSchemaPath(AssistantSseResultDataDto) },
        error: { $ref: getSchemaPath(AssistantSseErrorEnvelopeDto) },
        done: { $ref: getSchemaPath(AssistantSseDoneDataDto) },
      },
    }),
    ApiProduces('text/event-stream'),
    ApiResponse({
      status: 200,
      description: ASSISTANT_SSE_STREAM_DESCRIPTION,
      content: {
        'text/event-stream': {
          schema: {
            type: 'string',
            description:
              'SSE frames (`event: <name>` and JSON `data: {...}` separated by blank lines), ending with exactly one `done` event.',
          },
          examples: ASSISTANT_SSE_EVENT_EXAMPLES,
        },
      },
    }),
  );
}

/**
 * Documents the request body and standard pre-stream JSON error envelope for
 * the SSE turn routes. Missing/foreign conversations use the same not-found
 * envelope, and an already running turn is rejected with the conflict envelope.
 */
export function ApiAssistantSseRequestAndErrors(
  options: AssistantSseErrorsOptions = {},
): MethodDecorator {
  const decorators: Array<ClassDecorator | MethodDecorator> = [
    ApiBody({ type: SendAssistantMessageDto }),
    ApiBadRequestResponse({
      description:
        'Invalid request body or conversation id (VALIDATION_FAILED with field details).',
      type: AssistantSseErrorEnvelopeDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'Authentication required; missing, invalid, expired, or disabled accounts receive UNAUTHORIZED.',
      type: AssistantSseErrorEnvelopeDto,
    }),
    ApiForbiddenResponse({
      description:
        'The signed-in role is not allowed to use the assistant (NOT_AUTHORIZED).',
      type: AssistantSseErrorEnvelopeDto,
    }),
  ];

  if (options.includeNotFound === true) {
    decorators.push(
      ApiNotFoundResponse({
        description:
          'Conversation not found (missing or not owned; same non-disclosing CONVERSATION_NOT_FOUND envelope).',
        type: AssistantSseErrorEnvelopeDto,
      }),
    );
  }
  if (options.includeConflict === true) {
    decorators.push(
      ApiConflictResponse({
        description:
          'An assistant turn is already in progress for this conversation (ASSISTANT_TURN_IN_PROGRESS).',
        type: AssistantSseErrorEnvelopeDto,
      }),
    );
  }

  decorators.push(
    ApiServiceUnavailableResponse({
      description:
        'The assistant is not configured or unavailable before streaming started (ASSISTANT_UNAVAILABLE).',
      type: AssistantSseErrorEnvelopeDto,
    }),
  );

  return applyDecorators(...decorators);
}
