import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { env } from '@/shared/config/env'
import { ApiError } from '@/shared/types/api'
import {
  streamAssistantConversation,
  streamAssistantMessage,
} from './assistant.sse'
import {
  ASSISTANT_SSE_EVENTS,
  type AssistantSseProposalData,
  type AssistantSseResultData,
} from '../types/assistant.types'

type Chunk = string | Uint8Array

const encoder = new TextEncoder()
const CONVERSATION_ID = '0192f0c4-0000-7000-8000-000000000501'

const proposal: AssistantSseProposalData = {
  pendingActionId: '0192f0c4-0000-7000-8000-000000000701',
  summary: 'Update lighting asset AST-000001 status to needs maintenance',
  operation: 'asset_update',
  targetId: '0192f0c4-0000-7000-8000-000000000801',
  expiresAt: '2026-12-24T08:30:00.000Z',
  status: 'pending',
}

const result: AssistantSseResultData = {
  messageId: '0192f0c4-0000-7000-8000-000000001001',
  content: 'Lighting assets in Riyadh: 12.',
}

function frame(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
}

function sseResponse(chunks: Chunk[], keepOpen = false): Response {
  let index = 0
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index < chunks.length) {
        const chunk = chunks[index]
        index += 1
        controller.enqueue(
          typeof chunk === 'string' ? encoder.encode(chunk) : chunk,
        )
        return
      }
      if (!keepOpen) {
        controller.close()
      }
    },
  })
  return { ok: true, status: 200, body: stream } as unknown as Response
}

