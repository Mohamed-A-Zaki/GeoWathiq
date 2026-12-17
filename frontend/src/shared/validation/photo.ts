import {
  ASSET_PHOTO_ALLOWED_EXTENSIONS,
  ASSET_PHOTO_JPEG_MAGIC_BYTES,
  ASSET_PHOTO_JPEG_MIME_TYPE,
  ASSET_PHOTO_MAX_BYTES,
  ASSET_PHOTO_PNG_MAGIC_BYTES,
  ASSET_PHOTO_PNG_MIME_TYPE,
  type AssetPhotoExtension,
  type PhotoFileValidationErrorCode,
  type PhotoValidationErrorCode,
} from './limits'

/**
 * Shape mirroring a browser `File` (`name`, `size`, `type`) and the backend
 * upload candidate (`originalname`, `buffer`) so the same checks can run
 * before upload and in tests.
 */
export interface PhotoFileCandidate {
  name?: string
  originalname?: string
  filename?: string
  size?: number
  type?: string
  buffer?: Uint8Array
}

export function getPhotoExtension(
  filename: string,
): AssetPhotoExtension | null {
  const lower = filename.toLowerCase()
  const dot = lower.lastIndexOf('.')
  if (dot < 0) {
    return null
  }

  const extension = lower.slice(dot)
  return (ASSET_PHOTO_ALLOWED_EXTENSIONS as readonly string[]).includes(
    extension,
  )
    ? (extension as AssetPhotoExtension)
    : null
}

export function hasMagicBytes(
  bytes: Uint8Array,
  signature: readonly number[],
): boolean {
  return (
    bytes.length >= signature.length &&
    signature.every((byte, index) => bytes[index] === byte)
  )
}

export function matchesPhotoMagic(
  bytes: Uint8Array,
  extension: AssetPhotoExtension,
): boolean {
  return extension === '.png'
    ? hasMagicBytes(bytes, ASSET_PHOTO_PNG_MAGIC_BYTES)
    : hasMagicBytes(bytes, ASSET_PHOTO_JPEG_MAGIC_BYTES)
}

export function expectedPhotoMimeType(
  extension: AssetPhotoExtension,
): typeof ASSET_PHOTO_JPEG_MIME_TYPE | typeof ASSET_PHOTO_PNG_MIME_TYPE {
  return extension === '.png'
    ? ASSET_PHOTO_PNG_MIME_TYPE
    : ASSET_PHOTO_JPEG_MIME_TYPE
}

export function validatePhotoCount(
  count: number,
  options: { required?: boolean } = {},
): PhotoValidationErrorCode | null {
  if (!Number.isInteger(count) || count < 0) {
    return 'PHOTO_COUNT_INVALID'
  }

  const required = options.required ?? true
  if (count === 0) {
    return required ? 'PHOTO_REQUIRED' : null
  }

  if (count > 1) {
    return 'PHOTO_COUNT_INVALID'
  }

  return null
}

/**
 * Validates one photo file against the shared limits: `.jpg`/`.jpeg`/`.png`
 * extension, matching MIME type when the browser supplies one, matching
 * JPEG/PNG magic bytes when bytes are available, and at most 5,242,880 bytes.
 * The backend repeats the authoritative magic-byte and size check.
 */
export function validatePhotoFile(
  value: unknown,
  options: { required?: boolean } = {},
): PhotoFileValidationErrorCode | null {
  if (value === undefined || value === null) {
    const required = options.required ?? true
    return required ? 'PHOTO_REQUIRED' : null
  }

  if (typeof value !== 'object') {
    return 'PHOTO_TYPE_INVALID'
  }

  const file = value as PhotoFileCandidate
  const filename = file.name ?? file.originalname ?? file.filename
  if (typeof filename !== 'string' || filename.trim() === '') {
    return 'PHOTO_TYPE_INVALID'
  }

  if (
    file.size !== undefined &&
    (typeof file.size !== 'number' ||
      !Number.isFinite(file.size) ||
      file.size < 0)
  ) {
    return 'PHOTO_TYPE_INVALID'
  }

  const buffer = file.buffer
  const bufferSize = buffer instanceof Uint8Array ? buffer.length : null
  const effectiveSize =
    typeof file.size === 'number'
      ? bufferSize === null
        ? file.size
        : Math.max(file.size, bufferSize)
      : bufferSize

  if (effectiveSize === null) {
    return 'PHOTO_TYPE_INVALID'
  }

  if (effectiveSize > ASSET_PHOTO_MAX_BYTES) {
    return 'PHOTO_TOO_LARGE'
  }

  const extension = getPhotoExtension(filename)
  if (!extension) {
    return 'PHOTO_TYPE_INVALID'
  }

  if (
    typeof file.type === 'string' &&
    file.type !== '' &&
    file.type.toLowerCase() !== expectedPhotoMimeType(extension)
  ) {
    return 'PHOTO_TYPE_INVALID'
  }

  if (buffer instanceof Uint8Array && !matchesPhotoMagic(buffer, extension)) {
    return 'PHOTO_TYPE_INVALID'
  }

  return null
}

/**
 * Validates a file input list: at most one file by default; pass
 * `{ required: false }` for the optional asset photo.
 */
export function validatePhotoUpload(
  files: unknown,
  options: { required?: boolean } = {},
): PhotoValidationErrorCode | null {
  if (files === undefined || files === null) {
    return validatePhotoCount(0, options)
  }

  if (!Array.isArray(files)) {
    return 'PHOTO_COUNT_INVALID'
  }

  const countError = validatePhotoCount(files.length, options)
  if (countError || files.length === 0) {
    return countError
  }

  return validatePhotoFile(files[0], { required: false })
}
