import { describe, expect, it } from 'vitest'
import {
  ASSET_PHOTO_MAX_BYTES,
  expectedPhotoMimeType,
  getPhotoExtension,
  hasMagicBytes,
  matchesPhotoMagic,
  validatePhotoCount,
  validatePhotoFile,
  validatePhotoUpload,
} from './index'

const JPEG_HEADER = new Uint8Array([0xff, 0xd8, 0xff, 0xe0])
const PNG_HEADER = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])
const NOT_AN_IMAGE = new Uint8Array([0x47, 0x49, 0x46, 0x38])

function browserFile(
  name: string,
  size: number,
  type = 'image/jpeg',
): { name: string; size: number; type: string } {
  return { name, size, type }
}

describe('shared frontend photo validation (TDR-022)', () => {
  it('uses the approved 5,242,880 byte threshold', () => {
    expect(ASSET_PHOTO_MAX_BYTES).toBe(5_242_880)
  })

  it('recognizes only the allowed extensions case-insensitively', () => {
    expect(getPhotoExtension('photo.jpg')).toBe('.jpg')
    expect(getPhotoExtension('photo.JPEG')).toBe('.jpeg')
    expect(getPhotoExtension('photo.PnG')).toBe('.png')
    expect(getPhotoExtension('photo.webp')).toBeNull()
    expect(getPhotoExtension('photo.gif')).toBeNull()
    expect(getPhotoExtension('photo')).toBeNull()
  })

  it('checks JPEG and PNG magic bytes and MIME types', () => {
    expect(hasMagicBytes(JPEG_HEADER, [0xff, 0xd8, 0xff])).toBe(true)
    expect(hasMagicBytes(PNG_HEADER, [0x89, 0x50, 0x4e, 0x47])).toBe(true)
    expect(matchesPhotoMagic(JPEG_HEADER, '.jpg')).toBe(true)
    expect(matchesPhotoMagic(JPEG_HEADER, '.jpeg')).toBe(true)
    expect(matchesPhotoMagic(PNG_HEADER, '.png')).toBe(true)
    expect(matchesPhotoMagic(PNG_HEADER, '.jpg')).toBe(false)
    expect(matchesPhotoMagic(JPEG_HEADER, '.png')).toBe(false)
    expect(matchesPhotoMagic(NOT_AN_IMAGE, '.png')).toBe(false)
    expect(expectedPhotoMimeType('.png')).toBe('image/png')
    expect(expectedPhotoMimeType('.jpg')).toBe('image/jpeg')
    expect(expectedPhotoMimeType('.jpeg')).toBe('image/jpeg')
  })

  it('passes exactly 5,242,880 bytes and rejects 5,242,881 as too large', () => {
    expect(validatePhotoFile(browserFile('photo.jpg', 5_242_880))).toBeNull()
    expect(
      validatePhotoFile(browserFile('photo.png', 5_242_880, 'image/png')),
    ).toBeNull()
    expect(validatePhotoFile(browserFile('photo.jpg', 5_242_881))).toBe(
      'PHOTO_TOO_LARGE',
    )
  })

  it('rejects wrong extensions, MIME types, magic bytes, and missing files', () => {
    expect(validatePhotoFile(undefined)).toBe('PHOTO_REQUIRED')
    expect(validatePhotoFile(null)).toBe('PHOTO_REQUIRED')
    expect(validatePhotoFile('photo.jpg')).toBe('PHOTO_TYPE_INVALID')
    expect(
      validatePhotoFile(browserFile('photo.webp', 1_024, 'image/webp')),
    ).toBe('PHOTO_TYPE_INVALID')
    expect(
      validatePhotoFile(browserFile('photo.jpg', 1_024, 'image/png')),
    ).toBe('PHOTO_TYPE_INVALID')
    expect(
      validatePhotoFile(browserFile('photo.png', 1_024, 'image/png')),
    ).toBeNull()
    expect(
      validatePhotoFile({
        name: 'photo.jpg',
        size: 1_024,
        buffer: PNG_HEADER,
      }),
    ).toBe('PHOTO_TYPE_INVALID')
    expect(
      validatePhotoFile({
        originalname: 'photo.png',
        size: 1_024,
        buffer: PNG_HEADER,
      }),
    ).toBeNull()
    expect(validatePhotoFile(browserFile('photo.jpg', -1))).toBe(
      'PHOTO_TYPE_INVALID',
    )
  })

  it('allows an omitted optional single photo', () => {
    expect(validatePhotoFile(undefined, { required: false })).toBeNull()
    expect(
      validatePhotoFile(browserFile('photo.jpg', 1_024), { required: false }),
    ).toBeNull()
  })

  it('validates photo counts: required zero/one and optional zero/one', () => {
    expect(validatePhotoCount(0)).toBe('PHOTO_REQUIRED')
    expect(validatePhotoCount(0, { required: false })).toBeNull()
    expect(validatePhotoCount(1)).toBeNull()
    expect(validatePhotoCount(2)).toBe('PHOTO_COUNT_INVALID')
    expect(validatePhotoCount(-1)).toBe('PHOTO_COUNT_INVALID')
    expect(validatePhotoCount(1.5)).toBe('PHOTO_COUNT_INVALID')
  })

  it('validates a file input list', () => {
    const file = browserFile('photo.jpg', 5_242_880)

    expect(validatePhotoUpload(undefined)).toBe('PHOTO_REQUIRED')
    expect(validatePhotoUpload(undefined, { required: false })).toBeNull()
    expect(validatePhotoUpload([], { required: false })).toBeNull()
    expect(validatePhotoUpload([file], { required: false })).toBeNull()
    expect(validatePhotoUpload([file])).toBeNull()
    expect(validatePhotoUpload([file, file])).toBe('PHOTO_COUNT_INVALID')
    expect(validatePhotoUpload('photo.jpg')).toBe('PHOTO_COUNT_INVALID')
    expect(validatePhotoUpload([browserFile('photo.jpg', 5_242_881)])).toBe(
      'PHOTO_TOO_LARGE',
    )
  })
})
