import { ApiError } from '@/shared/types/api'

/**
 * Maps an accounts API failure to a localized message key (PRD-002, PRD-009,
 * PRD-047). Known codes use the shared validation namespace where available;
 * `USER_NOT_FOUND` and unknown failures use the `users.errors` keys.
 */
export type UsersErrorKey =
  | 'USERNAME_TAKEN'
  | 'SELF_ACTION_NOT_ALLOWED'
  | 'LAST_ACTIVE_ADMIN'
  | 'NOT_AUTHORIZED'
  | 'UNAUTHORIZED'
  | 'USER_NOT_FOUND'
  | 'GENERIC'

export function usersErrorKey(error: unknown): UsersErrorKey | null {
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
    case 'USERNAME_TAKEN':
      return 'USERNAME_TAKEN'
    case 'SELF_ACTION_NOT_ALLOWED':
      return 'SELF_ACTION_NOT_ALLOWED'
    case 'LAST_ACTIVE_ADMIN':
      return 'LAST_ACTIVE_ADMIN'
    case 'USER_NOT_FOUND':
      return 'USER_NOT_FOUND'
    case 'NOT_AUTHORIZED':
    case 'FORBIDDEN':
      return 'NOT_AUTHORIZED'
    case 'UNAUTHORIZED':
      return 'UNAUTHORIZED'
    default:
      return 'GENERIC'
  }
}
