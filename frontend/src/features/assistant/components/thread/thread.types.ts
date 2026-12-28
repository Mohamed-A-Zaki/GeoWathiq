import type { ReactNode } from 'react'
import type { ApiError } from '@/shared/types/api'
import type {
  AssistantActionType,
  AssistantMessage,
  AssistantPendingActionStatus,
  AssistantSseProposalData,
} from '../../types/assistant.types'

/**
 * Safe proposal view model exposed to the pending-action card render slot.
 * Only known, non-sensitive fields are extracted from the persisted message
 * metadata; raw metadata is never rendered or forwarded.
 */
export interface ThreadProposal {
  pendingActionId: string
  summary: string
  operation: AssistantActionType | null
  targetId: string | null
  expiresAt: string | null
  result?: Record<string, unknown> | null
  failureReason?: string | null
  status: AssistantPendingActionStatus | null
  messageId?: string
  createdAt?: string
}

/** Optimistic turn state driven by the streaming hook while SSE is active. */
export interface ThreadLiveTurn {
  userMessage: string | null
  streamingText: string
  isStreaming: boolean
  error?: ApiError | null
  proposals?: AssistantSseProposalData[]
  onRetry?: () => void
  retryDisabled?: boolean
}

export interface ThreadProps {
  /** Persisted transcript events; rendered in ascending `seq` order. */
  messages?: AssistantMessage[]
  isLoading?: boolean
  loadError?: boolean
  onRetryLoad?: () => void
  readOnly?: boolean
  /** Optional pending-action card supplied by TASK-078 through this slot. */
  renderPendingActionCard?: (proposal: ThreadProposal) => ReactNode
  liveTurn?: ThreadLiveTurn | null
  className?: string
}

export type ThreadEventKind =
  'proposal' | 'confirmation' | 'cancellation' | 'result' | 'error'
