import type {
  AssistantActionType,
  AssistantPendingAction,
  AssistantPendingActionStatus,
} from '../types/assistant.types'

/**
 * Display model consumed by `PendingActionCard`. It carries the exact summary
 * supplied by the server, the pending action's status, and optional display
 * hints (such as a resolved target label) that never change the action itself.
 */
export interface PendingActionViewModel {
  id: string
  conversationId?: string
  operation: AssistantActionType
  targetId: string | null
  targetLabel?: string | null
  summary: string
  status: AssistantPendingActionStatus
  result?: Record<string, unknown> | null
  failureReason?: string | null
  expiresAt: string
  createdAt?: string
  messageId?: string
}

export type PendingActionBadgeVariant =
  'maintenance' | 'good' | 'out' | 'neutral'

export type PendingActionIconName =
  'triangle-alert' | 'check' | 'circle-alert' | 'x'

/** Maps every backend write operation to its `assistant` i18n label key. */
export const PENDING_ACTION_ACTION_TYPE_KEYS: Record<
  AssistantActionType,
  string
> = {
  asset_create: 'pendingAction.actionTypes.assetCreate',
  asset_update: 'pendingAction.actionTypes.assetUpdate',
  asset_status_change: 'pendingAction.actionTypes.assetStatusChange',
  asset_soft_delete: 'pendingAction.actionTypes.assetDelete',
  category_create: 'pendingAction.actionTypes.categoryCreate',
  category_update: 'pendingAction.actionTypes.categoryUpdate',
  category_delete: 'pendingAction.actionTypes.categoryDelete',
}

/** Maps every pending-action status to its `assistant` i18n label key. */
export const PENDING_ACTION_STATUS_LABEL_KEYS: Record<
  AssistantPendingActionStatus,
  string
> = {
  pending: 'pendingAction.statuses.pending',
  executed: 'pendingAction.statuses.executed',
  failed: 'pendingAction.statuses.failed',
  cancelled: 'pendingAction.statuses.cancelled',
  superseded: 'pendingAction.statuses.superseded',
  expired: 'pendingAction.statuses.expired',
}

/** Maps every pending-action status to its explanation key (DS-049). */
export const PENDING_ACTION_STATUS_DESCRIPTION_KEYS: Record<
  AssistantPendingActionStatus,
  string
> = {
  pending: 'pendingAction.descriptions.pending',
  executed: 'pendingAction.descriptions.executed',
  failed: 'pendingAction.descriptions.failed',
  cancelled: 'pendingAction.descriptions.cancelled',
  superseded: 'pendingAction.descriptions.superseded',
  expired: 'pendingAction.descriptions.expired',
}

export const PENDING_ACTION_STATUS_BADGE_VARIANTS: Record<
  AssistantPendingActionStatus,
  PendingActionBadgeVariant
> = {
  pending: 'maintenance',
  executed: 'good',
  failed: 'out',
  cancelled: 'neutral',
  superseded: 'neutral',
  expired: 'neutral',
}

export const PENDING_ACTION_STATUS_ICONS: Record<
  AssistantPendingActionStatus,
  PendingActionIconName
> = {
  pending: 'triangle-alert',
  executed: 'check',
  failed: 'circle-alert',
  cancelled: 'x',
  superseded: 'x',
  expired: 'x',
}

/**
 * Card surface per status (DS-049): pending on maintenance tokens, executed on
 * the good surface, and neutral surfaces for failed/cancelled/superseded/
 * expired so terminal cards never look actionable.
 */
export const PENDING_ACTION_STATUS_SURFACE_CLASSES: Record<
  AssistantPendingActionStatus,
  string
> = {
  pending:
    'border-[var(--color-status-maintenance-border)] bg-[var(--color-status-maintenance-bg)]',
  executed:
    'border-[var(--color-status-good-border)] bg-[var(--color-status-good-bg)]',
  failed:
    'border-[var(--color-border-default)] bg-[var(--color-surface-default)]',
  cancelled:
    'border-[var(--color-border-default)] bg-[var(--color-surface-default)]',
  superseded:
    'border-[var(--color-border-default)] bg-[var(--color-surface-default)]',
  expired:
    'border-[var(--color-border-default)] bg-[var(--color-surface-default)]',
}

/**
 * Resolves the visually authoritative status for a given instant. Only a
 * `pending` action can expire locally; terminal statuses always win.
 */
export function resolvePendingActionStatus(
  status: AssistantPendingActionStatus,
  expiresAt: string,
  now: number = Date.now(),
): AssistantPendingActionStatus {
  if (status !== 'pending') {
    return status
  }

  const expiry = Date.parse(expiresAt)
  if (Number.isNaN(expiry)) {
    return status
  }

  return expiry <= now ? 'expired' : status
}

/**
 * Milliseconds until a pending action expires, or `null` when it is already
 * expired, terminal, or carries an unparseable timestamp.
 */
export function pendingActionExpiryDelay(
  expiresAt: string,
  now: number = Date.now(),
): number | null {
  const expiry = Date.parse(expiresAt)
  if (Number.isNaN(expiry)) {
    return null
  }

  const remaining = expiry - now
  return remaining > 0 ? remaining : null
}

export function isPendingActionActionable(
  status: AssistantPendingActionStatus,
  expiresAt: string,
  now: number = Date.now(),
): boolean {
  return resolvePendingActionStatus(status, expiresAt, now) === 'pending'
}

function readText(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function localizedName(
  result: Record<string, unknown>,
  language: string | undefined,
): string | null {
  const nameAr = readText(result.nameAr)
  const nameEn = readText(result.nameEn)
  const name = readText(result.name)

  if ((language ?? '').toLowerCase().startsWith('ar')) {
    return nameAr ?? nameEn ?? name
  }
  return nameEn ?? nameAr ?? name
}

/**
 * Formats the server-supplied result payload of an executed action into a
 * plain, escaped display string (asset number/id and localized name when
 * available). Returns `null` when the payload has nothing displayable.
 */
export function formatPendingActionResult(
  result: Record<string, unknown> | null | undefined,
  language?: string,
): string | null {
  if (!result) {
    return null
  }

  const identifier = readText(result.assetNumber) ?? readText(result.entityId)
  const name = localizedName(result, language)
  const outcome = readText(result.outcome)

  const parts: string[] = []
  if (identifier) {
    parts.push(identifier)
  }
  if (name && name !== identifier) {
    parts.push(name)
  }
  if (outcome) {
    parts.push(outcome)
  }

  return parts.length > 0 ? parts.join(' — ') : null
}

/**
 * Builds the card view model from an `AssistantPendingAction` returned by the
 * lifecycle endpoints, keeping the server summary and status untouched.
 */
export function toPendingActionViewModel(
  action: AssistantPendingAction,
  extras: Pick<PendingActionViewModel, 'targetLabel' | 'messageId'> = {},
): PendingActionViewModel {
  return {
    id: action.id,
    conversationId: action.conversationId,
    operation: action.operation,
    targetId: action.targetId,
    targetLabel: extras.targetLabel ?? null,
    summary: action.summary,
    status: action.status,
    result: action.result,
    failureReason: action.failureReason,
    expiresAt: action.expiresAt,
    createdAt: action.createdAt,
    messageId: extras.messageId,
  }
}
