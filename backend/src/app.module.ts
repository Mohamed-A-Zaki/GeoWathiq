import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppConfigModule } from './config/app-config.module';
import type { AppConfig } from './config/configuration';
import { buildDatabaseOptions } from './database/data-source';
import { HealthModule } from './health/health.module';
import { AssetsModule } from './modules/assets/assets.module';
import { AuthModule } from './modules/auth/auth.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';

@Module({
  imports: [
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const { databaseUrl } = configService.getOrThrow<AppConfig>('app');

        return {
          ...buildDatabaseOptions(`${__dirname}/database`, databaseUrl),
          // Fail fast, with the driver's connection error, instead of retrying.
          retryAttempts: 1,
        };
      },
    }),
    HealthModule,
    AuthModule,
    CategoriesModule,
    AssetsModule,
    DashboardModule,
  ],
})
export class AppModule {}
