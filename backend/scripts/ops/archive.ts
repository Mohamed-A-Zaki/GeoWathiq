import { randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { lstat, mkdir, open, readdir, rm, unlink } from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip } from 'node:zlib';
import { isPathInside, OpsError } from './common';

const TAR_BLOCK_SIZE = 512;
const TAR_END_BLOCKS = 1024;
const COPY_BUFFER_BYTES = 64 * 1024;

export interface UploadFileEntry {
  relativePath: string;
  absolutePath: string;
  size: number;
  mtimeSeconds: number;
}

export interface UploadsArchiveStats {
  fileCount: number;
  totalBytes: number;
}

/**
 * Recursively lists regular files under the uploads root in deterministic
 * order. Symbolic links and special files are rejected so the archive can
 * never pull data from outside `UPLOADS_DIR`.
 */
export async function collectUploadFiles(
  rootDir: string,
): Promise<UploadFileEntry[]> {
  const files: UploadFileEntry[] = [];

  async function walk(dir: string, prefix: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    entries.sort((left, right) =>
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
    );

    for (const entry of entries) {
      const absolutePath = path.join(dir, entry.name);
      const relativePath =
        prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      const stats = await lstat(absolutePath);

      if (stats.isSymbolicLink()) {
        throw new OpsError(
          `Uploads directory contains a symbolic link, which is not allowed: ${relativePath}`,
        );
      }

      if (stats.isDirectory()) {
        await walk(absolutePath, relativePath);
        continue;
      }

      if (!stats.isFile()) {
        throw new OpsError(
          `Uploads directory contains an unsupported entry: ${relativePath}`,
        );
      }

      files.push({
        relativePath,
        absolutePath,
        size: stats.size,
        mtimeSeconds: Math.floor(stats.mtimeMs / 1000),
      });
    }
  }

  await walk(rootDir, '');
  files.sort((left, right) =>
    left.relativePath < right.relativePath
      ? -1
      : left.relativePath > right.relativePath
        ? 1
        : 0,
  );
  return files;
}

function splitTarPath(relativePath: string): { prefix: string; name: string } {
  if (Buffer.byteLength(relativePath, 'utf8') <= 100) {
    return { prefix: '', name: relativePath };
  }

  let index = relativePath.lastIndexOf('/');
  while (index > 0) {
    const prefix = relativePath.slice(0, index);
    const name = relativePath.slice(index + 1);
    if (
      name !== '' &&
      Buffer.byteLength(name, 'utf8') <= 100 &&
      Buffer.byteLength(prefix, 'utf8') <= 155
    ) {
      return { prefix, name };
    }
    index = relativePath.lastIndexOf('/', index - 1);
  }

  throw new OpsError(
    `Uploads file path is too long for the archive format: ${relativePath}`,
  );
}

function writeOctalField(
  buffer: Buffer,
  value: number,
  offset: number,
  length: number,
): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new OpsError('Uploads archive value is out of range');
  }
  const octal = value.toString(8);
  if (octal.length > length - 1) {
    throw new OpsError('Uploads archive value is too large');
  }
  buffer.write(octal.padStart(length - 1, '0'), offset, 'ascii');
  buffer.writeUInt8(0, offset + length - 1);
}

function writeTarHeader(entry: UploadFileEntry): Buffer {
  const header = Buffer.alloc(TAR_BLOCK_SIZE, 0);
  const { prefix, name } = splitTarPath(entry.relativePath);
  if (Buffer.byteLength(name, 'utf8') > 100) {
    throw new OpsError('Uploads archive entry name is too long');
  }

  header.write(name, 0, 100, 'utf8');
  writeOctalField(header, 0o600, 100, 8);
  writeOctalField(header, 0, 108, 8);
  writeOctalField(header, 0, 116, 8);
  writeOctalField(header, entry.size, 124, 12);
  writeOctalField(header, entry.mtimeSeconds, 136, 12);
  header.fill(0x20, 148, 156);
  header.writeUInt8('0'.charCodeAt(0), 156);
  header.write('ustar\u0000', 257, 'ascii');
  header.write('00', 263, 'ascii');
  if (prefix !== '') {
    header.write(prefix, 345, 155, 'utf8');
  }

  let checksum = 0;
  for (const byte of header) {
    checksum += byte;
  }
  const checksumText = checksum.toString(8).padStart(6, '0');
  if (checksumText.length > 6) {
    throw new OpsError('Uploads archive checksum overflow');
  }
  header.write(checksumText, 148, 'ascii');
  header.writeUInt8(0, 154);
  header.writeUInt8(0x20, 155);
  return header;
}

