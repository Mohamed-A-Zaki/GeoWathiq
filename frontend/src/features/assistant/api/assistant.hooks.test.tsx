import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/types/api'
import {
  cancelPendingAction,
  clearMemory,
  confirmPendingAction,
  deleteConversation,
  fetchConversation,
  fetchConversationMessages,
  fetchConversations,
  fetchMemory,
  renameConversation,
} from './assistant.api'
import { assistantKeys } from './assistant.keys'
import {
  useAssistantTurn,
  useCancelPendingActionMutation,
  useClearMemoryMutation,
  useConfirmPendingActionMutation,
  useConversationMessagesQuery,
  useConversationQuery,
  useConversationsQuery,
  useDeleteConversationMutation,
  useMemoryQuery,
  useRenameConversationMutation,
  type AssistantTurnResult,
} from './assistant.hooks'
import {
  streamAssistantConversation,
  streamAssistantMessage,
  type AssistantSseOptions,
} from './assistant.sse'
import type {
  AssistantConversationSummary,
  AssistantMemory,
  AssistantMessage,
  AssistantPendingAction,
  AssistantSseDoneData,
  AssistantSseProposalData,
  AssistantSseResultData,
} from '../types/assistant.types'

vi.mock('./assistant.api', () => ({
  fetchConversations: vi.fn(),
  fetchConversation: vi.fn(),
  fetchConversationMessages: vi.fn(),
  fetchMemory: vi.fn(),
  renameConversation: vi.fn(),
  deleteConversation: vi.fn(),
  confirmPendingAction: vi.fn(),
  cancelPendingAction: vi.fn(),
  clearMemory: vi.fn(),
}))

vi.mock('./assistant.sse', () => ({
  streamAssistantConversation: vi.fn(),
  streamAssistantMessage: vi.fn(),
}))

const CONVERSATION_ID = '0192f0c4-0000-7000-8000-000000000501'
const NEW_CONVERSATION_ID = '0192f0c4-0000-7000-8000-000000000502'
const PENDING_ACTION_ID = '0192f0c4-0000-7000-8000-000000000701'

const conversation: AssistantConversationSummary = {
  id: CONVERSATION_ID,
  title: 'Lighting assets in Riyadh',
  createdAt: '2026-12-24T08:00:00.000Z',
  updatedAt: '2026-12-24T08:05:00.000Z',
}

const message: AssistantMessage = {
  id: '0192f0c4-0000-7000-8000-000000000601',
  seq: 1,
  kind: 'user_message',
  content: 'Show lighting assets in Riyadh',
  metadata: null,
  pendingActionId: null,
  createdAt: '2026-12-24T08:00:00.000Z',
}

const memory: AssistantMemory = {
  summary: 'Prefers concise replies.',
  updatedAt: '2026-12-24T08:10:00.000Z',
}

const pendingAction: AssistantPendingAction = {
  id: PENDING_ACTION_ID,
  conversationId: CONVERSATION_ID,
  userId: '0192f0c4-0000-7000-8000-000000000401',
  operation: 'asset_update',
  targetId: '0192f0c4-0000-7000-8000-000000000801',
  payload: { status: 'needs_maintenance' },
  summary: 'Update lighting asset AST-000001 status to needs maintenance',
  status: 'executed',
  result: { assetId: '0192f0c4-0000-7000-8000-000000000801' },
  failureReason: null,
  expiresAt: '2026-12-24T08:30:00.000Z',
  resolvedAt: '2026-12-24T08:02:00.000Z',
  createdAt: '2026-12-24T08:00:00.000Z',
  updatedAt: '2026-12-24T08:02:00.000Z',
}

const proposal: AssistantSseProposalData = {
  pendingActionId: PENDING_ACTION_ID,
  summary: pendingAction.summary,
  operation: 'asset_update',
  targetId: pendingAction.targetId,
  expiresAt: pendingAction.expiresAt,
  status: 'pending',
}

