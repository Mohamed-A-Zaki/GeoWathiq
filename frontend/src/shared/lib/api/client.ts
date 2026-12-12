import axios from 'axios'
import type { AxiosError } from 'axios'
import { env } from '../../config/env'
import { useSessionStore } from '../../stores/session.store'
import { ApiError } from '../../types/api'
import type { ApiErrorEnvelope } from '../../types/api'
import { queryClient } from '../query/query-client'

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

const LOGIN_PATH = '/auth/login'

function isLoginRequest(error: AxiosError): boolean {
  const path = (error.config?.url ?? '').split('?')[0]
  return path.endsWith(LOGIN_PATH)
}

/**
 * Ends the client session and drops cached server data when an authenticated
 * request is rejected (PRD-010, TASK-067). A failed login keeps its form error.
 */
export function handleResponseError(error: AxiosError): Promise<never> {
  if (error.response?.status === 401 && !isLoginRequest(error)) {
    useSessionStore.getState().clearSession()
    queryClient.clear()
  }

  return Promise.reject(toApiError(error))
}

apiClient.interceptors.response.use(
  (response) => response,
  handleResponseError,
)
