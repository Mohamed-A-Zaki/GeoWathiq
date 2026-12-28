import type {
  AssistantActionType,
  AssistantMessage,
  AssistantPendingActionStatus,
} from '../../types/assistant.types'
import type { ThreadProposal } from './thread.types'

const ACTION_TYPES: readonly AssistantActionType[] = [
  'asset_create',
  'asset_update',
  'asset_status_change',
  'asset_soft_delete',
  'category_create',
  'category_update',
  'category_delete',
]

const PENDING_ACTION_STATUSES: readonly AssistantPendingActionStatus[] = [
  'pending',
  'executed',
  'failed',
  'cancelled',
  'superseded',
  'expired',
]

export type AssistantErrorKey =
  'errors.modelUnavailable' | 'errors.network' | 'errors.turnError'

function isActionType(value: unknown): value is AssistantActionType {
  return (
    typeof value === 'string' &&
    (ACTION_TYPES as readonly string[]).includes(value)
  )
}

export function isPendingActionStatus(
  value: unknown,
): value is AssistantPendingActionStatus {
  return (
    typeof value === 'string' &&
    (PENDING_ACTION_STATUSES as readonly string[]).includes(value)
  )
}

/**
 * Maps a backend assistant error code to the localized `assistant.errors.*`
 * message (PRD-056). Unknown codes use the generic turn failure message.
 */
export function assistantErrorKey(
  code: string | null | undefined,
): AssistantErrorKey {
  if (code === 'ASSISTANT_UNAVAILABLE') {
    return 'errors.modelUnavailable'
  }

  if (code === 'NETWORK_ERROR') {
    return 'errors.network'
  }

  return 'errors.turnError'
}

/** Returns a copy of the transcript sorted by ascending `seq` (DB-020). */
export function sortMessages(
  messages: readonly AssistantMessage[],
): AssistantMessage[] {
  return [...messages].sort((a, b) => a.seq - b.seq)
}

function readMetadata(message: AssistantMessage): Record<string, unknown> {
  const metadata: unknown = message.metadata

  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    return metadata as Record<string, unknown>
  }

  return {}
}

/**
 * Extracts the safe fields of a persisted proposal event. Returns null when
 * no valid pending-action id is present so the caller can fall back safely.
 */
export function extractProposal(
  message: AssistantMessage,
): ThreadProposal | null {
  if (message.kind !== 'proposal') {
    return null
  }

  const metadata = readMetadata(message)
  const pendingActionId =
    typeof message.pendingActionId === 'string' &&
    message.pendingActionId.length > 0
      ? message.pendingActionId
      : typeof metadata.pendingActionId === 'string' &&
          metadata.pendingActionId.length > 0
        ? metadata.pendingActionId
        : null

  if (!pendingActionId) {
    return null
  }

  return {
    pendingActionId,
    summary: typeof message.content === 'string' ? message.content : '',
    operation: isActionType(metadata.operation) ? metadata.operation : null,
    targetId: typeof metadata.targetId === 'string' ? metadata.targetId : null,
    expiresAt:
      typeof metadata.expiresAt === 'string' ? metadata.expiresAt : null,
    result:
      metadata.result &&
      typeof metadata.result === 'object' &&
      !Array.isArray(metadata.result)
        ? (metadata.result as Record<string, unknown>)
        : null,
    failureReason:
      typeof metadata.failureReason === 'string'
        ? metadata.failureReason
        : null,
    status: isPendingActionStatus(metadata.status) ? metadata.status : null,
    messageId: message.id,
    createdAt: message.createdAt,
  }
}

/** Reads the safe error code of a persisted error event, if present. */
export function getMessageErrorCode(message: AssistantMessage): string | null {
  const metadata = readMetadata(message)
  return typeof metadata.code === 'string' ? metadata.code : null
}

/** Reads the validated pending-action status of an event, if present. */
export function getMessageStatus(
  message: AssistantMessage,
): AssistantPendingActionStatus | null {
  const metadata = readMetadata(message)
  return isPendingActionStatus(metadata.status) ? metadata.status : null
}
