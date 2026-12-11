import { ApiError } from '@/shared/types/api'

/**
 * Maps a categories API failure to a translation key under `categories.errors`.
 * Unknown failures fall back to the generic message (PRD-016, PRD-019).
 */
export type CategoriesErrorKey =
  'duplicateName' | 'inUse' | 'notFound' | 'generic'

export function categoriesErrorKey(error: unknown): CategoriesErrorKey | null {
  if (!error) {
    return null
  }

  if (!(error instanceof ApiError)) {
    return 'generic'
  }

  switch (error.code) {
    case 'CATEGORY_NAME_TAKEN':
      return 'duplicateName'
    case 'CATEGORY_IN_USE':
      return 'inUse'
    case 'CATEGORY_NOT_FOUND':
      return 'notFound'
    default:
      return 'generic'
  }
}
