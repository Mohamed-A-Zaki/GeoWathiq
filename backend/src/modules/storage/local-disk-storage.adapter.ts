import { Injectable, NotFoundException } from '@nestjs/common';
import type { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import {
  access,
  mkdir,
  open,
  rename,
  rm,
  stat,
  unlink,
  writeFile,
} from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
import path from 'node:path';
import type { AppConfig } from '../../config/configuration';
import { PhotoValidator } from './photo-validator.service';
import {
  isValidPhotoKey,
  photoContentTypeForKey,
  type OpenedPhoto,
  type PhotoSaveOptions,
  type PhotoUpload,
  type StorageService,
} from './storage.service';

function photoNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'PHOTO_NOT_FOUND',
    message: 'Photo not found',
  });
}

/**
 * Local-disk photo storage (TDR-016, ARCH-038, DB-013). Files live flat inside
 * the configured private `UPLOADS_DIR`, outside any static web root, under
 * 256-bit random keys. Writes go to a temporary sibling file and are moved
 * into place with an atomic rename; the client filename is never stored.
 */
@Injectable()
export class LocalDiskStorageAdapter implements StorageService, OnModuleInit {
  private readonly uploadsRoot: string;
  private ready: Promise<void> | null = null;

  constructor(
    configService: ConfigService,
    private readonly photoValidator: PhotoValidator,
  ) {
    const config = configService.getOrThrow<AppConfig>('app');
    this.uploadsRoot = path.resolve(config.uploadsDir);
  }

  /** Ensures `UPLOADS_DIR` exists and is writable at startup. */
  async onModuleInit(): Promise<void> {
    await this.ensureReady();
  }

  async savePhoto(
    file: PhotoUpload,
    options: PhotoSaveOptions = {},
  ): Promise<string | null> {
    const photo = this.photoValidator.validate(file, options);
    if (!photo) {
      return null;
    }

    await this.ensureReady();
    const key = `${randomBytes(32).toString('hex')}${photo.extension}`;
    await this.writeAtomically(key, photo.buffer);
    return key;
  }

  async openPhoto(key: string): Promise<OpenedPhoto> {
    const absolutePath = this.resolveKeyPath(key);
    let fileHandle: FileHandle | undefined;

    try {
      fileHandle = await open(absolutePath, 'r');
      const fileStat = await fileHandle.stat();
      if (!fileStat.isFile()) {
        throw photoNotFound();
      }

      return {
        stream: fileHandle.createReadStream({ autoClose: true }),
        contentType: photoContentTypeForKey(key),
        size: fileStat.size,
      };
    } catch (error) {
      await fileHandle?.close().catch(() => undefined);

      if (error instanceof NotFoundException) {
        throw error;
      }

      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw photoNotFound();
      }

      throw error;
    }
  }

  async removePhoto(key: string): Promise<void> {
    if (!isValidPhotoKey(key)) {
      return;
    }

    try {
      await unlink(this.resolveKeyPath(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return;
      }

      throw error;
    }
  }

  async replacePhoto(
    previousKey: string | null,
    file: PhotoUpload,
    update: (newKey: string) => Promise<void>,
  ): Promise<string> {
    const newKey = await this.savePhoto(file);
    if (!newKey) {
      // savePhoto requires the photo by default; this keeps the contract explicit.
      throw photoNotFound();
    }

    try {
      await update(newKey);
    } catch (error) {
      try {
        await this.removePhoto(newKey);
      } catch {
        // Keep the original update failure; the old photo is still intact.
      }
      throw error;
    }

    if (previousKey && previousKey !== newKey) {
      await this.removePhoto(previousKey);
    }

    return newKey;
  }

  private ensureReady(): Promise<void> {
    if (!this.ready) {
      this.ready = (async () => {
        await mkdir(this.uploadsRoot, { recursive: true });
        const stats = await stat(this.uploadsRoot);
        if (!stats.isDirectory()) {
          throw new Error('UPLOADS_DIR must be a directory');
        }

        await access(this.uploadsRoot, constants.R_OK | constants.W_OK);
      })().catch((error: unknown) => {
        this.ready = null;
        throw error;
      });
    }

    return this.ready;
  }

  /** Resolves a stored key; anything outside the uploads root is a 404. */
  private resolveKeyPath(key: string): string {
    if (!isValidPhotoKey(key)) {
      throw photoNotFound();
    }

    const absolutePath = path.resolve(this.uploadsRoot, key);
    if (path.dirname(absolutePath) !== this.uploadsRoot) {
      throw photoNotFound();
    }

    return absolutePath;
  }

  private async writeAtomically(key: string, buffer: Buffer): Promise<void> {
    const targetPath = this.resolveKeyPath(key);
    const tempPath = path.join(this.uploadsRoot, `.upload-${randomUUID()}.tmp`);

    await rm(tempPath, { force: true });
    try {
      await writeFile(tempPath, buffer, { flag: 'wx' });
      await rename(tempPath, targetPath);
    } catch (error) {
      await rm(tempPath, { force: true }).catch(() => undefined);
      throw error;
    }
  }
}
