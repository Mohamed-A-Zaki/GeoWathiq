import { Controller, Get, Inject, Param, Res } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { STORAGE_SERVICE, type StorageService } from './storage.service';

/**
 * Serves stored asset photos only to authenticated requests (TDR-016,
 * ARCH-038). The key is the non-guessable stored filename; invalid keys and
 * unknown files are both reported as 404.
 */
@ApiTags('photos')
@Controller('photos')
export class PhotosController {
  constructor(
    @Inject(STORAGE_SERVICE)
    private readonly storage: StorageService,
  ) {}

  @Get(':key')
  @ApiOperation({
    summary: 'Stream an asset photo by its stored key',
    description:
      'Requires an authenticated session. Returns image/jpeg or image/png with X-Content-Type-Options: nosniff.',
  })
  @ApiOkResponse({ description: 'Stored photo bytes.' })
  @ApiUnauthorizedResponse({
    description: 'Missing, invalid, or expired session.',
  })
  @ApiNotFoundResponse({
    description: 'Unknown or invalid photo key.',
  })
  async getPhoto(
    @Param('key') key: string,
    @Res() response: Response,
  ): Promise<void> {
    const photo = await this.storage.openPhoto(key);

    response.setHeader('Content-Type', photo.contentType);
    response.setHeader('Content-Length', String(photo.size));
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'private, max-age=300');
    response.status(200);

    photo.stream.on('error', () => {
      response.destroy();
    });
    photo.stream.pipe(response);
  }
}
