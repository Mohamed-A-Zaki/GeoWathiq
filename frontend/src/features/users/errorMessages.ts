import { ApiError } from '@/shared/types/api'

/**
 * Maps a users API failure to a translation key under `users.errors`.
 * Unknown failures fall back to the generic message (PRD-002, PRD-009, PRD-032).
 */
export type UsersErrorKey =
  'duplicateEmail' | 'lastAdmin' | 'createdAssets' | 'notFound' | 'generic'

export function usersErrorKey(error: unknown): UsersErrorKey | null {
  if (!error) {
    return null
  }

  if (!(error instanceof ApiError)) {
    return 'generic'
  }

  switch (error.code) {
    case 'DUPLICATE_EMAIL':
      return 'duplicateEmail'
    case 'LAST_ADMIN':
      return 'lastAdmin'
    case 'USER_CREATED_ASSETS':
      return 'createdAssets'
    case 'USER_NOT_FOUND':
      return 'notFound'
    default:
      return 'generic'
  }
}
