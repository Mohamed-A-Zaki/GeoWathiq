import { env } from '@/shared/config/env'
import { isApiErrorEnvelope } from '@/shared/lib/api/client'
import {
  localizeApiDetails,
  localizeErrorCode,
  localizeHttpError,
  localizeNetworkError,
} from '@/shared/lib/api/error-messages'
import { ApiError } from '@/shared/types/api'
import {
  ASSISTANT_SSE_EVENTS,
  type AssistantActionType,
  type AssistantPendingActionStatus,
  type AssistantSseDeltaData,
  type AssistantSseDoneData,
  type AssistantSseProposalData,
  type AssistantSseResultData,
} from '../types/assistant.types'

/** Callbacks invoked for each parsed named SSE event. */
export interface AssistantSseCallbacks {
  onDelta?: (data: AssistantSseDeltaData) => void
  onProposal?: (data: AssistantSseProposalData) => void
  onResult?: (data: AssistantSseResultData) => void
  onError?: (error: ApiError) => void
  onDone?: (data: AssistantSseDoneData) => void
}

/** Optional streaming controls, including cancellation through `AbortSignal`. */
export interface AssistantSseOptions extends AssistantSseCallbacks {
  signal?: AbortSignal
}

type JsonObject = Record<string, unknown>

function createAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('The operation was aborted.', 'AbortError')
  }
  const error = new Error('The operation was aborted.')
  error.name = 'AbortError'
  return error
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError()
  }
}

function invalidStreamError(): ApiError {
  return new ApiError(
    'ASSISTANT_STREAM_INVALID',
    localizeErrorCode(
      'ASSISTANT_STREAM_INVALID',
      'The assistant response stream was invalid.',
    ),
  )
}

function incompleteStreamError(): ApiError {
  return new ApiError(
    'ASSISTANT_STREAM_INCOMPLETE',
    localizeErrorCode(
      'ASSISTANT_STREAM_INCOMPLETE',
      'The assistant response ended before completion.',
    ),
  )
}

function parseJsonObject(data: string): JsonObject {
  let parsed: unknown
  try {
    parsed = JSON.parse(data)
  } catch {
    throw invalidStreamError()
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw invalidStreamError()
  }
  return parsed as JsonObject
}

function parseDelta(data: string): AssistantSseDeltaData {
  const payload = parseJsonObject(data)
  if (typeof payload.delta !== 'string') {
    throw invalidStreamError()
  }
  return { delta: payload.delta }
}

function parseProposal(data: string): AssistantSseProposalData {
  const payload = parseJsonObject(data)
  if (
    typeof payload.pendingActionId !== 'string' ||
    typeof payload.summary !== 'string' ||
    typeof payload.operation !== 'string' ||
    typeof payload.expiresAt !== 'string' ||
    typeof payload.status !== 'string' ||
    (payload.targetId !== undefined &&
      payload.targetId !== null &&
      typeof payload.targetId !== 'string')
  ) {
    throw invalidStreamError()
  }
  return {
    pendingActionId: payload.pendingActionId,
    summary: payload.summary,
    operation: payload.operation as AssistantActionType,
    targetId: typeof payload.targetId === 'string' ? payload.targetId : null,
    expiresAt: payload.expiresAt,
    status: payload.status as AssistantPendingActionStatus,
  }
}

function parseResult(data: string): AssistantSseResultData {
  const payload = parseJsonObject(data)
  if (
    typeof payload.messageId !== 'string' ||
    typeof payload.content !== 'string'
  ) {
    throw invalidStreamError()
  }
  return { messageId: payload.messageId, content: payload.content }
}

function parseDone(data: string): AssistantSseDoneData {
  const payload = parseJsonObject(data)
  if (typeof payload.conversationId !== 'string') {
    throw invalidStreamError()
  }
  return { conversationId: payload.conversationId }
}

function parseErrorEvent(data: string): ApiError {
  const payload = parseJsonObject(data)
  if (!isApiErrorEnvelope(payload)) {
    throw invalidStreamError()
  }
  const { code, message, details } = payload.error
  return new ApiError(
    code,
    localizeErrorCode(code, message),
    localizeApiDetails(details),
  )
}

async function responseToApiError(response: Response): Promise<ApiError> {
  let body: unknown
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (isApiErrorEnvelope(body)) {
    const { code, message, details } = body.error
    return new ApiError(
      code,
      localizeErrorCode(code, message),
      localizeApiDetails(details),
      response.status,
    )
  }
  return new ApiError(
    `HTTP_${response.status}`,
    localizeHttpError(),
    body ?? undefined,
    response.status,
  )
}

function extractLines(
  buffer: string,
  flush: boolean,
): { lines: string[]; rest: string } {
  const lines: string[] = []
  let start = 0
  for (let index = 0; index < buffer.length; index += 1) {
    const char = buffer[index]
    if (char === '\n') {
      lines.push(buffer.slice(start, index))
      start = index + 1
    } else if (char === '\r') {
      if (index + 1 >= buffer.length && !flush) {
        break
      }
      lines.push(buffer.slice(start, index))
      if (buffer[index + 1] === '\n') {
        index += 1
      }
      start = index + 1
    }
  }
  return { lines, rest: buffer.slice(start) }
}

