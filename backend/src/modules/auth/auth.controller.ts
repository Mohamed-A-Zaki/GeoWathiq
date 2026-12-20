import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import type { SystemRole } from '../../common/decorators/roles.decorator';
import { SESSION_COOKIE_NAME } from '../../common/guards/session-authenticator';
import type { RequestWithContext } from '../../common/middleware/request-context';
import { AuthService, type PublicUser } from './auth.service';
import { SignInDto } from './dto/sign-in.dto';

function clientIp(request: Request): string {
  return request.ip || request.socket.remoteAddress || 'unknown';
}

function routeTemplate(request: Request): string {
  const requestWithRoute = request as unknown as {
    route?: { path?: unknown };
  };
  const routePath = requestWithRoute.route?.path;
  return typeof routePath === 'string' ? routePath : request.path;
}

function sessionToken(request: Request): string | undefined {
  const requestWithCookies = request as unknown as {
    cookies?: Record<string, unknown>;
  };
  const token = requestWithCookies.cookies?.[SESSION_COOKIE_NAME];
  return typeof token === 'string' && token.length > 0 ? token : undefined;
}

const USER_EXAMPLE = {
  id: '0192f0c4-0000-7000-8000-000000000001',
  name: 'System Admin',
  username: 'admin.user',
  role: 'system_admin',
  status: 'active',
};

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-in')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in with username and password' })
  @ApiOkResponse({
    description: 'Authenticated; the session cookie is set with Set-Cookie.',
    schema: { example: { user: USER_EXAMPLE } },
  })
  @ApiBadRequestResponse({ description: 'Invalid sign-in payload.' })
  @ApiUnauthorizedResponse({
    description: 'Generic invalid credentials error.',
    schema: {
      example: {
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid username or password',
        },
      },
    },
  })
  @ApiTooManyRequestsResponse({
    description: 'Too many failed sign-in attempts.',
    schema: {
      example: {
        error: {
          code: 'TOO_MANY_ATTEMPTS',
          message: 'Too many sign-in attempts',
        },
      },
    },
  })
  async signIn(
    @Body() dto: SignInDto,
    @Req() request: RequestWithContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: PublicUser }> {
    const result = await this.authService.signIn(dto, {
      clientIp: clientIp(request),
      requestId: request.requestId ?? '',
      route: routeTemplate(request),
    });
    response.setHeader('Set-Cookie', result.setCookieHeader);
    return { user: result.user };
  }

  @Post('sign-out')
  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Sign out and clear the session cookie',
    description:
      'Clears the session cookie even when the cookie is already expired or invalid.',
  })
  @ApiNoContentResponse({ description: 'Session cookie cleared.' })
  async signOut(
    @Req() request: RequestWithContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const setCookieHeader = await this.authService.signOut(
      sessionToken(request),
      {
        clientIp: clientIp(request),
        requestId: request.requestId ?? '',
        route: routeTemplate(request),
      },
    );
    response.setHeader('Set-Cookie', setCookieHeader);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get the current authenticated account' })
  @ApiOkResponse({
    description: 'Current account fields from the database.',
    schema: { example: USER_EXAMPLE },
  })
  @ApiUnauthorizedResponse({
    description: 'Missing, expired, or inactive session.',
  })
  me(@Req() request: RequestWithContext): PublicUser {
    const user = request.user;
    if (
      !user?.id ||
      !user.name ||
      !user.username ||
      !user.role ||
      !user.status
    ) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    return {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role as SystemRole,
      status: user.status as 'active' | 'inactive',
    };
  }
}
