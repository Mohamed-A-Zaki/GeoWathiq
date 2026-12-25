import type {
  ApiErrorBody,
  ApiErrorDetail,
  ApiErrorEnvelope,
} from '@/shared/types/api'

export type { ApiErrorBody, ApiErrorDetail, ApiErrorEnvelope }

/** Owner-visible conversation summary returned by the assistant endpoints. */
export interface AssistantConversationSummary {
  id: string
  title: string
  createdAt: string
  updatedAt: string
}

/** Conversation detail uses the same owner-visible fields as its summary. */
export type AssistantConversationDetail = AssistantConversationSummary

/** Unpaginated owner-scoped conversation list, newest first. */
export interface AssistantConversationListResponse {
  items: AssistantConversationSummary[]
}

/** The seven assistant conversation event kinds (DB-020). */
export type AssistantMessageKind =
  | 'user_message'
  | 'assistant_message'
  | 'proposal'
  | 'confirmation'
  | 'cancellation'
  | 'result'
  | 'error'

/** One immutable transcript event of an assistant conversation (DB-020). */
export interface AssistantMessage {
  id: string
  seq: number
  kind: AssistantMessageKind
  content: string
  metadata: Record<string, unknown> | null
  pendingActionId: string | null
  createdAt: string
}

/** Owner-scoped conversation transcript in ascending `seq` order. */
export interface AssistantMessageListResponse {
  items: AssistantMessage[]
}

/** The six pending-action lifecycle states (DB-021, TDR-028). */
export type AssistantPendingActionStatus =
  'pending' | 'executed' | 'failed' | 'cancelled' | 'superseded' | 'expired'

/** The seven fixed assistant write operations (DB-021, PRD-051/052). */
export type AssistantActionType =
  | 'asset_create'
  | 'asset_update'
  | 'asset_status_change'
  | 'asset_soft_delete'
  | 'category_create'
  | 'category_update'
  | 'category_delete'

/** Owner-visible pending-action fields returned by the lifecycle endpoints. */
export interface AssistantPendingAction {
  id: string
  conversationId: string
  userId: string
  operation: AssistantActionType
  targetId: string | null
  payload: Record<string, unknown>
  summary: string
  status: AssistantPendingActionStatus
  result: Record<string, unknown> | null
  failureReason: string | null
  expiresAt: string
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
}

/** Per-user shared assistant memory summary (TDR-030). */
export interface AssistantMemory {
  summary: string
  updatedAt: string | null
}

/** Empty memory state returned after clearing or when nothing is stored. */
export const EMPTY_ASSISTANT_MEMORY: AssistantMemory = {
  summary: '',
  updatedAt: null,
}

/** Request body accepted by both SSE turn endpoints. */
export interface SendAssistantMessagePayload {
  message: string
}

/**
 * Named SSE events emitted by the assistant turn endpoints (ARCH-054).
 * These constants are the single frontend source for the five event names,
 * duplicated from the backend contract per ARCH-019/ARCH-054.
 */
export const ASSISTANT_SSE_EVENTS = {
  DELTA: 'delta',
  PROPOSAL: 'proposal',
  RESULT: 'result',
  ERROR: 'error',
  DONE: 'done',
} as const

/** One assistant SSE event name. */
export type AssistantSseEventName =
  (typeof ASSISTANT_SSE_EVENTS)[keyof typeof ASSISTANT_SSE_EVENTS]

/** JSON data payload of a `delta` SSE event. */
export interface AssistantSseDeltaData {
  delta: string
}

/** JSON data payload of a `proposal` SSE event. */
export interface AssistantSseProposalData {
  pendingActionId: string
  summary: string
  operation: AssistantActionType
  targetId: string | null
  expiresAt: string
  status: AssistantPendingActionStatus
}

/** JSON data payload of a `result` SSE event. */
export interface AssistantSseResultData {
  messageId: string
  content: string
}

/** JSON data payload of a terminal `done` SSE event. */
export interface AssistantSseDoneData {
  conversationId: string
}

/** JSON data payload of an `error` SSE event (standard error envelope). */
export type AssistantSseErrorData = ApiErrorEnvelope
