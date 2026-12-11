import {
  ArgumentsHost,
  CallHandler,
  Catch,
  ExceptionFilter,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { MulterError, memoryStorage } from 'multer';
import { Observable } from 'rxjs';

/** The largest asset photo accepted (ARCH-038, DB-013). */
export const MAX_ASSET_PHOTO_BYTES = 5 * 1024 * 1024;

/** The only accepted photo types; extensions follow the MIME type, not the name. */
const PHOTO_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Returns the named `INVALID_PHOTO_TYPE` error (ARCH-038). */
export function invalidPhotoType(
  message = 'The photo must be a JPEG, PNG, or WebP image',
): UnsupportedMediaTypeException {
  return new UnsupportedMediaTypeException({
    code: 'INVALID_PHOTO_TYPE',
    message,
  });
}

export function isAcceptedPhotoMime(mimetype: string): boolean {
  return PHOTO_EXTENSIONS[mimetype] !== undefined;
}

/** Maps an accepted MIME type to the stored file extension. */
export function photoExtension(mimetype: string): string {
  const extension = PHOTO_EXTENSIONS[mimetype];

  if (!extension) {
    throw invalidPhotoType();
  }

  return extension;
}

/** Maps a stored photo path to the content type served to the client. */
export function photoContentType(relativePath: string): string {
  const extension = relativePath.split('.').pop()?.toLowerCase() ?? '';

  return CONTENT_TYPES[extension] ?? 'application/octet-stream';
}

/**
 * Checks the file's leading bytes against its declared MIME type so a renamed
 * or mislabelled file is rejected (ARCH-038).
 */
export function hasValidPhotoSignature(
  buffer: Buffer,
  mimetype: string,
): boolean {
  if (mimetype === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimetype === 'image/png') {
    const signature = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    return (
      buffer.length >= signature.length &&
      buffer.subarray(0, signature.length).equals(signature)
    );
  }

  if (mimetype === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }

  return false;
}

/**
 * FileInterceptor options for the single `photo` field: 5 MiB in memory, MIME
 * checked here, and the magic-byte check applied by `PhotoContentInterceptor`.
 */
export const assetPhotoMulterOptions = {
  storage: memoryStorage(),
  limits: { fileSize: MAX_ASSET_PHOTO_BYTES, files: 1 },
  fileFilter: (
    _request: Request,
    file: Express.Multer.File,
    callback: (error: Error | null, acceptFile: boolean) => void,
  ): void => {
    if (!isAcceptedPhotoMime(file.mimetype)) {
      callback(invalidPhotoType(), false);
      return;
    }

    callback(null, true);
  },
};

/** Rejects a file whose bytes do not match its declared image MIME type. */
@Injectable()
export class PhotoContentInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { file?: Express.Multer.File }>();
    const file = request.file;

    if (file && !hasValidPhotoSignature(file.buffer, file.mimetype)) {
      throw invalidPhotoType(
        'The uploaded file is not a valid JPEG, PNG, or WebP image',
      );
    }

    return next.handle();
  }
}

/**
 * Maps Multer failures to the API error envelope with a named code so an
 * oversized upload is not reported as an internal server error (ARCH-038).
 */
@Catch(MulterError, PayloadTooLargeException)
export class PhotoUploadExceptionFilter implements ExceptionFilter {
  catch(
    exception: MulterError | PayloadTooLargeException,
    host: ArgumentsHost,
  ): void {
    const response = host.switchToHttp().getResponse<Response>();
    const tooLarge =
      exception instanceof PayloadTooLargeException ||
      exception.code === 'LIMIT_FILE_SIZE';

    if (tooLarge) {
      response.status(HttpStatus.PAYLOAD_TOO_LARGE).json({
        error: {
          code: 'PHOTO_TOO_LARGE',
          message: 'The photo must be 5 MiB or smaller',
        },
      });
      return;
    }

    response.status(HttpStatus.BAD_REQUEST).json({
      error: {
        code: 'INVALID_PHOTO_UPLOAD',
        message: 'The photo upload is invalid',
      },
    });
  }
}
