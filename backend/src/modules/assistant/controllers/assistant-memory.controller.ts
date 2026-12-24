import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { RequestWithContext } from '../../../common/middleware/request-context';
import { AssistantMemoryResponseDto } from '../dto/assistant-memory.dto';
import {
  ASSISTANT_HOST_ADAPTER,
  AssistantUnavailableError,
  type AssistantHostAdapter,
} from '../opencode/assistant-host.adapter';
import {
  AssistantMemoryService,
  type AssistantMemoryState,
} from '../services/assistant-memory.service';

interface UnavailableEnvelope {
  error: {
    code: string;
    message: string;
  };
}

const UNAVAILABLE_ENVELOPE_EXAMPLE: UnavailableEnvelope = {
  error: {
    code: 'ASSISTANT_UNAVAILABLE',
    message: 'The assistant is currently unavailable. No action was executed.',
  },
};

function unavailableEnvelope(): UnavailableEnvelope {
  const unavailable = new AssistantUnavailableError('not_configured');
  return {
    error: {
      code: unavailable.code,
      message: unavailable.message,
    },
  };
}

function sessionUserId(request: RequestWithContext): string {
  const userId = request.user?.id;
  if (!userId) {
    throw new UnauthorizedException({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }
  return userId;
}

/**
 * Owner-scoped assistant memory endpoints (PRD-054, ARCH-053, ARCH-061).
 * The owner is always the session user id: no route accepts a user id and no
 * query parameter can select another user's memory. Both roles can view and
 * clear only their own memory.
 */
@ApiTags('assistant')
@Controller('assistant/memory')
export class AssistantMemoryController {
  constructor(
    private readonly memoryService: AssistantMemoryService,
    @Inject(ASSISTANT_HOST_ADAPTER)
    private readonly hostAdapter: AssistantHostAdapter,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Read the signed-in user's shared assistant memory summary",
  })
  @ApiOkResponse({ type: AssistantMemoryResponseDto })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiServiceUnavailableResponse({
    description: 'The assistant is not configured or is unavailable.',
    schema: { example: UNAVAILABLE_ENVELOPE_EXAMPLE },
  })
  async getMemory(
    @Req() request: RequestWithContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AssistantMemoryResponseDto | UnavailableEnvelope> {
    const userId = sessionUserId(request);
    if (!this.hostAdapter.isConfigured()) {
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
      return unavailableEnvelope();
    }

    return this.memoryService.getMemory(userId);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Clear the signed-in user's shared assistant memory summary",
  })
  @ApiOkResponse({
    type: AssistantMemoryResponseDto,
    description:
      'The memory row is deleted and the empty memory state is returned; conversations and messages are untouched.',
  })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiServiceUnavailableResponse({
    description: 'The assistant is not configured or is unavailable.',
    schema: { example: UNAVAILABLE_ENVELOPE_EXAMPLE },
  })
  async clearMemory(
    @Req() request: RequestWithContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AssistantMemoryState | UnavailableEnvelope> {
    const userId = sessionUserId(request);
    if (!this.hostAdapter.isConfigured()) {
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
      return unavailableEnvelope();
    }

    await this.memoryService.clear(userId);
    return { summary: '', updatedAt: null };
  }
}
