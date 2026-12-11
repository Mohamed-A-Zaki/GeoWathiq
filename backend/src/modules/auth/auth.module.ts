import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { CsrfOriginGuard } from '../../common/guards/csrf-origin.guard';
import { MustChangePasswordGuard } from '../../common/guards/must-change-password.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { AppConfig } from '../../config/configuration';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const { jwtSecret } = config.getOrThrow<AppConfig>('app');

        // No `expiresIn`: the session remains valid until sign-out (PRD-010).
        return { secret: jwtSecret };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    // Global order matters: authentication, then role, then forced-change,
    // then the mutating-request origin check (ARCH-029, ARCH-037).
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: MustChangePasswordGuard },
    { provide: APP_GUARD, useClass: CsrfOriginGuard },
  ],
})
export class AuthModule {}
