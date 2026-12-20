import { describe, expect, it } from 'vitest'
import arValidation from '../i18n/locales/ar/validation.json'
import enValidation from '../i18n/locales/en/validation.json'

const REQUIRED_CODES = [
  'USERNAME_REQUIRED',
  'USERNAME_LENGTH',
  'USERNAME_CHARACTERS',
  'FULL_NAME_REQUIRED',
  'FULL_NAME_LENGTH',
  'PASSWORD_REQUIRED',
  'PASSWORD_LENGTH',
  'PASSWORD_CHARACTERS',
  'CATEGORY_NAME_AR_REQUIRED',
  'CATEGORY_NAME_AR_LENGTH',
  'CATEGORY_NAME_EN_REQUIRED',
  'CATEGORY_NAME_EN_LENGTH',
  'CATEGORY_DESCRIPTION_LENGTH',
  'ASSET_NAME_REQUIRED',
  'ASSET_NAME_LENGTH',
  'ASSET_NOTES_LENGTH',
  'LOCATION_REQUIRED',
  'LOCATION_OUTSIDE_KSA',
  'PHOTO_REQUIRED',
  'PHOTO_TOO_LARGE',
  'PHOTO_TYPE_INVALID',
  'PHOTO_COUNT_INVALID',
  'ASSET_STATUS_INVALID',
  'USERNAME_TAKEN',
  'CATEGORY_NAME_AR_TAKEN',
  'CATEGORY_NAME_EN_TAKEN',
  'CATEGORY_IN_USE',
  'SELF_ACTION_NOT_ALLOWED',
  'LAST_ACTIVE_ADMIN',
  'INVALID_CREDENTIALS',
  'PASSWORD_MISMATCH',
  'PASSWORD_CHANGE_REQUIRED',
  'PASSWORD_UNCHANGED',
  'UNAUTHORIZED',
  'NOT_AUTHORIZED',
  'FORBIDDEN',
  'TOO_MANY_ATTEMPTS',
] as const

describe('validation.json validation error messages', () => {
  it.each(REQUIRED_CODES)(
    'covers %s in Arabic and English with distinct messages',
    (code) => {
      const ar = (arValidation as Record<string, string>)[code]
      const en = (enValidation as Record<string, string>)[code]

      expect(typeof en).toBe('string')
      expect(en.length).toBeGreaterThan(0)
      expect(typeof ar).toBe('string')
      expect(ar.length).toBeGreaterThan(0)
      expect(ar).not.toBe(en)
    },
  )

  it('keeps the Arabic and English key sets identical', () => {
    expect(Object.keys(arValidation).sort()).toEqual(
      Object.keys(enValidation).sort(),
    )
    expect(Object.keys(enValidation).sort()).toEqual(
      [...REQUIRED_CODES, 'CSRF_ORIGIN_REJECTED'].sort(),
    )
  })
})
