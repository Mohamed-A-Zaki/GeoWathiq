import { Inject, Injectable, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { databaseConfig } from '../config/database.config';

export type DatabaseHealthStatus = 'up' | 'down';

@Injectable()
export class HealthService {
  private connectAttempt: Promise<void> | null = null;

  constructor(
    @Optional()
    @Inject(DataSource)
    private readonly dataSource?: DataSource,
  ) {}

  async checkDatabase(): Promise<DatabaseHealthStatus> {
    if (!this.dataSource) {
      return 'down';
    }

    try {
      await this.withTimeout(
        (async () => {
          await this.ensureConnected();
          await this.dataSource!.query('SELECT 1');
        })(),
        databaseConfig.healthCheckTimeoutMs,
      );
      return 'up';
    } catch {
      return 'down';
    }
  }

  private async ensureConnected(): Promise<void> {
    if (this.dataSource!.isInitialized) {
      return;
    }

    if (!this.connectAttempt) {
      this.connectAttempt = this.dataSource!.initialize()
        .then(() => undefined)
        .finally(() => {
          this.connectAttempt = null;
        });
    }

    await this.connectAttempt;
  }

  private async withTimeout<T>(
    operation: Promise<T>,
    timeoutMs: number,
  ): Promise<T> {
    let timer: NodeJS.Timeout | undefined;

    try {
      return await Promise.race([
        operation,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error('Database health check timed out'));
          }, timeoutMs);
          timer.unref();
        }),
      ]);
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }
}