const resultData: AssistantSseResultData = {
  messageId: '0192f0c4-0000-7000-8000-000000001001',
  content: 'Lighting assets in Riyadh: 12.',
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
  const invalidatedKeys = (): unknown[] =>
    invalidateSpy.mock.calls.map(
      (call) => (call[0] as { queryKey?: unknown } | undefined)?.queryKey,
    )
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, invalidateSpy, invalidatedKeys, wrapper }
}

describe('assistant query keys and query hooks', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('builds stable feature-scoped query keys', () => {
    expect(assistantKeys.all).toEqual(['assistant'])
    expect(assistantKeys.conversations()).toEqual([
      'assistant',
      'conversations',
    ])
    expect(assistantKeys.conversation(CONVERSATION_ID)).toEqual([
      'assistant',
      'conversation',
      CONVERSATION_ID,
    ])
    expect(assistantKeys.messages(CONVERSATION_ID)).toEqual([
      'assistant',
      'messages',
      CONVERSATION_ID,
    ])
    expect(assistantKeys.memory()).toEqual(['assistant', 'memory'])
  })

  it('loads conversations from the conversations key', async () => {
    const { wrapper, queryClient } = setup()
    vi.mocked(fetchConversations).mockResolvedValue([conversation])

    const { result } = renderHook(() => useConversationsQuery(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(fetchConversations).toHaveBeenCalledTimes(1)
    expect(result.current.data).toEqual([conversation])
    expect(queryClient.getQueryData(assistantKeys.conversations())).toEqual([
      conversation,
    ])
  })

  it('loads one conversation only when an id is selected', async () => {
    const { wrapper, queryClient } = setup()
    vi.mocked(fetchConversation).mockResolvedValue(conversation)

    const disabled = renderHook(() => useConversationQuery(null), { wrapper })
    expect(disabled.result.current.fetchStatus).toBe('idle')
    expect(fetchConversation).not.toHaveBeenCalled()
    disabled.unmount()

    const { result } = renderHook(() => useConversationQuery(CONVERSATION_ID), {
      wrapper,
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(fetchConversation).toHaveBeenCalledWith(CONVERSATION_ID)
    expect(
      queryClient.getQueryData(assistantKeys.conversation(CONVERSATION_ID)),
    ).toEqual(conversation)
  })

  it('loads transcript messages and memory from their keys', async () => {
    const { wrapper, queryClient } = setup()
    vi.mocked(fetchConversationMessages).mockResolvedValue([message])
    vi.mocked(fetchMemory).mockResolvedValue(memory)

    const messages = renderHook(
      () => useConversationMessagesQuery(CONVERSATION_ID),
      { wrapper },
    )
    const memoryQuery = renderHook(() => useMemoryQuery(), { wrapper })

    await waitFor(() => expect(messages.result.current.isSuccess).toBe(true))
    await waitFor(() => expect(memoryQuery.result.current.isSuccess).toBe(true))

    expect(fetchConversationMessages).toHaveBeenCalledWith(CONVERSATION_ID)
    expect(
      queryClient.getQueryData(assistantKeys.messages(CONVERSATION_ID)),
    ).toEqual([message])
    expect(queryClient.getQueryData(assistantKeys.memory())).toEqual(memory)
  })
})

describe('assistant mutations and cache invalidation', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renames a conversation and invalidates list and detail', async () => {
    const { wrapper, invalidatedKeys } = setup()
    vi.mocked(renameConversation).mockResolvedValue({
      ...conversation,
      title: 'New title',
    })
    const { result } = renderHook(() => useRenameConversationMutation(), {
      wrapper,
    })

    await act(async () => {
      await result.current.mutateAsync({
        conversationId: CONVERSATION_ID,
        title: 'New title',
      })
    })

    expect(renameConversation).toHaveBeenCalledWith(CONVERSATION_ID, {
      title: 'New title',
    })
    expect(invalidatedKeys()).toEqual(
      expect.arrayContaining([
        assistantKeys.conversations(),
        assistantKeys.conversation(CONVERSATION_ID),
      ]),
    )
    expect(invalidatedKeys()).not.toContainEqual(assistantKeys.memory())
  })

  it('deletes a conversation and invalidates list, detail, and messages', async () => {
    const { wrapper, invalidatedKeys } = setup()
    vi.mocked(deleteConversation).mockResolvedValue(undefined)
    const { result } = renderHook(() => useDeleteConversationMutation(), {
      wrapper,
    })

    await act(async () => {
      await result.current.mutateAsync({ conversationId: CONVERSATION_ID })
    })

    expect(deleteConversation).toHaveBeenCalledWith(CONVERSATION_ID)
    expect(invalidatedKeys()).toEqual(
      expect.arrayContaining([
        assistantKeys.conversations(),
        assistantKeys.conversation(CONVERSATION_ID),
        assistantKeys.messages(CONVERSATION_ID),
      ]),
    )
  })

  it('confirms and cancels pending actions and invalidates list, detail, and messages', async () => {
    vi.mocked(confirmPendingAction).mockResolvedValue(pendingAction)
    vi.mocked(cancelPendingAction).mockResolvedValue({
      ...pendingAction,
      status: 'cancelled',
    })

    const confirmSetup = setup()
    const confirmHook = renderHook(() => useConfirmPendingActionMutation(), {
      wrapper: confirmSetup.wrapper,
    })
    await act(async () => {
      await confirmHook.result.current.mutateAsync({
        conversationId: CONVERSATION_ID,
        pendingActionId: PENDING_ACTION_ID,
      })
    })
    expect(confirmPendingAction).toHaveBeenCalledWith(
      CONVERSATION_ID,
      PENDING_ACTION_ID,
    )
    expect(confirmSetup.invalidatedKeys()).toEqual(
      expect.arrayContaining([
        assistantKeys.conversations(),
        assistantKeys.conversation(CONVERSATION_ID),
        assistantKeys.messages(CONVERSATION_ID),
      ]),
    )

    const cancelSetup = setup()
    const cancelHook = renderHook(() => useCancelPendingActionMutation(), {
      wrapper: cancelSetup.wrapper,
    })
    await act(async () => {
      await cancelHook.result.current.mutateAsync({
        conversationId: CONVERSATION_ID,
        pendingActionId: PENDING_ACTION_ID,
      })
    })
    expect(cancelPendingAction).toHaveBeenCalledWith(
      CONVERSATION_ID,
      PENDING_ACTION_ID,
    )
    expect(cancelSetup.invalidatedKeys()).toEqual(
      expect.arrayContaining([
        assistantKeys.conversations(),
        assistantKeys.conversation(CONVERSATION_ID),
        assistantKeys.messages(CONVERSATION_ID),
      ]),
    )
  })

  it('clears memory and invalidates the memory key', async () => {
    const { wrapper, invalidatedKeys } = setup()
    vi.mocked(clearMemory).mockResolvedValue({ summary: '', updatedAt: null })
    const { result } = renderHook(() => useClearMemoryMutation(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync()
    })

    expect(clearMemory).toHaveBeenCalledTimes(1)
    expect(invalidatedKeys()).toEqual([assistantKeys.memory()])
  })

  it('surfaces typed mutation errors without auto-retry or invalidation', async () => {
    const { wrapper, invalidatedKeys } = setup()
    const apiError = new ApiError(
      'VALIDATION_FAILED',
      'Title is invalid',
      undefined,
      400,
    )
    vi.mocked(renameConversation).mockRejectedValue(apiError)
    const { result } = renderHook(() => useRenameConversationMutation(), {
      wrapper,
    })

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          conversationId: CONVERSATION_ID,
          title: '',
        }),
      ).rejects.toBe(apiError)
    })
    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(renameConversation).toHaveBeenCalledTimes(1)
    expect(result.current.error).toBe(apiError)
    expect(invalidatedKeys()).toEqual([])
  })
})