async function streamAssistantSse(
  path: string,
  message: string,
  options: AssistantSseOptions = {},
): Promise<AssistantSseDoneData> {
  const { signal } = options
  assertNotAborted(signal)

  let response: Response
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'text/event-stream',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message }),
      signal,
    })
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) {
      throw createAbortError()
    }
    throw new ApiError('NETWORK_ERROR', localizeNetworkError())
  }

  if (!response.ok) {
    throw await responseToApiError(response)
  }
  if (!response.body) {
    throw invalidStreamError()
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let eventName = ''
  let dataLines: string[] = []
  let doneReceived = false
  let doneData: AssistantSseDoneData | null = null
  let streamError: ApiError | null = null

  const onAbort = (): void => {
    void reader.cancel().catch(() => undefined)
  }
  signal?.addEventListener('abort', onAbort, { once: true })

  const dispatch = (): void => {
    const name = eventName || 'message'
    const data = dataLines.join('\n')
    eventName = ''
    dataLines = []
    if (data === '') {
      return
    }

    switch (name) {
      case ASSISTANT_SSE_EVENTS.DELTA: {
        const payload = parseDelta(data)
        assertNotAborted(signal)
        options.onDelta?.(payload)
        break
      }
      case ASSISTANT_SSE_EVENTS.PROPOSAL: {
        const payload = parseProposal(data)
        assertNotAborted(signal)
        options.onProposal?.(payload)
        break
      }
      case ASSISTANT_SSE_EVENTS.RESULT: {
        const payload = parseResult(data)
        assertNotAborted(signal)
        options.onResult?.(payload)
        break
      }
      case ASSISTANT_SSE_EVENTS.ERROR: {
        const error = parseErrorEvent(data)
        streamError = error
        assertNotAborted(signal)
        options.onError?.(error)
        break
      }
      case ASSISTANT_SSE_EVENTS.DONE: {
        if (doneReceived) {
          return
        }
        const payload = parseDone(data)
        assertNotAborted(signal)
        doneReceived = true
        doneData = payload
        options.onDone?.(payload)
        break
      }
      default:
        // Unknown event names and the default `message` event are ignored.
        break
    }
  }

  const handleLine = (line: string): void => {
    if (line === '') {
      if (!doneReceived) {
        dispatch()
      }
      return
    }
    if (line.startsWith(':')) {
      return
    }
    const colonIndex = line.indexOf(':')
    const field = colonIndex === -1 ? line : line.slice(0, colonIndex)
    let value = colonIndex === -1 ? '' : line.slice(colonIndex + 1)
    if (value.startsWith(' ')) {
      value = value.slice(1)
    }
    if (field === 'event') {
      eventName = value
    } else if (field === 'data') {
      dataLines.push(value)
    }
  }

  const processLines = (lines: string[]): void => {
    for (const line of lines) {
      if (doneReceived) {
        return
      }
      assertNotAborted(signal)
      handleLine(line)
    }
  }

  try {
    while (!doneReceived) {
      assertNotAborted(signal)
      const { value, done } = await reader.read()
      if (signal?.aborted) {
        throw createAbortError()
      }
      if (done) {
        buffer += decoder.decode()
        const extracted = extractLines(buffer, true)
        buffer = extracted.rest
        processLines(extracted.lines)
        break
      }
      buffer += decoder.decode(value, { stream: true })
      const extracted = extractLines(buffer, false)
      buffer = extracted.rest
      processLines(extracted.lines)
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }
    if (signal?.aborted || isAbortError(error)) {
      throw createAbortError()
    }
    throw new ApiError('NETWORK_ERROR', localizeNetworkError())
  } finally {
    signal?.removeEventListener('abort', onAbort)
    try {
      await reader.cancel()
    } catch {
      // The stream may already be closed or cancelled.
    }
    try {
      reader.releaseLock()
    } catch {
      // The lock is released on cancel in supported browsers.
    }
  }

  if (doneReceived && doneData !== null) {
    if (streamError !== null) {
      throw streamError
    }
    return doneData
  }
  if (streamError !== null) {
    throw streamError
  }
  throw incompleteStreamError()
}

/**
 * Starts a new conversation with its first user message over SSE
 * (`POST /assistant/conversations`). Resolves with the terminal `done` payload
 * carrying the newly created conversation id; an error event or missing
 * terminal `done` rejects with an `ApiError` and is never retried.
 */
export function streamAssistantConversation(
  message: string,
  options: AssistantSseOptions = {},
): Promise<AssistantSseDoneData> {
  return streamAssistantSse('/assistant/conversations', message, options)
}

/**
 * Sends a later user message in an existing owned conversation over SSE
 * (`POST /assistant/conversations/:conversationId/messages`).
 */
export function streamAssistantMessage(
  conversationId: string,
  message: string,
  options: AssistantSseOptions = {},
): Promise<AssistantSseDoneData> {
  return streamAssistantSse(
    `/assistant/conversations/${conversationId}/messages`,
    message,
    options,
  )
}
