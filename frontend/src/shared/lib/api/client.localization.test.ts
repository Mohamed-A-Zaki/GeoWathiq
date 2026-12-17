import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { apiClient } from './client'

const originalAdapter = apiClient.defaults.adapter

const ERROR_ENVELOPE = {
  error: {
    code: 'VALIDATION_ERROR',
    message: 'validation failed',
    details: [
      {
        field: 'name',
        code: 'NAME_REQUIRED',
        message: 'name should not be empty',
      },
      {
        field: 'description',
        code: 'TOO_LONG_LENGTH',
        message: 'description is too long',
      },
      {
        field: 'custom',
        code: 'UNMAPPED_CODE',
        message: 'Server fallback message',
      },
    ],
  },
}

function respondWithEnvelope(data: unknown, status = 400): void {
  apiClient.defaults.adapter = async (config) => {
    const response: AxiosResponse = {
      data,
      status,
      statusText: 'Bad Request',
      headers: {},
      config: config as InternalAxiosRequestConfig,
    }

    throw new AxiosError(
      'Request failed',
      'ERR_BAD_RESPONSE',
      config as InternalAxiosRequestConfig,
      undefined,
      response,
    )
  }
}

async function captureApiError(): Promise<ApiError> {
  const error = await apiClient.post('/assets', {}).catch((caught) => caught)

  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

describe('apiClient error localization', () => {
  afterEach(async () => {
    apiClient.defaults.adapter = originalAdapter
    await i18n.changeLanguage('ar')
  })

  it('localizes the envelope and details[].code in English while keeping codes available', async () => {
    await i18n.changeLanguage('en')
    respondWithEnvelope(ERROR_ENVELOPE)

    const error = await captureApiError()

    expect(error.code).toBe('VALIDATION_ERROR')
    expect(error.status).toBe(400)
    expect(error.message).toBe('Some of the entered values are invalid.')
    expect(error.details).toEqual([
      {
        field: 'name',
        code: 'NAME_REQUIRED',
        message: 'This field is required.',
      },
      {
        field: 'description',
        code: 'TOO_LONG_LENGTH',
        message: 'This value has an invalid length.',
      },
      {
        field: 'custom',
        code: 'UNMAPPED_CODE',
        message: 'Server fallback message',
      },
    ])
  })

  it('localizes the envelope and details[].code in Arabic while keeping codes available', async () => {
    await i18n.changeLanguage('ar')
    respondWithEnvelope(ERROR_ENVELOPE)

    const error = await captureApiError()

    expect(error.code).toBe('VALIDATION_ERROR')
    expect(error.message).toBe('بعض القيم المدخلة غير صالحة.')
    expect(error.details).toEqual([
      {
        field: 'name',
        code: 'NAME_REQUIRED',
        message: 'هذا الحقل مطلوب.',
      },
      {
        field: 'description',
        code: 'TOO_LONG_LENGTH',
        message: 'طول هذه القيمة غير صالح.',
      },
      {
        field: 'custom',
        code: 'UNMAPPED_CODE',
        message: 'Server fallback message',
      },
    ])
  })

  it('keeps the server fallback for an unknown error code', async () => {
    await i18n.changeLanguage('en')
    respondWithEnvelope(
      {
        error: {
          code: 'SOMETHING_NEW',
          message: 'Server-specific message',
        },
      },
      418,
    )

    const error = await captureApiError()

    expect(error.code).toBe('SOMETHING_NEW')
    expect(error.message).toBe('Server-specific message')
    expect(error.status).toBe(418)
  })
})
