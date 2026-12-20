import 'reflect-metadata';

import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { createCsrfOriginMiddleware } from './common/csrf/csrf-origin.middleware';
import { ApiExceptionFilter } from './common/errors/api-exception.filter';
import { validationExceptionFactory } from './common/errors/validation-error.mapper';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { StructuredLogger } from './common/interceptors/structured-logger';
import { requestIdMiddleware } from './common/middleware/request-id.middleware';
import { createSecurityHeadersMiddleware } from './common/middleware/security-headers.middleware';
import type { AppConfig } from './config/configuration';

/**
 * Applies the shared platform surface to an application instance: request ids,
 * security headers, credentialed CORS, CSRF origin checks, cookie parsing, the
 * `/api/v1` prefix, input validation, the error envelope, structured request
 * logging, and the non-production OpenAPI document.
 */
export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const config = configService.getOrThrow<AppConfig>('app');
  const logger = new StructuredLogger({
    logDir: config.logDir,
    logLevel: config.logLevel,
    logRetentionDays: config.logRetentionDays,
  });

  app.use(requestIdMiddleware);
  app.use(createSecurityHeadersMiddleware());
  app.enableCors({
    origin: config.allowedOrigins,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 600,
  });
  app.use(
    createCsrfOriginMiddleware({
      allowedOrigins: config.allowedOrigins,
      logger,
    }),
  );
  app.use(cookieParser());
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor(logger));

  if (!config.isProduction) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('GeoWathiq API')
        .setDescription(
          [
            'GeoWathiq asset registry API.',
            '',
            'All endpoints are served under the `/api/v1` global prefix.',
            'Errors use the envelope `{ "error": { "code": string, "message": string, "details"?: [{ "field": string, "code": string, "message": string }] } }`.',
          ].join('\n'),
        )
        .setVersion('1.0')
        .build(),
    );
    SwaggerModule.setup('api/docs', app, document);
  }
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);

  const config = app.get(ConfigService).getOrThrow<AppConfig>('app');
  await app.listen(config.port);

  Logger.log(
    `GeoWathiq API listening on http://localhost:${config.port}/api/v1`,
    'Bootstrap',
  );
}

if (require.main === module) {
  bootstrap().catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : 'Unknown startup error';
    process.stderr.write(`${message}\n`);
    process.exit(1);
  });
}
