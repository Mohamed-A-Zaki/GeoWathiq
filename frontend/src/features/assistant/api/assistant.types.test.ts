import { describe, expect, it } from 'vitest'
import {
  ASSISTANT_SSE_EVENTS,
  EMPTY_ASSISTANT_MEMORY,
  type AssistantActionType,
  type AssistantConversationDetail,
  type AssistantMemory,
  type AssistantMessage,
  type AssistantPendingAction,
  type AssistantPendingActionStatus,
  type AssistantSseDeltaData,
  type AssistantSseDoneData,
  type AssistantSseErrorData,
  type AssistantSseProposalData,
  type AssistantSseResultData,
} from '../types/assistant.types'

const conversation: AssistantConversationDetail = {
  id: '0192f0c4-0000-7000-8000-000000000501',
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
  id: '0192f0c4-0000-7000-8000-000000000701',
  conversationId: conversation.id,
  userId: '0192f0c4-0000-7000-8000-000000000401',
  operation: 'asset_update',
  targetId: '0192f0c4-0000-7000-8000-000000000801',
  payload: { status: 'needs_maintenance' },
  summary: 'Update lighting asset AST-000001 status to needs maintenance',
  status: 'pending',
  result: null,
  failureReason: null,
  expiresAt: '2026-12-24T08:30:00.000Z',
  resolvedAt: null,
  createdAt: '2026-12-24T08:00:00.000Z',
  updatedAt: '2026-12-24T08:00:00.000Z',
}

const memory: AssistantMemory = {
  summary: 'Prefers concise replies.',
  updatedAt: '2026-12-24T08:10:00.000Z',
}

const delta: AssistantSseDeltaData = { delta: 'Lighting assets in Riyadh: 12.' }
const proposal: AssistantSseProposalData = {
  pendingActionId: pendingAction.id,
  summary: pendingAction.summary,
  operation: 'asset_update',
  targetId: pendingAction.targetId,
  expiresAt: pendingAction.expiresAt,
  status: 'pending',
}
const result: AssistantSseResultData = {
  messageId: '0192f0c4-0000-7000-8000-000000001001',
  content: 'Lighting assets in Riyadh: 12.',
}
const done: AssistantSseDoneData = { conversationId: conversation.id }
const errorEnvelope: AssistantSseErrorData = {
  error: {
    code: 'ASSISTANT_UNAVAILABLE',
    message: 'The assistant is currently unavailable. No action was executed.',
  },
}

const STATUSES: readonly AssistantPendingActionStatus[] = [
  'pending',
  'executed',
  'failed',
  'cancelled',
  'superseded',
  'expired',
]

const ACTIONS: readonly AssistantActionType[] = [
  'asset_create',
  'asset_update',
  'asset_status_change',
  'asset_soft_delete',
  'category_create',
  'category_update',
  'category_delete',
]

const payloads = {
  conversation,
  message,
  pendingAction,
  memory,
  delta,
  proposal,
  result,
  done,
  errorEnvelope,
}

describe('assistant API types and SSE constants', () => {
  it('exposes the five SSE event names once with exact lowercase values', () => {
    expect(ASSISTANT_SSE_EVENTS).toEqual({
      DELTA: 'delta',
      PROPOSAL: 'proposal',
      RESULT: 'result',
      ERROR: 'error',
      DONE: 'done',
    })
  })

  it('covers all six pending-action statuses and all seven action types', () => {
    expect(STATUSES).toHaveLength(6)
    expect(ACTIONS).toHaveLength(7)
  })

  it('models the conversation, message, pending-action, memory, and SSE payload contracts', () => {
    expect(Object.keys(payloads)).toHaveLength(9)
    expect(EMPTY_ASSISTANT_MEMORY).toEqual({ summary: '', updatedAt: null })
  })
})
