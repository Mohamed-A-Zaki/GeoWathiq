/**
 * Small image fixtures for the asset photo tests. The backend only checks the
 * declared MIME type and the leading magic bytes, so a valid 1x1 image is
 * enough to prove a real JPEG/PNG/WebP upload (ARCH-038).
 */
export interface PhotoFixture {
  buffer: Buffer;
  filename: string;
  contentType: string;
  extension: string;
}

const JPEG_BASE64 =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/EH//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EH//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/EH//2Q==';

const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=';

const WEBP_BASE64 =
  'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJQBOgCHwAP7+4f4AAA==';

export const JPEG_PHOTO: PhotoFixture = {
  buffer: Buffer.from(JPEG_BASE64, 'base64'),
  filename: 'photo.jpg',
  contentType: 'image/jpeg',
  extension: 'jpg',
};

export const PNG_PHOTO: PhotoFixture = {
  buffer: Buffer.from(PNG_BASE64, 'base64'),
  filename: 'photo.png',
  contentType: 'image/png',
  extension: 'png',
};

export const WEBP_PHOTO: PhotoFixture = {
  buffer: Buffer.from(WEBP_BASE64, 'base64'),
  filename: 'photo.webp',
  contentType: 'image/webp',
  extension: 'webp',
};

/** A text file declared as an image, rejected by the MIME check. */
export const WRONG_TYPE_PHOTO: PhotoFixture = {
  buffer: Buffer.from('this is not an image'),
  filename: 'photo.txt',
  contentType: 'text/plain',
  extension: 'txt',
};

/** PNG bytes declared as a JPEG, rejected by the magic-byte check. */
export const MISMATCHED_PHOTO: PhotoFixture = {
  buffer: PNG_PHOTO.buffer,
  filename: 'photo.jpg',
  contentType: 'image/jpeg',
  extension: 'jpg',
};

/** A JPEG-declared file one byte over the 5 MiB limit. */
export function oversizedPhoto(): PhotoFixture {
  const buffer = Buffer.alloc(5 * 1024 * 1024 + 1);

  buffer.set([0xff, 0xd8, 0xff], 0);

  return {
    buffer,
    filename: 'photo.jpg',
    contentType: 'image/jpeg',
    extension: 'jpg',
  };
}