async function writeAll(
  handle: FileHandle,
  buffer: Buffer,
  length = buffer.length,
): Promise<void> {
  let written = 0;
  while (written < length) {
    const result = await handle.write(buffer, written, length - written, null);
    written += result.bytesWritten;
    if (result.bytesWritten === 0) {
      throw new OpsError('Could not write the uploads archive');
    }
  }
}

/**
 * Creates a gzip-compressed tar archive of every regular file in
 * `sourceDir`. Paths are stored relative to `sourceDir` using `/` separators.
 */
export async function createUploadsArchive(
  sourceDir: string,
  archivePath: string,
): Promise<UploadsArchiveStats> {
  const files = await collectUploadFiles(sourceDir);
  const tarPath = `${archivePath}.tar.tmp-${String(process.pid)}-${randomBytes(4).toString('hex')}`;
  let totalBytes = 0;

  try {
    const handle = await open(tarPath, 'wx', 0o600);
    try {
      for (const file of files) {
        await writeAll(handle, writeTarHeader(file));

        let copied = 0;
        for await (const chunk of createReadStream(file.absolutePath)) {
          const buffer = chunk as Buffer;
          copied += buffer.length;
          await writeAll(handle, buffer);
        }

        if (copied !== file.size) {
          throw new OpsError(
            `Uploads file changed while it was being archived: ${file.relativePath}`,
          );
        }

        const padding =
          (TAR_BLOCK_SIZE - (file.size % TAR_BLOCK_SIZE)) % TAR_BLOCK_SIZE;
        if (padding > 0) {
          await writeAll(handle, Buffer.alloc(padding, 0));
        }
        totalBytes += file.size;
      }

      await writeAll(handle, Buffer.alloc(TAR_END_BLOCKS, 0));
    } finally {
      await handle.close();
    }

    await pipeline(
      createReadStream(tarPath),
      createGzip({ level: 9 }),
      createWriteStream(archivePath, { mode: 0o600 }),
    );
  } finally {
    await rm(tarPath, { force: true }).catch(() => undefined);
  }

  return { fileCount: files.length, totalBytes };
}

/**
 * Resolves one archive entry beneath `destinationDir`, rejecting absolute
 * paths, drive/backslash tricks, `.`/`..` segments, and any escape.
 */
export function resolveArchiveEntryPath(
  destinationDir: string,
  entryName: string,
): string {
  if (
    entryName === '' ||
    entryName.includes('\u0000') ||
    entryName.includes('\\') ||
    entryName.startsWith('/')
  ) {
    throw new OpsError('Uploads archive contains an unsafe file path');
  }

  const segments = entryName.split('/');
  for (const segment of segments) {
    if (segment === '' || segment === '.' || segment === '..') {
      throw new OpsError('Uploads archive contains an unsafe file path');
    }
  }

  const root = path.resolve(destinationDir);
  const resolved = path.resolve(root, ...segments);
  if (!isPathInside(root, resolved) || resolved === root) {
    throw new OpsError('Uploads archive contains an unsafe file path');
  }

  return resolved;
}

function readTarString(buffer: Buffer, offset: number, length: number): string {
  const slice = buffer.subarray(offset, offset + length);
  const end = slice.indexOf(0);
  return slice.subarray(0, end === -1 ? slice.length : end).toString('utf8');
}

function parseTarOctal(
  buffer: Buffer,
  offset: number,
  length: number,
  label: string,
): number {
  const text = readTarString(buffer, offset, length).trim();
  if (text === '') {
    return 0;
  }
  if (!/^[0-7]+$/.test(text)) {
    throw new OpsError(`Uploads archive ${label} is invalid`);
  }
  const value = Number.parseInt(text, 8);
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new OpsError(`Uploads archive ${label} is out of range`);
  }
  return value;
}

interface ParsedTarHeader {
  name: string;
  size: number;
  type: string;
}

function parseTarHeader(header: Buffer): ParsedTarHeader {
  const namePart = readTarString(header, 0, 100);
  const prefixPart = readTarString(header, 345, 155);
  const name = prefixPart === '' ? namePart : `${prefixPart}/${namePart}`;
  const size = parseTarOctal(header, 124, 12, 'size');
  const typeByte = header[156];
  const type = typeByte === 0 ? '0' : String.fromCharCode(typeByte);

  const storedChecksum = parseTarOctal(header, 148, 8, 'checksum');
  const checksumBuffer = Buffer.from(header);
  checksumBuffer.fill(0x20, 148, 156);
  let computedChecksum = 0;
  for (const byte of checksumBuffer) {
    computedChecksum += byte;
  }
  if (storedChecksum !== computedChecksum) {
    throw new OpsError('Uploads archive header checksum is invalid');
  }

  return { name, size, type };
}

