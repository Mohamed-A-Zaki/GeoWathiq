import {
  BadRequestException,
  HttpException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ASSET_PHOTO_MAX_BYTES,
  type PhotoFileCandidate,
} from '../../src/common/validation';
import {
  redactLogFields,
  StructuredLogger,
} from '../../src/common/interceptors/structured-logger';
import { LocalDiskStorageAdapter } from '../../src/modules/storage/local-disk-storage.adapter';
import { PhotoValidator } from '../../src/modules/storage/photo-validator.service';
import type { PhotoUpload } from '../../src/modules/storage/storage.service';

const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const PNG_HEADER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function jpegBytes(marker = 'jpeg-body'): Buffer {
  return Buffer.concat([JPEG_HEADER, Buffer.from(marker, 'utf8')]);
}

function pngBytes(marker = 'png-body'): Buffer {
  return Buffer.concat([PNG_HEADER, Buffer.from(marker, 'utf8')]);
}

function jpegOfExactSize(size: number, marker = 'max-size'): Buffer {
  const buffer = Buffer.alloc(size);
  JPEG_HEADER.copy(buffer, 0);
  buffer.write(marker, JPEG_HEADER.length, 'utf8');
  return buffer;
}

function upload(
  filename: string,
  buffer: Buffer,
  size?: number,
): PhotoFileCandidate {
  return {
    originalname: filename,
    buffer,
    ...(size === undefined ? {} : { size }),
  };
}

function createAdapter(uploadsDir: string): LocalDiskStorageAdapter {
  const configService = {
    getOrThrow: () => ({ uploadsDir }),
  } as unknown as ConfigService;
  return new LocalDiskStorageAdapter(configService, new PhotoValidator());
}

