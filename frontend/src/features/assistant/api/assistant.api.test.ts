import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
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
import type {
  AssistantConversationSummary,
  AssistantMemory,
  AssistantMessage,
  AssistantPendingAction,
} from '../types/assistant.types'

vi.mock('@/shared/lib/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const CONVERSATION_ID = '0192f0c4-0000-7000-8000-000000000501'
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

const memory: AssistantMemory = {
  summary: 'Prefers concise replies.',
  updatedAt: '2026-12-24T08:10:00.000Z',
}

function response<T>(data: T): AxiosResponse<T> {
  return { data } as AxiosResponse<T>
}

describe('assistant REST API client', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('lists conversations from GET /assistant/conversations and unwraps items', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(
      response({ items: [conversation] }),
    )

    await expect(fetchConversations()).resolves.toEqual([conversation])
    expect(apiClient.get).toHaveBeenCalledWith('/assistant/conversations')
  })

  it('reads one conversation from GET /assistant/conversations/:id', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(conversation))

    await expect(fetchConversation(CONVERSATION_ID)).resolves.toEqual(
      conversation,
    )
    expect(apiClient.get).toHaveBeenCalledWith(
      `/assistant/conversations/${CONVERSATION_ID}`,
    )
  })

  it('renames one conversation with PATCH /assistant/conversations/:id and { title }', async () => {
    const renamed = { ...conversation, title: 'Renamed chat' }
    vi.mocked(apiClient.patch).mockResolvedValueOnce(response(renamed))

    await expect(
      renameConversation(CONVERSATION_ID, { title: 'Renamed chat' }),
    ).resolves.toEqual(renamed)
    expect(apiClient.patch).toHaveBeenCalledWith(
      `/assistant/conversations/${CONVERSATION_ID}`,
      { title: 'Renamed chat' },
    )
  })

  it('deletes one conversation with DELETE /assistant/conversations/:id', async () => {
    vi.mocked(apiClient.delete).mockResolvedValueOnce(response(undefined))

    await expect(deleteConversation(CONVERSATION_ID)).resolves.toBeUndefined()
    expect(apiClient.delete).toHaveBeenCalledWith(
      `/assistant/conversations/${CONVERSATION_ID}`,
    )
  })

  it('lists transcript messages and unwraps items', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(
      response({ items: [message] }),
    )

    await expect(fetchConversationMessages(CONVERSATION_ID)).resolves.toEqual([
      message,
    ])
    expect(apiClient.get).toHaveBeenCalledWith(
      `/assistant/conversations/${CONVERSATION_ID}/messages`,
    )
  })

  it('confirms a pending action with POST /assistant/conversations/:id/pending-actions/:pendingActionId/confirm and no body', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce(response(pendingAction))

    await expect(
      confirmPendingAction(CONVERSATION_ID, PENDING_ACTION_ID),
    ).resolves.toEqual(pendingAction)
    expect(apiClient.post).toHaveBeenCalledWith(
      `/assistant/conversations/${CONVERSATION_ID}/pending-actions/${PENDING_ACTION_ID}/confirm`,
    )
  })

  it('cancels a pending action with POST /assistant/conversations/:id/pending-actions/:pendingActionId/cancel and no body', async () => {
    const cancelled = { ...pendingAction, status: 'cancelled' as const }
    vi.mocked(apiClient.post).mockResolvedValueOnce(response(cancelled))

    await expect(
      cancelPendingAction(CONVERSATION_ID, PENDING_ACTION_ID),
    ).resolves.toEqual(cancelled)
    expect(apiClient.post).toHaveBeenCalledWith(
      `/assistant/conversations/${CONVERSATION_ID}/pending-actions/${PENDING_ACTION_ID}/cancel`,
    )
  })

  it('reads memory from GET /assistant/memory', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(memory))

    await expect(fetchMemory()).resolves.toEqual(memory)
    expect(apiClient.get).toHaveBeenCalledWith('/assistant/memory')
  })

  it('clears memory with DELETE /assistant/memory and returns the empty state', async () => {
    const empty = { summary: '', updatedAt: null }
    vi.mocked(apiClient.delete).mockResolvedValueOnce(response(empty))

    await expect(clearMemory()).resolves.toEqual(empty)
    expect(apiClient.delete).toHaveBeenCalledWith('/assistant/memory')
  })
})
