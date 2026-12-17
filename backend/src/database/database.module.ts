import {
  Injectable,
  Logger,
  Module,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { AppConfig } from '../config/configuration';
import { buildRuntimeDatabaseOptions } from './typeorm.config';

@Injectable()
class DatabaseStartupService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseStartupService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.dataSource.isInitialized) {
      return;
    }

    try {
      await this.dataSource.initialize();
    } catch (error) {
      const code = databaseErrorCode(error);
      this.logger.warn(
        `Database is unreachable at startup${code ? ` (${code})` : ''}; the health endpoint will report degraded until connectivity is restored.`,
      );
    }
  }
}

function databaseErrorCode(error: unknown): string | undefined {
  if (error !== null && typeof error === 'object') {
    const candidate = error as { code?: unknown };
    if (typeof candidate.code === 'string' && candidate.code.length > 0) {
      return candidate.code;
    }
  }
  return undefined;
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const config = configService.getOrThrow<AppConfig>('app');
        return buildRuntimeDatabaseOptions(__dirname, config.databaseUrl);
      },
    }),
  ],
  providers: [DatabaseStartupService],
})
export class DatabaseModule {}
