import { deflateSync } from 'node:zlib';

/**
 * Generates small valid placeholder photos for the opt-in demo seed (DB-014,
 * TEST-CONDITIONS). The demo seed never ships real photos; it writes PNG and
 * JPEG files in the same private uploads layout `StorageService` uses
 * (`assets/<asset-id>/<uuid>.<ext>`).
 */
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

/** A verified valid 8x8 baseline JPEG (285 bytes). */
const DEMO_JPEG_BASE64 =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAAIAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAA//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AJIBBP/Z';

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;

  for (const byte of buffer) {
    crc ^= byte;

    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(typeAndData), 0);

  return Buffer.concat([length, typeAndData, checksum]);
}

/** Returns a `size`×`size` RGB PNG filled with one colour. */
export function solidColorPng(
  size: number,
  [red, green, blue]: [number, number, number],
): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: truecolour (RGB)
  header[10] = 0; // compression
  header[11] = 0; // filter
  header[12] = 0; // interlace

  const scanline = Buffer.alloc(1 + size * 3);

  for (let x = 0; x < size; x += 1) {
    scanline[1 + x * 3] = red;
    scanline[2 + x * 3] = green;
    scanline[3 + x * 3] = blue;
  }

  const raw = Buffer.concat(Array.from({ length: size }, () => scanline));
  const imageData = deflateSync(raw);

  return Buffer.concat([
    PNG_SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', imageData),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Returns the small valid JPEG placeholder used by the demo seed. */
export function demoPlaceholderJpeg(): Buffer {
  return Buffer.from(DEMO_JPEG_BASE64, 'base64');
}
