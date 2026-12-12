import { deflateSync } from 'node:zlib';

/**
 * Generates a valid solid-colour PNG for seeded demo assets (DB-014). The demo
 * seed cannot ship real photos, but `photo_path` is required and the photo
 * endpoint streams a real file, so the seed writes its own placeholder images.
 */
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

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
