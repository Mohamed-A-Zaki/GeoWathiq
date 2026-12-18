import { ApiError } from '@/shared/types/api'

/**
 * Maps a categories API failure to a localized message key (PRD-015, PRD-016,
 * PRD-019). Per-language duplicate codes are handled on their form fields;
 * everything else falls back to the categories error copy.
 */
export type CategoriesErrorKey =
  | 'CATEGORY_NAME_AR_TAKEN'
  | 'CATEGORY_NAME_EN_TAKEN'
  | 'CATEGORY_IN_USE'
  | 'CATEGORY_NOT_FOUND'
  | 'NOT_AUTHORIZED'
  | 'UNAUTHORIZED'
  | 'GENERIC'

export type CategoryNameField = 'nameAr' | 'nameEn'

export function categoriesErrorKey(error: unknown): CategoriesErrorKey | null {
  if (!error) {
    return null
  }

  if (!(error instanceof ApiError)) {
    return 'GENERIC'
  }

  if (error.status === 403) {
    return 'NOT_AUTHORIZED'
  }

  if (error.status === 401) {
    return 'UNAUTHORIZED'
  }

  switch (error.code) {
    case 'CATEGORY_NAME_AR_TAKEN':
      return 'CATEGORY_NAME_AR_TAKEN'
    case 'CATEGORY_NAME_EN_TAKEN':
      return 'CATEGORY_NAME_EN_TAKEN'
    case 'CATEGORY_IN_USE':
      return 'CATEGORY_IN_USE'
    case 'CATEGORY_NOT_FOUND':
      return 'CATEGORY_NOT_FOUND'
    case 'NOT_AUTHORIZED':
    case 'FORBIDDEN':
      return 'NOT_AUTHORIZED'
    case 'UNAUTHORIZED':
      return 'UNAUTHORIZED'
    default:
      return 'GENERIC'
  }
}

/** Returns the form field that owns a per-language duplicate error. */
export function categoryDuplicateField(
  error: unknown,
): CategoryNameField | null {
  if (!(error instanceof ApiError)) {
    return null
  }

  if (error.code === 'CATEGORY_NAME_AR_TAKEN') {
    return 'nameAr'
  }

  if (error.code === 'CATEGORY_NAME_EN_TAKEN') {
    return 'nameEn'
  }

  return null
}