async function readExactly(
  handle: FileHandle,
  buffer: Buffer,
  length: number,
  position: number,
): Promise<void> {
  let read = 0;
  while (read < length) {
    const result = await handle.read(
      buffer,
      read,
      length - read,
      position + read,
    );
    if (result.bytesRead === 0) {
      throw new OpsError('Uploads archive is truncated');
    }
    read += result.bytesRead;
  }
}

async function assertOnlyZeroBytes(
  handle: FileHandle,
  start: number,
  fileSize: number,
): Promise<void> {
  const buffer = Buffer.alloc(COPY_BUFFER_BYTES);
  let position = start;
  while (position < fileSize) {
    const length = Math.min(COPY_BUFFER_BYTES, fileSize - position);
    await readExactly(handle, buffer, length, position);
    for (let index = 0; index < length; index += 1) {
      if (buffer[index] !== 0) {
        throw new OpsError(
          'Uploads archive has trailing data after the end marker',
        );
      }
    }
    position += length;
  }
}

/**
 * Extracts a gzip-compressed tar uploads archive into `destinationDir`.
 * Only regular-file entries with relative safe paths are accepted; any entry
 * that could escape the destination or any unsupported entry type fails.
 */
export async function extractUploadsArchive(
  archivePath: string,
  destinationDir: string,
  tempFileParent: string,
): Promise<UploadsArchiveStats> {
  const root = path.resolve(destinationDir);
  await mkdir(root, { recursive: true, mode: 0o700 });

  const tempTarPath = path.join(
    tempFileParent,
    `.geowathiq-archive-${String(process.pid)}-${randomBytes(6).toString('hex')}.tar`,
  );

  try {
    await pipeline(
      createReadStream(archivePath),
      createGunzip(),
      createWriteStream(tempTarPath, { mode: 0o600 }),
    );

    const tarHandle = await open(tempTarPath, 'r');
    try {
      const tarSize = (await tarHandle.stat()).size;
      const header = Buffer.alloc(TAR_BLOCK_SIZE);
      const copyBuffer = Buffer.alloc(COPY_BUFFER_BYTES);
      let offset = 0;
      let fileCount = 0;
      let totalBytes = 0;
      let sawEndMarker = false;

      while (offset + TAR_BLOCK_SIZE <= tarSize) {
        await readExactly(tarHandle, header, TAR_BLOCK_SIZE, offset);
        offset += TAR_BLOCK_SIZE;

        if (header.every((byte) => byte === 0)) {
          sawEndMarker = true;
          await assertOnlyZeroBytes(tarHandle, offset, tarSize);
          offset = tarSize;
          break;
        }

        const parsed = parseTarHeader(header);
        if (parsed.type !== '0') {
          throw new OpsError(
            'Uploads archive contains an unsupported entry type',
          );
        }

        const targetPath = resolveArchiveEntryPath(root, parsed.name);
        await mkdir(path.dirname(targetPath), {
          recursive: true,
          mode: 0o700,
        });

        const handle = await open(targetPath, 'wx', 0o600);
        try {
          let remaining = parsed.size;
          while (remaining > 0) {
            const length = Math.min(remaining, copyBuffer.length);
            if (offset + length > tarSize) {
              throw new OpsError('Uploads archive is truncated');
            }
            await readExactly(tarHandle, copyBuffer, length, offset);
            offset += length;
            await writeAll(handle, copyBuffer, length);
            remaining -= length;
          }
        } finally {
          await handle.close();
        }

        const padding =
          (TAR_BLOCK_SIZE - (parsed.size % TAR_BLOCK_SIZE)) % TAR_BLOCK_SIZE;
        if (offset + padding > tarSize) {
          throw new OpsError('Uploads archive is truncated');
        }
        offset += padding;
        fileCount += 1;
        totalBytes += parsed.size;
      }

      if (!sawEndMarker) {
        throw new OpsError('Uploads archive is truncated');
      }

      return { fileCount, totalBytes };
    } finally {
      await tarHandle.close();
    }
  } finally {
    await unlink(tempTarPath).catch(() => undefined);
  }
}