describe('assistant streaming turn controller', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('streams the first turn optimistically and returns the new conversation id', async () => {
    const { wrapper, invalidatedKeys } = setup()
    const stream = deferred<AssistantSseDoneData>()
    let capturedOptions: AssistantSseOptions | undefined
    vi.mocked(streamAssistantConversation).mockImplementation(
      (_message, options) => {
        capturedOptions = options
        return stream.promise
      },
    )
    const onConversationCreated = vi.fn()
    const onTurnDone = vi.fn()
    const { result } = renderHook(
      () => useAssistantTurn({ onConversationCreated, onTurnDone }),
      { wrapper },
    )

    let sendPromise!: Promise<AssistantTurnResult>
    act(() => {
      sendPromise = result.current.sendMessage({ message: 'Hi' })
    })
    await waitFor(() => expect(result.current.state.isStreaming).toBe(true))

    expect(result.current.state).toEqual({
      conversationId: null,
      userMessage: 'Hi',
      streamingText: '',
      proposals: [],
      result: null,
      error: null,
      isStreaming: true,
    })
    expect(streamAssistantConversation).toHaveBeenCalledWith(
      'Hi',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )

    act(() => {
      capturedOptions?.onDelta?.({ delta: 'Hel' })
      capturedOptions?.onDelta?.({ delta: 'lo' })
    })
    expect(result.current.state.streamingText).toBe('Hello')

    act(() => {
      capturedOptions?.onProposal?.(proposal)
      capturedOptions?.onResult?.(resultData)
      capturedOptions?.onDone?.({ conversationId: NEW_CONVERSATION_ID })
    })
    expect(onConversationCreated).toHaveBeenCalledWith(NEW_CONVERSATION_ID)
    expect(onTurnDone).toHaveBeenCalledWith(NEW_CONVERSATION_ID)

    act(() => {
      stream.resolve({ conversationId: NEW_CONVERSATION_ID })
    })
    let turnResult: AssistantTurnResult | undefined
    await act(async () => {
      turnResult = await sendPromise
    })

    expect(turnResult).toEqual({
      conversationId: NEW_CONVERSATION_ID,
      aborted: false,
    })
    expect(result.current.state).toEqual({
      conversationId: NEW_CONVERSATION_ID,
      userMessage: 'Hi',
      streamingText: 'Hello',
      proposals: [proposal],
      result: resultData,
      error: null,
      isStreaming: false,
    })
    expect(streamAssistantConversation).toHaveBeenCalledTimes(1)
    expect(streamAssistantMessage).not.toHaveBeenCalled()
    expect(invalidatedKeys()).toEqual(
      expect.arrayContaining([
        assistantKeys.conversations(),
        assistantKeys.conversation(NEW_CONVERSATION_ID),
        assistantKeys.messages(NEW_CONVERSATION_ID),
        assistantKeys.memory(),
      ]),
    )
  })

  it('streams a later turn to the existing conversation and invalidates caches', async () => {
    const { wrapper, invalidatedKeys } = setup()
    vi.mocked(streamAssistantMessage).mockImplementation(
      async (_conversationId, _message, options) => {
        options?.onDelta?.({ delta: 'Answer' })
        options?.onDone?.({ conversationId: CONVERSATION_ID })
        return { conversationId: CONVERSATION_ID }
      },
    )
    const onConversationCreated = vi.fn()
    const onTurnDone = vi.fn()
    const { result } = renderHook(
      () => useAssistantTurn({ onConversationCreated, onTurnDone }),
      { wrapper },
    )

    await act(async () => {
      await result.current.sendMessage({
        conversationId: CONVERSATION_ID,
        message: 'Follow-up',
      })
    })

    expect(streamAssistantMessage).toHaveBeenCalledWith(
      CONVERSATION_ID,
      'Follow-up',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(streamAssistantConversation).not.toHaveBeenCalled()
    expect(onConversationCreated).not.toHaveBeenCalled()
    expect(onTurnDone).toHaveBeenCalledWith(CONVERSATION_ID)
    expect(result.current.state.conversationId).toBe(CONVERSATION_ID)
    expect(result.current.state.streamingText).toBe('Answer')
    expect(result.current.state.isStreaming).toBe(false)
    expect(invalidatedKeys()).toEqual(
      expect.arrayContaining([
        assistantKeys.conversations(),
        assistantKeys.conversation(CONVERSATION_ID),
        assistantKeys.messages(CONVERSATION_ID),
        assistantKeys.memory(),
      ]),
    )
  })

  it('surfaces a failed turn as a typed error without retry or invalidation', async () => {
    const { wrapper, invalidatedKeys } = setup()
    const apiError = new ApiError(
      'ASSISTANT_UNAVAILABLE',
      'The assistant is currently unavailable.',
    )
    vi.mocked(streamAssistantConversation).mockRejectedValue(apiError)
    const { result } = renderHook(() => useAssistantTurn(), { wrapper })

    let caught: unknown
    await act(async () => {
      try {
        await result.current.sendMessage({ message: 'Hi' })
      } catch (error) {
        caught = error
      }
    })
    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(caught).toBe(apiError)
    expect(result.current.state.error).toBe(apiError)
    expect(result.current.state.isStreaming).toBe(false)
    expect(streamAssistantConversation).toHaveBeenCalledTimes(1)
    expect(invalidatedKeys()).toEqual([])
  })

  it('aborts the active stream on stop and ignores later callbacks', async () => {
    const { wrapper, invalidatedKeys } = setup()
    let capturedOptions: AssistantSseOptions | undefined
    vi.mocked(streamAssistantConversation).mockImplementation(
      (_message, options) => {
        capturedOptions = options
        return new Promise<AssistantSseDoneData>((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () => {
            const error = new Error('The operation was aborted.')
            error.name = 'AbortError'
            reject(error)
          })
        })
      },
    )
    const onConversationCreated = vi.fn()
    const { result } = renderHook(
      () => useAssistantTurn({ onConversationCreated }),
      { wrapper },
    )

    let sendPromise!: Promise<AssistantTurnResult>
    act(() => {
      sendPromise = result.current.sendMessage({ message: 'Hi' })
    })
    await waitFor(() => expect(result.current.state.isStreaming).toBe(true))
    const signal = capturedOptions?.signal
    expect(signal).toBeDefined()

    act(() => {
      result.current.stop()
    })
    expect(signal?.aborted).toBe(true)
    expect(result.current.state.isStreaming).toBe(false)

    act(() => {
      capturedOptions?.onDelta?.({ delta: 'late' })
      capturedOptions?.onResult?.(resultData)
      capturedOptions?.onDone?.({ conversationId: NEW_CONVERSATION_ID })
    })
    expect(result.current.state.streamingText).toBe('')
    expect(result.current.state.result).toBeNull()
    expect(onConversationCreated).not.toHaveBeenCalled()

    let turnResult: AssistantTurnResult | undefined
    await act(async () => {
      turnResult = await sendPromise
    })
    expect(turnResult).toEqual({ conversationId: null, aborted: true })
    expect(invalidatedKeys()).toEqual([])
  })

  it('aborts an in-flight stream on unmount', async () => {
    const { wrapper, invalidatedKeys } = setup()
    let capturedSignal: AbortSignal | undefined
    vi.mocked(streamAssistantConversation).mockImplementation(
      (_message, options) => {
        capturedSignal = options?.signal
        return new Promise<AssistantSseDoneData>((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () => {
            const error = new Error('The operation was aborted.')
            error.name = 'AbortError'
            reject(error)
          })
        })
      },
    )
    const { result, unmount } = renderHook(() => useAssistantTurn(), {
      wrapper,
    })

    let sendPromise!: Promise<AssistantTurnResult>
    act(() => {
      sendPromise = result.current.sendMessage({ message: 'Hi' })
    })
    await waitFor(() => expect(capturedSignal).toBeDefined())

    unmount()
    expect(capturedSignal?.aborted).toBe(true)
    await expect(sendPromise).resolves.toEqual({
      conversationId: null,
      aborted: true,
    })
    expect(streamAssistantConversation).toHaveBeenCalledTimes(1)
    expect(invalidatedKeys()).toEqual([])
  })
})
