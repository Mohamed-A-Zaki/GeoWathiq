import {
  BadRequestException,
  HttpException,
  Injectable,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import {
  getPhotoExtension,
  validatePhotoUpload,
  type AssetPhotoExtension,
  type PhotoFileCandidate,
  type PhotoValidationErrorCode,
} from '../../common/validation';

/** A photo that passed extension, magic-byte, count, and size validation. */
export interface ValidatedPhoto {
  buffer: Buffer;
  extension: AssetPhotoExtension;
  contentType: 'image/jpeg' | 'image/png';
  size: number;
}

export interface PhotoValidationOptions {
  /** Missing photos fail with `PHOTO_REQUIRED` when true (default). */
  required?: boolean;
}

const PHOTO_ERROR_MESSAGES: Record<PhotoValidationErrorCode, string> = {
  PHOTO_TOO_LARGE: 'The photo must be 5 MB or smaller',
  PHOTO_TYPE_INVALID: 'The photo must be a JPEG or PNG image',
  PHOTO_REQUIRED: 'A photo file is required',
  PHOTO_COUNT_INVALID: 'Only one photo file can be uploaded',
};

/** Maps a shared validation code to its approved HTTP status and error code. */
export function photoValidationException(
  code: PhotoValidationErrorCode,
): HttpException {
  const message = PHOTO_ERROR_MESSAGES[code];

  switch (code) {
    case 'PHOTO_TOO_LARGE':
      return new PayloadTooLargeException({ code, message });
    case 'PHOTO_TYPE_INVALID':
      return new UnsupportedMediaTypeException({ code, message });
    case 'PHOTO_REQUIRED':
    case 'PHOTO_COUNT_INVALID':
      return new BadRequestException({ code, message });
  }
}

export function photoContentTypeForExtension(
  extension: AssetPhotoExtension,
): 'image/jpeg' | 'image/png' {
  return extension === '.png' ? 'image/png' : 'image/jpeg';
}

function normalizeUploads(value: unknown): unknown[] {
  if (value === undefined || value === null) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

/**
 * The client filename is never used to build a path; suspicious path syntax
 * is rejected outright instead of silently ignoring it.
 */
function hasUnsafeFilename(filename: string): boolean {
  return /[\\/\0]/.test(filename) || /^[A-Za-z]:/.test(filename);
}

/**
 * Validates an uploaded asset photo (PRD-020, TDR-022, ARCH-038): at most one
 * file; extension `.jpg`, `.jpeg`, or `.png`; JPEG (`FF D8 FF`) or PNG
 * (`89 50 4E 47 0D 0A 1A 0A`) magic bytes matching the extension; at most
 * 5,242,880 bytes. The client filename is only read for its extension.
 */
@Injectable()
export class PhotoValidator {
  validate(
    value: unknown,
    options: PhotoValidationOptions = {},
  ): ValidatedPhoto | null {
    const files = normalizeUploads(value);
    const code = validatePhotoUpload(files, options);

    if (code) {
      throw photoValidationException(code);
    }

    if (files.length === 0) {
      return null;
    }

    const file = files[0] as PhotoFileCandidate;
    const filename = file.originalname ?? file.name ?? file.filename;
    if (filename && hasUnsafeFilename(filename)) {
      throw photoValidationException('PHOTO_TYPE_INVALID');
    }

    const extension = filename ? getPhotoExtension(filename) : null;
    const buffer = file.buffer;

    // validatePhotoUpload has already checked these; this keeps the narrowing
    // explicit for TypeScript.
    if (!extension || !(buffer instanceof Uint8Array)) {
      throw photoValidationException('PHOTO_TYPE_INVALID');
    }

    return {
      buffer: Buffer.from(buffer),
      extension,
      contentType: photoContentTypeForExtension(extension),
      size: buffer.length,
    };
  }
}
