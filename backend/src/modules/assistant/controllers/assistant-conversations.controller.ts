import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { RequestWithContext } from '../../../common/middleware/request-context';
import {
  AssistantConversationListResponseDto,
  AssistantConversationResponseDto,
  AssistantMessageListResponseDto,
  RenameAssistantConversationDto,
} from '../dto/assistant-conversation.dto';
import {
  AssistantConversationsService,
  type AssistantConversationList,
  type AssistantConversationRecord,
} from '../services/assistant-conversations.service';
import {
  AssistantMessagesService,
  type AssistantMessageList,
} from '../services/assistant-messages.service';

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
 * Owner-scoped JSON conversation endpoints (PRD-053, ARCH-053, ARCH-061).
 * The owner is always the session user id: no route accepts a user id, and
 * missing or foreign-owned conversation ids return the same non-disclosing
 * not-found envelope. These read/rename/delete paths never call the model, so
 * they keep working when the assistant is unconfigured. The SSE create/send
 * routes live in a separate controller (ARCH-063).
 */
@ApiTags('assistant')
@Controller('assistant/conversations')
export class AssistantConversationsController {
  constructor(
    private readonly conversationsService: AssistantConversationsService,
    private readonly messagesService: AssistantMessagesService,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      "List the signed-in user's assistant conversations ordered newest first",
  })
  @ApiOkResponse({ type: AssistantConversationListResponseDto })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  list(@Req() request: RequestWithContext): Promise<AssistantConversationList> {
    return this.conversationsService.list(sessionUserId(request));
  }

  @Get(':conversationId')
  @ApiOperation({
    summary: "Read one of the signed-in user's assistant conversations",
  })
  @ApiOkResponse({ type: AssistantConversationResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid conversation id.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiNotFoundResponse({
    description: 'Conversation not found (missing or not owned).',
  })
  get(
    @Param('conversationId', CONVERSATION_ID_PIPE) conversationId: string,
    @Req() request: RequestWithContext,
  ): Promise<AssistantConversationRecord> {
    return this.conversationsService.getOwned(
      sessionUserId(request),
      conversationId,
    );
  }

  @Patch(':conversationId')
  @ApiOperation({
    summary: "Rename one of the signed-in user's assistant conversations",
  })
  @ApiOkResponse({ type: AssistantConversationResponseDto })
  @ApiBadRequestResponse({
    description: 'Invalid conversation id or rename payload.',
  })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiNotFoundResponse({
    description: 'Conversation not found (missing or not owned).',
  })
  rename(
    @Param('conversationId', CONVERSATION_ID_PIPE) conversationId: string,
    @Body() dto: RenameAssistantConversationDto,
    @Req() request: RequestWithContext,
  ): Promise<AssistantConversationRecord> {
    return this.conversationsService.rename(
      sessionUserId(request),
      conversationId,
      dto.title,
    );
  }

  @Delete(':conversationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      "Permanently delete one of the signed-in user's assistant conversations",
  })
  @ApiNoContentResponse({
    description:
      'Conversation, its messages, and its pending actions are permanently deleted.',
  })
  @ApiBadRequestResponse({ description: 'Invalid conversation id.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiNotFoundResponse({
    description: 'Conversation not found (missing or not owned).',
  })
  async remove(
    @Param('conversationId', CONVERSATION_ID_PIPE) conversationId: string,
    @Req() request: RequestWithContext,
  ): Promise<void> {
    await this.conversationsService.delete(
      sessionUserId(request),
      conversationId,
    );
  }

  @Get(':conversationId/messages')
  @ApiOperation({
    summary:
      "List one of the signed-in user's assistant conversation transcripts in order",
  })
  @ApiOkResponse({ type: AssistantMessageListResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid conversation id.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiNotFoundResponse({
    description: 'Conversation not found (missing or not owned).',
  })
  listMessages(
    @Param('conversationId', CONVERSATION_ID_PIPE) conversationId: string,
    @Req() request: RequestWithContext,
  ): Promise<AssistantMessageList> {
    return this.messagesService.listOwned(
      sessionUserId(request),
      conversationId,
    );
  }
}