function jsonErrorResponse(status: number, body: unknown): Response {
  return {
    ok: false,
    status,
    body: null,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response
}

describe('assistant SSE streaming client', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('parses split chunks, multiple events per chunk, multi-line data, comments, and unknown events in order', async () => {
    const prefix = [
      ': keep-alive\r\n\r\n',
      'event: ping\r\ndata: {"ignored":true}\r\n\r\n',
      'event: delta\r\ndata: {"delta":\r\ndata: "أهلاً"}\r\n\r\n',
    ].join('')
    const prefixBytes = encoder.encode(prefix)
    const chunks: Chunk[] = []
    for (let offset = 0; offset < prefixBytes.length; offset += 5) {
      chunks.push(prefixBytes.slice(offset, offset + 5))
    }
    chunks.push(
      `${frame(ASSISTANT_SSE_EVENTS.PROPOSAL, proposal)}${frame(
        ASSISTANT_SSE_EVENTS.RESULT,
        result,
      )}`,
    )
    const doneFrame = `event: ${ASSISTANT_SSE_EVENTS.DONE}\r\ndata: ${JSON.stringify(
      { conversationId: CONVERSATION_ID },
    )}\r\n\r\n`
    const doneBytes = encoder.encode(doneFrame)
    chunks.push(
      doneBytes.slice(0, 9),
      doneBytes.slice(9, 16),
      doneBytes.slice(16),
    )
    fetchMock.mockResolvedValueOnce(sseResponse(chunks))

    const order: string[] = []
    const deltas: string[] = []
    const proposals: AssistantSseProposalData[] = []
    const onDone = vi.fn()

    const done = await streamAssistantConversation('Show lighting assets', {
      onDelta: (payload) => {
        order.push('delta')
        deltas.push(payload.delta)
      },
      onProposal: (payload) => {
        order.push('proposal')
        proposals.push(payload)
      },
      onResult: (payload) => {
        order.push('result')
        expect(payload).toEqual(result)
      },
      onDone: (payload) => {
        order.push('done')
        onDone(payload)
      },
    })

    expect(done).toEqual({ conversationId: CONVERSATION_ID })
    expect(deltas).toEqual(['أهلاً'])
    expect(proposals).toEqual([proposal])
    expect(order).toEqual(['delta', 'proposal', 'result', 'done'])
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      `${env.apiBaseUrl}/assistant/conversations`,
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({
          Accept: 'text/event-stream',
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ message: 'Show lighting assets' }),
      }),
    )
  })

  it('delivers all five named events in order and surfaces the error event envelope after done', async () => {
    const envelope = {
      error: {
        code: 'ASSISTANT_UNAVAILABLE',
        message: 'The assistant is currently unavailable.',
      },
    }
    const wire = [
      frame(ASSISTANT_SSE_EVENTS.DELTA, { delta: 'Partial' }),
      frame(ASSISTANT_SSE_EVENTS.PROPOSAL, proposal),
      frame(ASSISTANT_SSE_EVENTS.RESULT, result),
      frame(ASSISTANT_SSE_EVENTS.ERROR, envelope),
      frame(ASSISTANT_SSE_EVENTS.DONE, { conversationId: CONVERSATION_ID }),
    ].join('')
    fetchMock.mockResolvedValueOnce(sseResponse([wire]))

    const order: string[] = []
    const onError = vi.fn((error: ApiError) => {
      order.push(`error:${error.code}`)
    })
    const onDone = vi.fn(() => {
      order.push('done')
    })

    let caught: unknown
    try {
      await streamAssistantConversation('Hello', {
        onDelta: () => order.push('delta'),
        onProposal: () => order.push('proposal'),
        onResult: () => order.push('result'),
        onError,
        onDone,
      })
    } catch (error) {
      caught = error
    }

    expect(caught).toBeInstanceOf(ApiError)
    const apiError = caught as ApiError
    expect(apiError.code).toBe('ASSISTANT_UNAVAILABLE')
    expect(apiError.message).toBe('The assistant is currently unavailable.')
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0][0]).toBe(apiError)
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(onDone).toHaveBeenCalledWith({ conversationId: CONVERSATION_ID })
    expect(order).toEqual([
      'delta',
      'proposal',
      'result',
      'error:ASSISTANT_UNAVAILABLE',
      'done',
    ])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('surfaces a non-OK JSON error envelope before streaming without retry', async () => {
    const envelope = {
      error: {
        code: 'ASSISTANT_UNAVAILABLE',
        message: 'The assistant is currently unavailable.',
        details: [
          {
            field: 'message',
            code: 'MESSAGE_REQUIRED',
            message: 'Message is required',
          },
        ],
      },
    }
    fetchMock.mockResolvedValueOnce(jsonErrorResponse(503, envelope))
    const onError = vi.fn()
    const onDelta = vi.fn()

    let caught: unknown
    try {
      await streamAssistantConversation('Hello', { onError, onDelta })
    } catch (error) {
      caught = error
    }

    expect(caught).toBeInstanceOf(ApiError)
    const apiError = caught as ApiError
    expect(apiError.code).toBe('ASSISTANT_UNAVAILABLE')
    expect(apiError.status).toBe(503)
    expect(apiError.details).toEqual([
      {
        field: 'message',
        code: 'MESSAGE_REQUIRED',
        message: expect.any(String),
      },
    ])
    expect(onError).not.toHaveBeenCalled()
    expect(onDelta).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports a stream that ends without done as an error and never calls onDone', async () => {
    fetchMock.mockResolvedValueOnce(
      sseResponse([frame(ASSISTANT_SSE_EVENTS.DELTA, { delta: 'Only text' })]),
    )
    const onDelta = vi.fn()
    const onDone = vi.fn()

    let caught: unknown
    try {
      await streamAssistantConversation('Hello', { onDelta, onDone })
    } catch (error) {
      caught = error
    }

    expect(caught).toBeInstanceOf(ApiError)
    expect((caught as ApiError).code).toBe('ASSISTANT_STREAM_INCOMPLETE')
    expect(onDelta).toHaveBeenCalledWith({ delta: 'Only text' })
    expect(onDone).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('uses the existing conversation message route and body', async () => {
    fetchMock.mockResolvedValueOnce(
      sseResponse([
        frame(ASSISTANT_SSE_EVENTS.DONE, { conversationId: CONVERSATION_ID }),
      ]),
    )

    await streamAssistantMessage(CONVERSATION_ID, 'Next question')

    expect(fetchMock).toHaveBeenCalledWith(
      `${env.apiBaseUrl}/assistant/conversations/${CONVERSATION_ID}/messages`,
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ message: 'Next question' }),
      }),
    )
  })

  it('aborts mid-stream, cancels the stream, and delivers no further events', async () => {
    const wire = `${frame(ASSISTANT_SSE_EVENTS.DELTA, {
      delta: 'First',
    })}${frame(ASSISTANT_SSE_EVENTS.RESULT, result)}${frame(
      ASSISTANT_SSE_EVENTS.DONE,
      { conversationId: CONVERSATION_ID },
    )}`
    fetchMock.mockResolvedValueOnce(sseResponse([wire], true))
    const controller = new AbortController()
    const onDelta = vi.fn(() => controller.abort())
    const onResult = vi.fn()
    const onDone = vi.fn()

    await expect(
      streamAssistantConversation('Hello', {
        signal: controller.signal,
        onDelta,
        onResult,
        onDone,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' })

    expect(controller.signal.aborted).toBe(true)
    expect(onDelta).toHaveBeenCalledTimes(1)
    expect(onResult).not.toHaveBeenCalled()
    expect(onDone).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect((fetchMock.mock.calls[0][1] as RequestInit).signal).toBe(
      controller.signal,
    )
  })

  it('does not call fetch when the signal is already aborted', async () => {
    const controller = new AbortController()
    controller.abort()

    await expect(
      streamAssistantConversation('Hello', { signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' })

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
