import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { errorBody, type ApiErrorBody } from '../../../common/errors/api-error';
import type { RequestWithContext } from '../../../common/middleware/request-context';
import {
  ApiAssistantSseRequestAndErrors,
  ApiAssistantSseStream,
  SendAssistantMessageDto,
} from '../dto/assistant-sse.dto';
import { AssistantUnavailableError } from '../opencode/assistant-host.adapter';
import {
  AssistantTurnService,
  type AssistantTurnStream,
} from '../services/assistant-turn.service';
import { isAssistantToolRole } from '../tools/tool-context';
import {
  AssistantSseWriter,
  ASSISTANT_SSE_EVENTS,
} from '../sse/assistant-sse-writer';

const CONVERSATION_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () =>
    new BadRequestException({
      code: 'VALIDATION_FAILED',
      message: 'Validation failed',
      details: [
        {
          field: 'conversationId',
          code: 'CONVERSATION_ID_INVALID',
          message: 'conversationId must be a valid UUID',
        },
      ],
    }),
});

interface SessionActor {
  readonly userId: string;
  readonly role: 'system_admin' | 'viewer';
}

function requireSessionActor(request: RequestWithContext): SessionActor {
  const user = request.user;
  if (!user?.id) {
    throw new UnauthorizedException({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }
  if (!isAssistantToolRole(user.role)) {
    throw new ForbiddenException({
      code: 'NOT_AUTHORIZED',
      message: 'Not authorized',
    });
  }
  return { userId: user.id, role: user.role };
}

function unavailableEnvelope(error: AssistantUnavailableError): ApiErrorBody {
  return errorBody(error.code, error.message);
}

/**
 * SSE turn endpoints for the assistant (PRD-053, TDR-031, ARCH-053, ARCH-054,
 * ARCH-063). Pre-stream failures (validation, authentication/authorization,
 * ownership, conflict, unconfigured/unavailable assistant) are answered with
 * the standard JSON error envelope and never start an SSE stream; failures
 * after headers are sent become `error` events followed by one terminal `done`.
 * Client disconnects abort the turn through `AbortSignal` so the turn service
 * releases its in-flight lock and stops persisting further events.
 */
@ApiTags('assistant')
@Controller('assistant/conversations')
export class AssistantSseController {
  constructor(private readonly turnService: AssistantTurnService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Create a conversation from the first message and stream the first assistant turn as SSE',
  })
  @ApiAssistantSseRequestAndErrors()
  @ApiAssistantSseStream()
  async createConversationTurn(
    @Body() dto: SendAssistantMessageDto,
    @Req() request: RequestWithContext,
    @Res() response: Response,
  ): Promise<void> {
    const actor = requireSessionActor(request);
    await this.runTurnStream(request, response, (signal) =>
      this.turnService.startNewConversationTurn({
        userId: actor.userId,
        role: actor.role,
        userMessage: dto.message,
        signal,
      }),
    );
  }

  @Post(':conversationId/messages')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Send a message to an owned assistant conversation and stream the turn as SSE',
  })
  @ApiAssistantSseRequestAndErrors({
    includeNotFound: true,
    includeConflict: true,
  })
  @ApiAssistantSseStream()
  async sendMessage(
    @Param('conversationId', CONVERSATION_ID_PIPE) conversationId: string,
    @Body() dto: SendAssistantMessageDto,
    @Req() request: RequestWithContext,
    @Res() response: Response,
  ): Promise<void> {
    const actor = requireSessionActor(request);
    await this.runTurnStream(request, response, (signal) =>
      this.turnService.startTurn({
        userId: actor.userId,
        role: actor.role,
        conversationId,
        userMessage: dto.message,
        signal,
      }),
    );
  }

  private async runTurnStream(
    request: RequestWithContext,
    response: Response,
    startTurn: (signal: AbortSignal) => Promise<AssistantTurnStream>,
  ): Promise<void> {
    const abortController = new AbortController();
    const abortIfDisconnected = (): void => {
      if (!response.writableEnded) {
        abortController.abort();
      }
    };
    const onRequestAborted = (): void => {
      abortController.abort();
    };
    response.on('close', abortIfDisconnected);
    request.on('aborted', onRequestAborted);

    const detachListeners = (): void => {
      response.off('close', abortIfDisconnected);
      request.off('aborted', onRequestAborted);
    };

    let turn: AssistantTurnStream;
    try {
      turn = await startTurn(abortController.signal);
    } catch (error) {
      detachListeners();
      if (error instanceof AssistantUnavailableError) {
        if (
          !response.headersSent &&
          !response.writableEnded &&
          !response.destroyed
        ) {
          response
            .status(HttpStatus.SERVICE_UNAVAILABLE)
            .json(unavailableEnvelope(error));
        }
        return;
      }
      throw error;
    }

    const writer = new AssistantSseWriter(response);
    const iterator = turn.events[Symbol.asyncIterator]();
    let completed = false;
    try {
      writer.start();
      while (!abortController.signal.aborted && !writer.isClosed) {
        const next = await iterator.next();
        if (next.done) {
          completed = true;
          break;
        }
        if (abortController.signal.aborted || writer.isClosed) {
          break;
        }
        writer.send(next.value.type, next.value.data);
      }
      if (completed && !abortController.signal.aborted && !writer.isClosed) {
        writer.done({ conversationId: turn.conversationId });
        writer.end();
      }
    } catch (error) {
      if (!writer.isClosed) {
        writer.send(ASSISTANT_SSE_EVENTS.error, unexpectedErrorEnvelope(error));
        writer.done({ conversationId: turn.conversationId });
      }
      writer.end();
    } finally {
      if (!completed) {
        await iterator.return?.();
      }
      detachListeners();
    }
  }
}

function unexpectedErrorEnvelope(error: unknown): ApiErrorBody {
  if (error instanceof AssistantUnavailableError) {
    return unavailableEnvelope(error);
  }
  return errorBody(
    'ASSISTANT_TURN_FAILED',
    'Something went wrong while getting a reply. Your message was kept and no action was executed.',
  );
}
