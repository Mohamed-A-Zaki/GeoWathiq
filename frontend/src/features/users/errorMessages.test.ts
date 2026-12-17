import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/types/api'
import { usersErrorKey } from './errorMessages'

describe('usersErrorKey', () => {
  it('returns null when there is no error', () => {
    expect(usersErrorKey(null)).toBeNull()
    expect(usersErrorKey(undefined)).toBeNull()
  })

  it.each([
    ['USERNAME_TAKEN', 409, 'USERNAME_TAKEN'],
    ['SELF_ACTION_NOT_ALLOWED', 409, 'SELF_ACTION_NOT_ALLOWED'],
    ['LAST_ACTIVE_ADMIN', 409, 'LAST_ACTIVE_ADMIN'],
    ['USER_NOT_FOUND', 404, 'USER_NOT_FOUND'],
    ['NOT_AUTHORIZED', 403, 'NOT_AUTHORIZED'],
    ['FORBIDDEN', 403, 'NOT_AUTHORIZED'],
    ['UNAUTHORIZED', 401, 'UNAUTHORIZED'],
    ['SERVER_ERROR', 500, 'GENERIC'],
  ])('maps %s to %s', (code, status, expected) => {
    const error = new ApiError(code, code, undefined, status)

    expect(usersErrorKey(error)).toBe(expected)
  })

  it('maps any 403 response to not-authorized and any 401 to unauthorized', () => {
    expect(
      usersErrorKey(new ApiError('UNKNOWN', 'Forbidden', undefined, 403)),
    ).toBe('NOT_AUTHORIZED')
    expect(
      usersErrorKey(new ApiError('UNKNOWN', 'Unauthorized', undefined, 401)),
    ).toBe('UNAUTHORIZED')
  })

  it('maps non-API failures to the generic message', () => {
    expect(usersErrorKey(new Error('boom'))).toBe('GENERIC')
  })
})
