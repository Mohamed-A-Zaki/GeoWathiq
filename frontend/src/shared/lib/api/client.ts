import axios from 'axios'
import type { AxiosError } from 'axios'
import { env } from '../../config/env'
import { ApiError } from '../../types/api'
import type { ApiErrorEnvelope } from '../../types/api'

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

function isApiErrorEnvelope(data: unknown): data is ApiErrorEnvelope {
  if (typeof data !== 'object' || data === null) {
    return false
  }

  const error = (data as { error?: unknown }).error
  if (typeof error !== 'object' || error === null) {
    return false
  }

  const { code, message } = error as { code?: unknown; message?: unknown }
  return typeof code === 'string' && typeof message === 'string'
}

function toApiError(error: AxiosError): ApiError {
  if (!error.response) {
    return new ApiError(
      'NETWORK_ERROR',
      error.message || 'The server could not be reached.',
    )
  }

  const { status, data } = error.response

  if (isApiErrorEnvelope(data)) {
    const { code, message, details } = data.error
    return new ApiError(code, message, details, status)
  }

  return new ApiError(`HTTP_${status}`, error.message, data, status)
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => Promise.reject(toApiError(error)),
)
