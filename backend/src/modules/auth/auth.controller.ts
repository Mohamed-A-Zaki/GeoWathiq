import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { CookieOptions, Response } from 'express';
import type { AppConfig } from '../../config/configuration';
import { AuthService } from './auth.service';
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_MS } from './auth.constants';
import type { AuthenticatedRequest, PublicUser } from './auth.types';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in and set the HTTP-only session cookie' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: PublicUser }> {
    const { token, user } = await this.auth.login(dto);
    response.cookie(SESSION_COOKIE_NAME, token, this.sessionCookieOptions());

    return { user };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth(SESSION_COOKIE_NAME)
  @ApiOperation({
    summary: 'Return the signed-in user from the session cookie',
  })
  me(@Req() request: AuthenticatedRequest): { user: PublicUser } {
    return { user: this.auth.toPublicUser(request.user!) };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Clear the session cookie' })
  logout(@Res({ passthrough: true }) response: Response): void {
    response.clearCookie(
      SESSION_COOKIE_NAME,
      this.sessionCookieOptions({ withMaxAge: false }),
    );
  }

  @Patch('password')
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth(SESSION_COOKIE_NAME)
  @ApiOperation({ summary: 'Change the signed-in user password' })
  async changePassword(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ChangePasswordDto,
  ): Promise<{ user: PublicUser }> {
    const user = await this.auth.changePassword(request.user!, dto);

    return { user };
  }

  private sessionCookieOptions(
    { withMaxAge }: { withMaxAge: boolean } = { withMaxAge: true },
  ): CookieOptions {
    const { cookieSecure } = this.config.getOrThrow<AppConfig>('app');

    return {
      httpOnly: true,
      sameSite: 'lax',
      secure: cookieSecure,
      path: '/',
      ...(withMaxAge ? { maxAge: SESSION_MAX_AGE_MS } : {}),
    };
  }
}
