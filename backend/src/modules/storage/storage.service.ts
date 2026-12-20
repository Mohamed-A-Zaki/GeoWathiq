import type { ReadStream } from 'node:fs';
import type { PhotoFileCandidate } from '../../common/validation';

/** Injection token for the photo storage abstraction (TDR-016, ARCH-038). */
export const STORAGE_SERVICE = Symbol('STORAGE_SERVICE');

/** A single Multer upload, a file list, or no upload at all. */
export type PhotoUpload =
  PhotoFileCandidate | PhotoFileCandidate[] | null | undefined;

export interface PhotoSaveOptions {
  /** Whether a missing photo is rejected with `PHOTO_REQUIRED` (default true). */
  required?: boolean;
}

export interface OpenedPhoto {
  stream: ReadStream;
  contentType: 'image/jpeg' | 'image/png';
  size: number;
}

/**
 * Boundary between asset operations and private photo storage (TDR-016,
 * ARCH-038). Implementations validate uploads before writing, return the
 * non-guessable key stored in `assets.photo_path` (DB-013), and never trust a
 * client filename or touch paths outside `UPLOADS_DIR`.
 */
export interface StorageService {
  /**
   * Validates and stores one optional photo; returns its stored key, or null
   * when the photo is optional and absent.
   */
  savePhoto(
    file: PhotoUpload,
    options?: PhotoSaveOptions,
  ): Promise<string | null>;

  /**
   * Opens a stored photo for streaming; invalid or unknown keys are 404.
   */
  openPhoto(key: string): Promise<OpenedPhoto>;

  /** Removes a stored photo by key; a missing or invalid key is a no-op. */
  removePhoto(key: string): Promise<void>;

  /**
   * Validates and writes the replacement, runs `update(newKey)` (the database
   * update), and removes the previous file only after `update` succeeds. When
   * `update` fails, the new file is removed and the previous file is kept.
   */
  replacePhoto(
    previousKey: string | null,
    file: PhotoUpload,
    update: (newKey: string) => Promise<void>,
  ): Promise<string>;
}

/** Stored keys are a 256-bit random hex value plus the validated extension. */
const PHOTO_KEY_PATTERN = /^[0-9a-f]{64}\.(?:jpg|jpeg|png)$/;

export function isValidPhotoKey(key: string): boolean {
  return PHOTO_KEY_PATTERN.test(key);
}

export function photoContentTypeForKey(
  key: string,
): 'image/jpeg' | 'image/png' {
  return key.endsWith('.png') ? 'image/png' : 'image/jpeg';
}
