import { i18n } from '@/shared/i18n'
import type { ApiErrorDetail } from '@/shared/types/api'

const NAMESPACE = 'common'

function translateIfExists(key: string): string | null {
  if (!i18n.exists(key, { ns: NAMESPACE })) {
    return null
  }

  return i18n.t(key, { ns: NAMESPACE })
}

/**
 * Resolves the localized message for an API error code in the active
 * language. Unknown codes keep the server-provided fallback message.
 */
export function localizeErrorCode(code: string, fallback?: string): string {
  return (
    translateIfExists(`errors.codes.${code}`) ??
    fallback ??
    i18n.t('errors.generic', { ns: NAMESPACE })
  )
}

export function localizeNetworkError(fallback?: string): string {
  return (
    translateIfExists('errors.network') ??
    fallback ??
    i18n.t('errors.generic', { ns: NAMESPACE })
  )
}

export function localizeHttpError(fallback?: string): string {
  return (
    translateIfExists('errors.http') ??
    fallback ??
    i18n.t('errors.generic', { ns: NAMESPACE })
  )
}

const DETAIL_SUFFIX_FALLBACKS = [
  'REQUIRED',
  'INVALID',
  'LENGTH',
  'UNKNOWN_FIELD',
] as const

function isApiErrorDetail(value: unknown): value is ApiErrorDetail {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const detail = value as Partial<ApiErrorDetail>
  return (
    typeof detail.field === 'string' &&
    typeof detail.code === 'string' &&
    typeof detail.message === 'string'
  )
}

/**
 * Resolves the localized message for a validation detail code. Exact keys win;
 * field-prefixed codes such as `NAME_REQUIRED` fall back to their suffix key
 * (`REQUIRED`); anything unknown keeps the server message.
 */
export function localizeDetailCode(code: string, fallback: string): string {
  const exact = translateIfExists(`errors.details.${code}`)
  if (exact !== null) {
    return exact
  }

  for (const suffix of DETAIL_SUFFIX_FALLBACKS) {
    if (code.endsWith(`_${suffix}`)) {
      const localized = translateIfExists(`errors.details.${suffix}`)
      if (localized !== null) {
        return localized
      }
    }
  }

  return fallback
}

/**
 * Localizes each `{field, code, message}` validation detail while keeping the
 * code and field intact so callers can still map it to a form field.
 */
export function localizeApiDetails(details: unknown): unknown {
  if (!Array.isArray(details)) {
    return details
  }

  return details.map((detail) => {
    if (!isApiErrorDetail(detail)) {
      return detail
    }

    return {
      ...detail,
      message: localizeDetailCode(detail.code, detail.message),
    }
  })
}

export { isApiErrorDetail }
