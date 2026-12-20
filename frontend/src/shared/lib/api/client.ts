import axios from 'axios'
import type { AxiosError } from 'axios'
import { env } from '../../config/env'
import { useSessionStore } from '../../stores/session.store'
import { ApiError } from '../../types/api'
import type { ApiErrorEnvelope } from '../../types/api'
import { queryClient } from '../query/query-client'
import {
  localizeApiDetails,
  localizeErrorCode,
  localizeHttpError,
  localizeNetworkError,
} from './error-messages'

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

export function isApiErrorEnvelope(data: unknown): data is ApiErrorEnvelope {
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

export function toApiError(error: AxiosError): ApiError {
  if (!error.response) {
    return new ApiError(
      'NETWORK_ERROR',
      localizeNetworkError(error.message || undefined),
    )
  }

  const { status, data } = error.response

  if (isApiErrorEnvelope(data)) {
    const { code, message, details } = data.error
    return new ApiError(
      code,
      localizeErrorCode(code, message),
      localizeApiDetails(details),
      status,
    )
  }

  return new ApiError(
    `HTTP_${status}`,
    localizeHttpError(error.message || undefined),
    data,
    status,
  )
}

const SIGN_IN_PATH = '/auth/sign-in'

function isSignInRequest(error: AxiosError): boolean {
  const path = (error.config?.url ?? '').split('?')[0]
  return path.endsWith(SIGN_IN_PATH)
}

/**
 * Ends the client session and drops cached server data when an authenticated
 * request is rejected (PRD-010, TASK-067). A failed sign-in keeps its form
 * error and does not clear the current session state.
 */
export function handleResponseError(error: AxiosError): Promise<never> {
  if (error.response?.status === 401 && !isSignInRequest(error)) {
    useSessionStore.getState().clearSession()
    queryClient.clear()
  }

  return Promise.reject(toApiError(error))
}

apiClient.interceptors.response.use((response) => response, handleResponseError)
