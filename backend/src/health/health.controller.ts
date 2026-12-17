import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../common/decorators/public.decorator';
import { HealthService } from './health.service';

export type HealthResponse =
  { status: 'ok'; database: 'up' } | { status: 'degraded'; database: 'down' };

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Liveness and database connectivity check' })
  @ApiOkResponse({
    description: 'The API and database are reachable.',
    schema: { example: { status: 'ok', database: 'up' } },
  })
  @ApiServiceUnavailableResponse({
    description: 'The API is running but the database is unreachable.',
    schema: { example: { status: 'degraded', database: 'down' } },
  })
  async check(
    @Res({ passthrough: true }) response: Response,
  ): Promise<HealthResponse> {
    const database = await this.healthService.checkDatabase();

    if (database === 'down') {
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
      return { status: 'degraded', database: 'down' };
    }

    return { status: 'ok', database: 'up' };
  }
}