async function expectHttpError(
  action: Promise<unknown>,
  status: number,
  code: string,
): Promise<HttpException> {
  let caught: unknown;
  try {
    await action;
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(HttpException);
  const exception = caught as HttpException;
  expect(exception.getStatus()).toBe(status);
  expect(exception.getResponse()).toMatchObject({ code });
  return exception;
}

async function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

function readLogs(logDir: string): string {
  try {
    return readdirSync(logDir)
      .filter((name) => name.endsWith('.log'))
      .map((name) => readFileSync(join(logDir, name), 'utf8'))
      .join('\n');
  } catch {
    return '';
  }
}

describe('photo validation and local-disk storage', () => {
  let rootDir: string;
  let uploadsDir: string;
  let logDir: string;

  beforeEach(() => {
    rootDir = mkdtempSync(join(tmpdir(), 'geowathiq-storage-'));
    uploadsDir = join(rootDir, 'uploads');
    logDir = join(rootDir, 'logs');
  });

  afterEach(() => {
    rmSync(rootDir, { recursive: true, force: true });
  });

  describe('startup directory handling', () => {
    it('creates a missing UPLOADS_DIR and verifies it is writable at startup', async () => {
      const adapter = createAdapter(uploadsDir);
      expect(existsSync(uploadsDir)).toBe(false);

      await adapter.onModuleInit();

      expect(existsSync(uploadsDir)).toBe(true);
      const key = await adapter.savePhoto(upload('photo.jpg', jpegBytes()));
      expect(key).not.toBeNull();
      expect(readdirSync(uploadsDir)).toEqual([key]);
    });

    it('rejects startup when UPLOADS_DIR points to a file', async () => {
      const filePath = join(rootDir, 'not-a-directory');
      writeFileSync(filePath, 'x');
      const adapter = createAdapter(filePath);
      await expect(adapter.onModuleInit()).rejects.toThrow();
    });
  });

  describe('PhotoValidator', () => {
    const validator = new PhotoValidator();

    it('validates one JPEG or PNG with allowed extensions and matching magic bytes', () => {
      const jpeg = validator.validate(upload('photo.jpg', jpegBytes('x')));
      expect(jpeg).toMatchObject({
        extension: '.jpg',
        contentType: 'image/jpeg',
        size: jpegBytes('x').length,
      });
      expect(jpeg?.buffer.equals(jpegBytes('x'))).toBe(true);

      const jpegLong = validator.validate(upload('photo.JPEG', jpegBytes('y')));
      expect(jpegLong?.extension).toBe('.jpeg');
      expect(jpegLong?.contentType).toBe('image/jpeg');

      const png = validator.validate(upload('photo.PNG', pngBytes('z')));
      expect(png?.extension).toBe('.png');
      expect(png?.contentType).toBe('image/png');
    });

    it('returns null for an absent optional photo and rejects an absent required photo', () => {
      expect(validator.validate(null, { required: false })).toBeNull();
      expect(validator.validate(undefined, { required: false })).toBeNull();

      let caught: unknown;
      try {
        validator.validate(null);
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(BadRequestException);
      expect((caught as BadRequestException).getStatus()).toBe(400);
      expect((caught as BadRequestException).getResponse()).toMatchObject({
        code: 'PHOTO_REQUIRED',
      });
    });

    it('rejects an unsupported or missing extension with 415 PHOTO_TYPE_INVALID', () => {
      for (const name of [
        'photo.webp',
        'photo.gif',
        'photo.bmp',
        'photo',
        'photo.jpg.exe',
      ]) {
        let caught: unknown;
        try {
          validator.validate(upload(name, jpegBytes()));
        } catch (error) {
          caught = error;
        }
        expect(caught).toBeInstanceOf(UnsupportedMediaTypeException);
        expect((caught as HttpException).getStatus()).toBe(415);
        expect((caught as HttpException).getResponse()).toMatchObject({
          code: 'PHOTO_TYPE_INVALID',
        });
      }
    });

    it('rejects mismatched magic bytes for a JPG, JPEG, or PNG extension', () => {
      const cases: Array<[string, Buffer]> = [
        ['photo.jpg', pngBytes()],
        ['photo.jpeg', pngBytes()],
        ['photo.png', jpegBytes()],
        ['photo.jpg', Buffer.from('not an image at all')],
        ['photo.png', Buffer.from('not an image at all')],
        ['photo.jpg', Buffer.alloc(0)],
      ];

      for (const [name, buffer] of cases) {
        let caught: unknown;
        try {
          validator.validate(upload(name, buffer));
        } catch (error) {
          caught = error;
        }
        expect(caught).toBeInstanceOf(UnsupportedMediaTypeException);
        expect((caught as HttpException).getStatus()).toBe(415);
      }
    });

    it('accepts exactly 5,242,880 bytes and rejects 5,242,881 bytes with 413 PHOTO_TOO_LARGE', () => {
      const atLimit = validator.validate(
        upload('max.jpg', jpegOfExactSize(ASSET_PHOTO_MAX_BYTES)),
      );
      expect(atLimit?.size).toBe(ASSET_PHOTO_MAX_BYTES);

      let caught: unknown;
      try {
        validator.validate(
          upload('over.jpg', jpegOfExactSize(ASSET_PHOTO_MAX_BYTES + 1)),
        );
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(PayloadTooLargeException);
      expect((caught as HttpException).getStatus()).toBe(413);
      expect((caught as HttpException).getResponse()).toMatchObject({
        code: 'PHOTO_TOO_LARGE',
      });
    });

    it('rejects more than one file with 400 PHOTO_COUNT_INVALID', () => {
      let caught: unknown;
      try {
        validator.validate([
          upload('one.jpg', jpegBytes()),
          upload('two.png', pngBytes()),
        ]);
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(BadRequestException);
      expect((caught as HttpException).getStatus()).toBe(400);
      expect((caught as HttpException).getResponse()).toMatchObject({
        code: 'PHOTO_COUNT_INVALID',
      });
    });

    it('rejects traversal-like client filenames as invalid photos', () => {
      for (const name of [
        '../../escape.jpg',
        '..\\..\\escape.jpg',
        'C:\\fakepath\\escape.jpg',
      ]) {
        let caught: unknown;
        try {
          validator.validate(upload(name, jpegBytes()));
        } catch (error) {
          caught = error;
        }
        expect(caught).toBeInstanceOf(UnsupportedMediaTypeException);
        expect((caught as HttpException).getStatus()).toBe(415);
        expect((caught as HttpException).getResponse()).toMatchObject({
          code: 'PHOTO_TYPE_INVALID',
        });
      }
    });
  });

  describe('LocalDiskStorageAdapter save and serve operations', () => {
    let adapter: LocalDiskStorageAdapter;

    beforeEach(async () => {
      adapter = createAdapter(uploadsDir);
      await adapter.onModuleInit();
    });

    it('stores a valid JPEG under a random key inside UPLOADS_DIR and ignores the client filename', async () => {
      const bytes = jpegBytes('jpeg-secret-marker');
      const key = await adapter.savePhoto(
        upload('client-visible-name.jpg', bytes),
      );

      expect(key).toMatch(/^[0-9a-f]{64}\.jpg$/);
      expect(key).not.toContain('client-visible-name');
      expect(readdirSync(uploadsDir)).toEqual([key]);
      expect(existsSync(join(uploadsDir, 'client-visible-name.jpg'))).toBe(
        false,
      );
      expect(readFileSync(join(uploadsDir, key!)).equals(bytes)).toBe(true);

      const opened = await adapter.openPhoto(key!);
      expect(opened.contentType).toBe('image/jpeg');
      expect(opened.size).toBe(bytes.length);
      expect((await streamToBuffer(opened.stream)).equals(bytes)).toBe(true);
    });

    it('stores a valid PNG and a .jpeg upload with the matching content type', async () => {
      const png = pngBytes('png-secret-marker');
      const pngKey = await adapter.savePhoto(upload('client.png', png));
      expect(pngKey).toMatch(/^[0-9a-f]{64}\.png$/);
      const openedPng = await adapter.openPhoto(pngKey!);
      expect(openedPng.contentType).toBe('image/png');
      expect((await streamToBuffer(openedPng.stream)).equals(png)).toBe(true);

      const jpegLong = jpegBytes('jpeg-long-marker');
      const jpegKey = await adapter.savePhoto(upload('client.JPEG', jpegLong));
      expect(jpegKey).toMatch(/^[0-9a-f]{64}\.jpeg$/);
      const openedJpeg = await adapter.openPhoto(jpegKey!);
      expect(openedJpeg.contentType).toBe('image/jpeg');
      expect((await streamToBuffer(openedJpeg.stream)).equals(jpegLong)).toBe(
        true,
      );
    });

    it('returns null for an absent optional photo and writes nothing', async () => {
      expect(await adapter.savePhoto(null, { required: false })).toBeNull();
      expect(
        await adapter.savePhoto(undefined, { required: false }),
      ).toBeNull();
      expect(readdirSync(uploadsDir)).toEqual([]);
    });

    it('rejects a missing required photo with 400 PHOTO_REQUIRED and writes nothing', async () => {
      await expectHttpError(adapter.savePhoto(null), 400, 'PHOTO_REQUIRED');
      expect(readdirSync(uploadsDir)).toEqual([]);
    });

    it('accepts a JPEG of exactly 5,242,880 bytes and stores the full file', async () => {
      const bytes = jpegOfExactSize(ASSET_PHOTO_MAX_BYTES);
      const key = await adapter.savePhoto(upload('max-size.jpg', bytes));

      expect(key).toMatch(/^[0-9a-f]{64}\.jpg$/);
      expect(readdirSync(uploadsDir)).toEqual([key]);
      expect(readFileSync(join(uploadsDir, key!)).length).toBe(
        ASSET_PHOTO_MAX_BYTES,
      );
    });

    it('rejects 5,242,881 bytes with 413 PHOTO_TOO_LARGE and writes nothing', async () => {
      await expectHttpError(
        adapter.savePhoto(
          upload('over.jpg', jpegOfExactSize(ASSET_PHOTO_MAX_BYTES + 1)),
        ),
        413,
        'PHOTO_TOO_LARGE',
      );
      expect(readdirSync(uploadsDir)).toEqual([]);
    });

    it('rejects mismatched magic bytes and unsupported extensions with 415 and writes nothing', async () => {
      await expectHttpError(
        adapter.savePhoto(upload('fake.jpg', pngBytes())),
        415,
        'PHOTO_TYPE_INVALID',
      );
      await expectHttpError(
        adapter.savePhoto(upload('fake.png', jpegBytes())),
        415,
        'PHOTO_TYPE_INVALID',
      );
      await expectHttpError(
        adapter.savePhoto(upload('photo.webp', jpegBytes())),
        415,
        'PHOTO_TYPE_INVALID',
      );
      expect(readdirSync(uploadsDir)).toEqual([]);
    });

    it('rejects multiple files with 400 PHOTO_COUNT_INVALID and writes nothing', async () => {
      const multiple: PhotoUpload = [
        upload('one.jpg', jpegBytes()),
        upload('two.jpg', jpegBytes()),
      ];
      await expectHttpError(
        adapter.savePhoto(multiple),
        400,
        'PHOTO_COUNT_INVALID',
      );
      expect(readdirSync(uploadsDir)).toEqual([]);
    });

    it('rejects a traversal-like client filename without writing outside UPLOADS_DIR', async () => {
      const outsidePath = join(rootDir, 'escape.jpg');
      await expectHttpError(
        adapter.savePhoto(upload('../escape.jpg', jpegBytes())),
        415,
        'PHOTO_TYPE_INVALID',
      );
      expect(readdirSync(uploadsDir)).toEqual([]);
      expect(existsSync(outsidePath)).toBe(false);
    });

    it('never reads or removes files outside UPLOADS_DIR through key traversal', async () => {
      const outsidePath = join(rootDir, 'outside-secret.jpg');
      const secret = jpegBytes('outside-secret-marker');
      writeFileSync(outsidePath, secret);
      const relativeKey = '../outside-secret.jpg';

      await expectHttpError(
        adapter.openPhoto(relativeKey),
        404,
        'PHOTO_NOT_FOUND',
      );
      await expectHttpError(
        adapter.openPhoto(`..\\outside-secret.jpg`),
        404,
        'PHOTO_NOT_FOUND',
      );
      await adapter.removePhoto(relativeKey);
      await adapter.removePhoto('../outside-secret.jpg');
      expect(readFileSync(outsidePath).equals(secret)).toBe(true);
    });

    it('returns 404 PHOTO_NOT_FOUND for an unknown valid-format key', async () => {
      await expectHttpError(
        adapter.openPhoto(`${'a'.repeat(64)}.jpg`),
        404,
        'PHOTO_NOT_FOUND',
      );
    });

    it('removes a stored photo by key and treats missing or invalid keys as no-ops', async () => {
      const key = await adapter.savePhoto(upload('one.jpg', jpegBytes()));
      expect(readdirSync(uploadsDir)).toEqual([key]);

      await adapter.removePhoto(key!);
      expect(readdirSync(uploadsDir)).toEqual([]);
      await adapter.removePhoto(key!);
      await adapter.removePhoto('../../anything.jpg');
      expect(readdirSync(uploadsDir)).toEqual([]);
    });
  });

  describe('atomic photo replacement', () => {
    let adapter: LocalDiskStorageAdapter;

    beforeEach(async () => {
      adapter = createAdapter(uploadsDir);
      await adapter.onModuleInit();
    });

    it('keeps the old photo and removes the new file when the database update fails', async () => {
      const oldBytes = jpegBytes('old-photo');
      const newBytes = pngBytes('new-photo');
      const oldKey = await adapter.savePhoto(upload('old.jpg', oldBytes));

      await expect(
        adapter.replacePhoto(oldKey, upload('new.png', newBytes), () =>
          Promise.reject(new Error('database unavailable')),
        ),
      ).rejects.toThrow('database unavailable');

      expect(readdirSync(uploadsDir)).toEqual([oldKey]);
      const openedOld = await adapter.openPhoto(oldKey!);
      expect(openedOld.contentType).toBe('image/jpeg');
      expect((await streamToBuffer(openedOld.stream)).equals(oldBytes)).toBe(
        true,
      );
    });

    it('keeps the old photo and removes the new file when validation of the replacement fails', async () => {
      const oldBytes = jpegBytes('old-photo');
      const oldKey = await adapter.savePhoto(upload('old.jpg', oldBytes));
      let updateCalled = false;

      await expectHttpError(
        adapter.replacePhoto(oldKey, upload('fake.png', jpegBytes()), () => {
          updateCalled = true;
          return Promise.resolve();
        }),
        415,
        'PHOTO_TYPE_INVALID',
      );

      expect(updateCalled).toBe(false);
      expect(readdirSync(uploadsDir)).toEqual([oldKey]);
    });

    it('removes the previous file only after the database update succeeds', async () => {
      const oldBytes = jpegBytes('old-photo');
      const newBytes = pngBytes('new-photo');
      const oldKey = await adapter.savePhoto(upload('old.jpg', oldBytes));
      const observedDuringUpdate: string[] = [];
      let updatedKey = '';
      let oldStillExistedDuringUpdate = false;

      const newKey = await adapter.replacePhoto(
        oldKey,
        upload('new.png', newBytes),
        (candidateKey) => {
          updatedKey = candidateKey;
          observedDuringUpdate.push(...readdirSync(uploadsDir).sort());
          oldStillExistedDuringUpdate = existsSync(join(uploadsDir, oldKey!));
          return Promise.resolve();
        },
      );

      expect(newKey).toBe(updatedKey);
      expect(newKey).toMatch(/^[0-9a-f]{64}\.png$/);
      expect(oldStillExistedDuringUpdate).toBe(true);
      expect(observedDuringUpdate).toEqual([oldKey, newKey].sort());
      expect(readdirSync(uploadsDir)).toEqual([newKey]);
      expect(existsSync(join(uploadsDir, oldKey!))).toBe(false);

      const openedNew = await adapter.openPhoto(newKey);
      expect(openedNew.contentType).toBe('image/png');
      expect((await streamToBuffer(openedNew.stream)).equals(newBytes)).toBe(
        true,
      );
      await expectHttpError(adapter.openPhoto(oldKey!), 404, 'PHOTO_NOT_FOUND');
    });

    it('writes the new photo when replacing an asset that had no previous photo', async () => {
      const newBytes = jpegBytes('first-photo');
      const newKey = await adapter.replacePhoto(
        null,
        upload('first.jpg', newBytes),
        () => Promise.resolve(),
      );

      expect(newKey).toMatch(/^[0-9a-f]{64}\.jpg$/);
      expect(readdirSync(uploadsDir)).toEqual([newKey]);
    });
  });

  describe('log redaction of photo bytes', () => {
    it('redacts uploaded file bytes and client filenames from structured logs', async () => {
      const adapter = createAdapter(uploadsDir);
      await adapter.onModuleInit();
      const marker = 'PHOTO_BYTES_MARKER_9F3A';
      const bytes = jpegBytes(marker);
      const key = await adapter.savePhoto(
        upload('client-secret-name.jpg', bytes),
      );
      expect(key).not.toBeNull();

      expect(
        redactLogFields({
          file: { originalname: 'client-secret-name.jpg', buffer: bytes },
          body: { photo: marker },
        }),
      ).toEqual({ file: '[REDACTED]', body: '[REDACTED]' });

      const logger = new StructuredLogger({
        logDir,
        logLevel: 'info',
        logRetentionDays: 90,
      });
      const writeSpy = jest
        .spyOn(process.stdout, 'write')
        .mockImplementation(() => true);
      try {
        logger.log('info', 'photo_storage_audit', {
          requestId: 'req-photo-1',
          photoKey: key,
          file: { originalname: 'client-secret-name.jpg', buffer: bytes },
          files: [{ buffer: bytes }],
          body: { photo: marker },
        });
      } finally {
        writeSpy.mockRestore();
      }

      const raw = readLogs(logDir);
      expect(raw).toContain('photo_storage_audit');
      expect(raw).not.toContain(marker);
      expect(raw).not.toContain('client-secret-name.jpg');
      expect(raw).not.toContain(bytes.toString('latin1'));

      const lines = raw.split('\n').filter(Boolean);
      expect(lines).toHaveLength(1);
      const parsed = JSON.parse(lines[0]) as Record<string, unknown>;
      expect(parsed.file).toBe('[REDACTED]');
      expect(parsed.files).toBe('[REDACTED]');
      expect(parsed.body).toBe('[REDACTED]');
      expect(parsed.photoKey).toBe(key);
    });
  });
});
