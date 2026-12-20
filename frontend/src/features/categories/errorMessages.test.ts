import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/types/api'
import { categoriesErrorKey, categoryDuplicateField } from './errorMessages'

describe('categoriesErrorKey', () => {
  it('returns null when there is no error', () => {
    expect(categoriesErrorKey(null)).toBeNull()
    expect(categoriesErrorKey(undefined)).toBeNull()
  })

  it.each([
    ['CATEGORY_NAME_AR_TAKEN', 409, 'CATEGORY_NAME_AR_TAKEN'],
    ['CATEGORY_NAME_EN_TAKEN', 409, 'CATEGORY_NAME_EN_TAKEN'],
    ['CATEGORY_IN_USE', 409, 'CATEGORY_IN_USE'],
    ['CATEGORY_NOT_FOUND', 404, 'CATEGORY_NOT_FOUND'],
    ['NOT_AUTHORIZED', 403, 'NOT_AUTHORIZED'],
    ['FORBIDDEN', 403, 'NOT_AUTHORIZED'],
    ['UNAUTHORIZED', 401, 'UNAUTHORIZED'],
    ['SERVER_ERROR', 500, 'GENERIC'],
  ])('maps %s to %s', (code, status, expected) => {
    const error = new ApiError(code, code, undefined, status)

    expect(categoriesErrorKey(error)).toBe(expected)
  })

  it('maps any 403 response to not-authorized and any 401 to unauthorized', () => {
    expect(
      categoriesErrorKey(new ApiError('UNKNOWN', 'Forbidden', undefined, 403)),
    ).toBe('NOT_AUTHORIZED')
    expect(
      categoriesErrorKey(
        new ApiError('UNKNOWN', 'Unauthorized', undefined, 401),
      ),
    ).toBe('UNAUTHORIZED')
  })

  it('maps non-API failures to the generic message', () => {
    expect(categoriesErrorKey(new Error('boom'))).toBe('GENERIC')
  })
})

describe('categoryDuplicateField', () => {
  it('returns the matching name field for each per-language duplicate code', () => {
    expect(
      categoryDuplicateField(
        new ApiError('CATEGORY_NAME_AR_TAKEN', 'Taken', undefined, 409),
      ),
    ).toBe('nameAr')
    expect(
      categoryDuplicateField(
        new ApiError('CATEGORY_NAME_EN_TAKEN', 'Taken', undefined, 409),
      ),
    ).toBe('nameEn')
  })

  it('returns null for other errors', () => {
    expect(categoryDuplicateField(null)).toBeNull()
    expect(
      categoryDuplicateField(
        new ApiError('CATEGORY_IN_USE', 'In use', undefined, 409),
      ),
    ).toBeNull()
    expect(categoryDuplicateField(new Error('boom'))).toBeNull()
  })
})
