import {
  BadRequestException,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import type { RequestWithContext } from '../../../common/middleware/request-context';
import { AssistantPendingActionResponseDto } from '../dto/assistant-pending-action.dto';
import {
  AssistantPendingActionsService,
  type AssistantConfirmContext,
  type AssistantPendingActionRecord,
} from '../services/assistant-pending-actions.service';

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

const PENDING_ACTION_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () =>
    new BadRequestException({
      code: 'VALIDATION_FAILED',
      message: 'Validation failed',
      details: [
        {
          field: 'pendingActionId',
          code: 'PENDING_ACTION_ID_INVALID',
          message: 'pendingActionId must be a valid UUID',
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

function routeTemplate(request: RequestWithContext): string {
  const requestWithRoute = request as unknown as {
    route?: { path?: unknown };
  };
  const routePath = requestWithRoute.route?.path;
  return typeof routePath === 'string' ? routePath : request.path;
}

function confirmContext(request: RequestWithContext): AssistantConfirmContext {
  return {
    actorRole: request.user?.role,
    requestId: request.requestId ?? '',
    route: routeTemplate(request),
    clientIp: request.ip || (request.socket?.remoteAddress ?? 'unknown'),
    method: request.method,
  };
}

/**
 * Owner-scoped pending-action confirmation endpoints (PRD-050, PRD-052,
 * TDR-028, ARCH-052, ARCH-061). Only the authenticated System Admin who owns
 * the conversation can execute or cancel its pending proposal; these routes are
 * the only callers of the service confirm/cancel methods and no model-exposed
 * tool can reach them.
 */
@ApiTags('assistant')
@Controller('assistant/conversations/:conversationId/pending-actions')
export class AssistantPendingActionsController {
  constructor(
    private readonly pendingActionsService: AssistantPendingActionsService,
  ) {}

  @Post(':pendingActionId/confirm')
  @Roles('system_admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Confirm and execute one owned pending assistant write action exactly once',
  })
  @ApiOkResponse({ type: AssistantPendingActionResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid conversation or action id.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiForbiddenResponse({ description: 'System Admin only.' })
  @ApiNotFoundResponse({
    description:
      'Conversation or pending action not found (missing or not owned).',
  })
  @ApiConflictResponse({
    description: 'Pending action is expired or is no longer pending.',
  })
  confirm(
    @Param('conversationId', CONVERSATION_ID_PIPE) conversationId: string,
    @Param('pendingActionId', PENDING_ACTION_ID_PIPE) pendingActionId: string,
    @Req() request: RequestWithContext,
  ): Promise<AssistantPendingActionRecord> {
    return this.pendingActionsService.confirm({
      userId: sessionUserId(request),
      conversationId,
      pendingActionId,
      context: confirmContext(request),
    });
  }

  @Post(':pendingActionId/cancel')
  @Roles('system_admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Cancel one owned pending assistant write action without changing data',
  })
  @ApiOkResponse({ type: AssistantPendingActionResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid conversation or action id.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiForbiddenResponse({ description: 'System Admin only.' })
  @ApiNotFoundResponse({
    description:
      'Conversation or pending action not found (missing or not owned).',
  })
  @ApiConflictResponse({
    description: 'Pending action is expired or is no longer pending.',
  })
  cancel(
    @Param('conversationId', CONVERSATION_ID_PIPE) conversationId: string,
    @Param('pendingActionId', PENDING_ACTION_ID_PIPE) pendingActionId: string,
    @Req() request: RequestWithContext,
  ): Promise<AssistantPendingActionRecord> {
    return this.pendingActionsService.cancel({
      userId: sessionUserId(request),
      conversationId,
      pendingActionId,
    });
  }
}
