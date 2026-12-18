import { mapAssetDetailField } from '../../api/asset-mutations'
import type { AssetFormField } from '../../types'

/** Localized `asset-form` copy keys for server validation codes. */
export type AssetFormMessageKey =
  | 'errors.nameRequired'
  | 'errors.nameLength'
  | 'errors.categoryRequired'
  | 'errors.categoryInvalid'
  | 'errors.statusInvalid'
  | 'errors.locationRequired'
  | 'errors.locationOutsideKsa'
  | 'errors.notesLength'
  | 'errors.photoRequired'
  | 'errors.photoTooLarge'
  | 'errors.photoTypeInvalid'
  | 'errors.photoCountInvalid'
  | 'notFound.message'

const CODE_MESSAGE_KEYS: Record<string, AssetFormMessageKey> = {
  ASSET_NAME_REQUIRED: 'errors.nameRequired',
  ASSET_NAME_LENGTH: 'errors.nameLength',
  CATEGORY_REQUIRED: 'errors.categoryRequired',
  INVALID_CATEGORY: 'errors.categoryInvalid',
  CATEGORY_NOT_FOUND: 'errors.categoryInvalid',
  ASSET_STATUS_INVALID: 'errors.statusInvalid',
  LOCATION_REQUIRED: 'errors.locationRequired',
  LOCATION_OUTSIDE_KSA: 'errors.locationOutsideKsa',
  ASSET_NOTES_LENGTH: 'errors.notesLength',
  PHOTO_REQUIRED: 'errors.photoRequired',
  PHOTO_TOO_LARGE: 'errors.photoTooLarge',
  PHOTO_TYPE_INVALID: 'errors.photoTypeInvalid',
  INVALID_PHOTO_TYPE: 'errors.photoTypeInvalid',
  PHOTO_COUNT_INVALID: 'errors.photoCountInvalid',
  ASSET_NOT_FOUND: 'notFound.message',
}

/** Maps a known validation code to the form's localized message key. */
export function assetCodeMessageKey(code: string): AssetFormMessageKey | null {
  return CODE_MESSAGE_KEYS[code] ?? null
}

/** Maps a top-level validation code to the form field that owns it. */
export function assetFieldForCode(code: string): AssetFormField | null {
  if (
    code === 'ASSET_NAME_REQUIRED' ||
    code === 'ASSET_NAME_LENGTH' ||
    code === 'NAME_REQUIRED'
  ) {
    return 'name'
  }

  if (
    code === 'INVALID_CATEGORY' ||
    code === 'CATEGORY_NOT_FOUND' ||
    code === 'CATEGORY_REQUIRED' ||
    code === 'CATEGORY_ID_INVALID'
  ) {
    return 'categoryId'
  }

  if (code === 'ASSET_STATUS_INVALID' || code === 'STATUS_INVALID') {
    return 'status'
  }

  if (
    code === 'LOCATION_REQUIRED' ||
    code === 'LOCATION_OUTSIDE_KSA' ||
    code === 'LATITUDE_REQUIRED' ||
    code === 'LONGITUDE_REQUIRED' ||
    code === 'LATITUDE_INVALID' ||
    code === 'LONGITUDE_INVALID'
  ) {
    return 'location'
  }

  if (code === 'ASSET_NOTES_LENGTH' || code === 'NOTES_LENGTH') {
    return 'notes'
  }

  if (
    code.startsWith('PHOTO_') ||
    code === 'INVALID_PHOTO_TYPE' ||
    code === 'INVALID_PHOTO_UPLOAD' ||
    code === 'INVALID_PHOTO_PATH'
  ) {
    return 'photo'
  }

  return null
}

/**
 * Resolves which form field owns a server validation detail. The explicit
 * `field` path wins; known codes fill in when the server omits a path.
 */
export function assetDetailField(detail: {
  field?: string
  code: string
}): AssetFormField | null {
  const fromField = detail.field ? mapAssetDetailField(detail.field) : null

  return fromField ?? assetFieldForCode(detail.code)
}
