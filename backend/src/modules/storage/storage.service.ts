import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { createReadStream, type ReadStream } from 'node:fs';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AppConfig } from '../../config/configuration';
import { photoContentType, photoExtension } from './asset-photo.service';

/**
 * Local-disk asset photo storage (TDR-016, ARCH-038, DB-013). The database
 * stores the returned relative path; only this service touches the uploads
 * directory, so the implementation can move to object storage later.
 */
@Injectable()
export class StorageService {
  private readonly uploadsRoot: string;

  constructor(config: ConfigService) {
    const { uploadsDir } = config.getOrThrow<AppConfig>('app');
    this.uploadsRoot = path.resolve(uploadsDir);
  }

  /**
   * Writes a photo at `assets/<asset-id>/<uuid>.<ext>` and returns the stored
   * relative path (ARCH-038).
   */
  async saveAssetPhoto(
    assetId: string,
    file: Express.Multer.File,
  ): Promise<string> {
    const relativePath = path.posix.join(
      'assets',
      assetId,
      `${randomUUID()}.${photoExtension(file.mimetype)}`,
    );
    const absolutePath = this.resolveAssetPhoto(relativePath);

    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.buffer);

    return relativePath;
  }

  /** Removes a stored photo; a file that is already gone is not an error. */
  async deleteAssetPhoto(relativePath: string): Promise<void> {
    try {
      await unlink(this.resolveAssetPhoto(relativePath));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return;
      }

      throw error;
    }
  }

  /** Resolves a stored relative path and refuses to escape the uploads root. */
  resolveAssetPhoto(relativePath: string): string {
    const absolutePath = path.resolve(this.uploadsRoot, relativePath);
    const insideRoot =
      absolutePath === this.uploadsRoot ||
      absolutePath.startsWith(this.uploadsRoot + path.sep);

    if (!insideRoot) {
      throw new BadRequestException({
        code: 'INVALID_PHOTO_PATH',
        message: 'Invalid photo path',
      });
    }

    return absolutePath;
  }

  /** Opens a stored photo for streaming with its content type (ARCH-038). */
  async openAssetPhoto(
    relativePath: string,
  ): Promise<{ stream: ReadStream; contentType: string }> {
    const absolutePath = this.resolveAssetPhoto(relativePath);

    await access(absolutePath);

    return {
      stream: createReadStream(absolutePath),
      contentType: photoContentType(relativePath),
    };
  }
}
