import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import type { AppConfig } from './config/configuration';

/**
 * Applies the shared platform surface to an application instance:
 * cookie parsing, the `/api/v1` prefix, input validation, the error envelope,
 * request logging, CORS, and the OpenAPI document.
 */
export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const config = configService.getOrThrow<AppConfig>('app');

  app.use(cookieParser());
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.enableCors({
    origin: config.appOrigins,
    credentials: true,
  });

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('GeoWathiq API')
      .setDescription(
        [
          'GeoWathiq asset registry API.',
          '',
          'All endpoints are served under the `/api/v1` global prefix.',
          'Errors use the envelope `{ "error": { "code": string, "message": string, "details"?: string[] } }`.',
        ].join('\n'),
      )
      .setVersion('1.0')
      .build(),
  );
  SwaggerModule.setup('api/docs', app, document);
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
  void bootstrap();
}
