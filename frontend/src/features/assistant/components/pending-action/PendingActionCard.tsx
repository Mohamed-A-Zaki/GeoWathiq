import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  Check,
  CircleAlert,
  LoaderCircle,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatDateTime } from '@/shared/i18n/formatters'
import { cn } from '@/shared/lib/cn'
import { ApiError } from '@/shared/types/api'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card'
import {
  useCancelPendingActionMutation,
  useConfirmPendingActionMutation,
} from '../../api/assistant.hooks'
import { assistantKeys } from '../../api/assistant.keys'
import {
  PENDING_ACTION_ACTION_TYPE_KEYS,
  PENDING_ACTION_STATUS_BADGE_VARIANTS,
  PENDING_ACTION_STATUS_DESCRIPTION_KEYS,
  PENDING_ACTION_STATUS_ICONS,
  PENDING_ACTION_STATUS_LABEL_KEYS,
  PENDING_ACTION_STATUS_SURFACE_CLASSES,
  formatPendingActionResult,
  pendingActionExpiryDelay,
  resolvePendingActionStatus,
  type PendingActionIconName,
  type PendingActionViewModel,
} from '../../lib/pending-action-status'
import type {
  AssistantPendingAction,
  AssistantPendingActionStatus,
} from '../../types/assistant.types'

const STATUS_ICONS: Record<PendingActionIconName, typeof TriangleAlert> = {
  'triangle-alert': TriangleAlert,
  check: Check,
  'circle-alert': CircleAlert,
  x: X,
}

const MAX_TIMEOUT_MS = 2_147_483_647

type PendingActionErrorKey =
  | 'pendingAction.messages.expired'
  | 'pendingAction.messages.confirmError'
  | 'pendingAction.messages.cancelError'

export type PendingActionReconcileResult =
  AssistantPendingAction | null | undefined | void

export type PendingActionReconcileHandler = (
  pendingActionId: string,
  conversationId: string,
) => PendingActionReconcileResult | Promise<PendingActionReconcileResult>

export interface PendingActionCardProps {
  action: PendingActionViewModel
  conversationId: string
  /** Called after the server confirms execution and the card updates. */
  onConfirmed?: (action: AssistantPendingAction) => void
  /** Called after the server cancels the action and the card updates. */
  onCancelled?: (action: AssistantPendingAction) => void
  /**
   * Lets the page refresh the authoritative pending-action state after a
   * conflict, expiry, or network error. The transcript query is invalidated
   * as well, so returning an action is optional.
   */
  onReconcile?: PendingActionReconcileHandler
}

interface LocalActionOverride {
  status: AssistantPendingActionStatus
  result: Record<string, unknown> | null
  failureReason: string | null
  expiresAt: string
}

/**
 * Inline durable confirmation card for assistant write actions (PRD-052,
 * PRD-056, DS-049). It renders the server-supplied summary exactly and never
 * confirms or cancels without an explicit click, even across expiry timers or
 * prop updates.
 */
export function PendingActionCard({
  action,
  conversationId,
  onConfirmed,
  onCancelled,
  onReconcile,
}: PendingActionCardProps) {
  const { t, i18n } = useTranslation('assistant')
  const queryClient = useQueryClient()
  const confirmMutation = useConfirmPendingActionMutation()
  const cancelMutation = useCancelPendingActionMutation()

  const headingId = useId()
  const busyRef = useRef(false)
  const [busyAction, setBusyAction] = useState<'confirm' | 'cancel' | null>(
    null,
  )
  const [override, setOverride] = useState<LocalActionOverride | null>(null)
  const [errorKey, setErrorKey] = useState<PendingActionErrorKey | null>(null)
  const [locked, setLocked] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const propSignature = useMemo(
    () =>
      JSON.stringify({
        id: action.id,
        operation: action.operation,
        targetId: action.targetId,
        targetLabel: action.targetLabel ?? null,
        summary: action.summary,
        status: action.status,
        result: action.result ?? null,
        failureReason: action.failureReason ?? null,
        expiresAt: action.expiresAt,
      }),
    [
      action.expiresAt,
      action.failureReason,
      action.id,
      action.operation,
      action.result,
      action.status,
      action.summary,
      action.targetId,
      action.targetLabel,
    ],
  )

  const lastSignatureRef = useRef(propSignature)

  useEffect(() => {
    if (lastSignatureRef.current === propSignature) {
      return
    }
    lastSignatureRef.current = propSignature
    setOverride(null)
    setErrorKey(null)
    setLocked(false)
    setNow(Date.now())
  }, [propSignature])

  const baseStatus = override?.status ?? action.status
  const expiresAt = override?.expiresAt ?? action.expiresAt

  useEffect(() => {
    if (baseStatus !== 'pending') {
      return
    }
    const delay = pendingActionExpiryDelay(expiresAt, Date.now())
    if (delay === null) {
      return
    }
    // The timer only re-renders the card at expiry so it can switch to the
    // read-only expired state. It never confirms or cancels the action.
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(delay + 25, MAX_TIMEOUT_MS),
    )
    return () => window.clearTimeout(timer)
  }, [baseStatus, expiresAt, now])

  const resolvedStatus = resolvePendingActionStatus(baseStatus, expiresAt, now)
  const result = override ? override.result : (action.result ?? null)
  const failureReason = override
    ? override.failureReason
    : (action.failureReason ?? null)
  const actionable = resolvedStatus === 'pending' && !locked

  const actionTypeLabel = t(PENDING_ACTION_ACTION_TYPE_KEYS[action.operation])
  const statusLabel = t(PENDING_ACTION_STATUS_LABEL_KEYS[resolvedStatus])
  const description = t(PENDING_ACTION_STATUS_DESCRIPTION_KEYS[resolvedStatus])
  const badgeVariant = PENDING_ACTION_STATUS_BADGE_VARIANTS[resolvedStatus]
  const StatusIcon = STATUS_ICONS[PENDING_ACTION_STATUS_ICONS[resolvedStatus]]
  const resultText = formatPendingActionResult(result, i18n.language)
  const targetText = action.targetLabel?.trim() || action.targetId || null
  const expiryText = formatDateTime(expiresAt, undefined, i18n.language)

  function applyServerAction(
    updated: AssistantPendingAction,
    options: { clearError?: boolean } = {},
  ): void {
    setOverride({
      status: updated.status,
      result: updated.result,
      failureReason: updated.failureReason,
      expiresAt: updated.expiresAt,
    })
    if (options.clearError !== false) {
      setErrorKey(null)
    }
    setLocked(false)
    setNow(Date.now())
  }

  async function reconcile(): Promise<AssistantPendingAction | null> {
    try {
      const [fromCallback] = await Promise.all([
        onReconcile
          ? Promise.resolve(onReconcile(action.id, conversationId))
          : Promise.resolve(undefined),
        queryClient.invalidateQueries({
          queryKey: assistantKeys.messages(conversationId),
        }),
      ])
      return fromCallback ?? null
    } catch {
      // The error stays visible and the card remains locked/terminal locally
      // until the page supplies refreshed authoritative data.
      return null
    }
  }

  async function handleFailure(
    error: unknown,
    mode: 'confirm' | 'cancel',
  ): Promise<void> {
    const apiError = error instanceof ApiError ? error : null

    if (apiError?.code === 'PENDING_ACTION_EXPIRED') {
      setOverride({
        status: 'expired',
        result,
        failureReason,
        expiresAt,
      })
      setErrorKey('pendingAction.messages.expired')
      setLocked(false)
      const authoritative = await reconcile()
      if (authoritative) {
        applyServerAction(authoritative, {
          clearError: authoritative.status !== 'expired',
        })
      }
      return
    }

    if (
      apiError?.code === 'PENDING_ACTION_NOT_PENDING' ||
      apiError?.status === 409
    ) {
      setLocked(true)
      setErrorKey(
        mode === 'confirm'
          ? 'pendingAction.messages.confirmError'
          : 'pendingAction.messages.cancelError',
      )
      const authoritative = await reconcile()
      if (authoritative) {
        applyServerAction(authoritative, {
          clearError: authoritative.status !== 'pending',
        })
      }
      return
    }

    setErrorKey(
      mode === 'confirm'
        ? 'pendingAction.messages.confirmError'
        : 'pendingAction.messages.cancelError',
    )
    const authoritative = await reconcile()
    if (authoritative) {
      applyServerAction(authoritative, {
        clearError: authoritative.status !== 'pending',
      })
    }
  }

  async function handleConfirm(): Promise<void> {
    if (busyRef.current || !actionable) {
      return
    }
    busyRef.current = true
    setBusyAction('confirm')
    setErrorKey(null)
    try {
      const updated = await confirmMutation.mutateAsync({
        conversationId,
        pendingActionId: action.id,
      })
      applyServerAction(updated)
      onConfirmed?.(updated)
    } catch (error) {
      await handleFailure(error, 'confirm')
    } finally {
      busyRef.current = false
      setBusyAction(null)
    }
  }

  async function handleCancel(): Promise<void> {
    if (busyRef.current || !actionable) {
      return
    }
    busyRef.current = true
    setBusyAction('cancel')
    setErrorKey(null)
    try {
      const updated = await cancelMutation.mutateAsync({
        conversationId,
        pendingActionId: action.id,
      })
      applyServerAction(updated)
      onCancelled?.(updated)
    } catch (error) {
      await handleFailure(error, 'cancel')
    } finally {
      busyRef.current = false
      setBusyAction(null)
    }
  }

  const headingColorClass =
    resolvedStatus === 'pending'
      ? 'text-[var(--assistant-confirm-heading-fg)]'
      : 'text-[var(--color-text-primary)]'

  return (
    <Card
      role="group"
      aria-labelledby={headingId}
      data-status={resolvedStatus}
      className={cn(
        'w-full max-w-[var(--assistant-bubble-max-width)] gap-[var(--assistant-confirm-gap)] rounded-[var(--assistant-confirm-radius)] p-[var(--assistant-confirm-padding)]',
        PENDING_ACTION_STATUS_SURFACE_CLASSES[resolvedStatus],
      )}
    >
      <p role="status" aria-live="polite" className="sr-only">
        {statusLabel}. {description}
      </p>

      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 border-b-0 p-0">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[length:var(--text-xs-plus)] font-medium text-[var(--assistant-confirm-body-fg)]">
            {actionTypeLabel}
          </p>
          <CardTitle>
            <h3
              id={headingId}
              className={cn(
                'm-0 text-[length:var(--assistant-confirm-heading-size)] leading-snug font-semibold',
                headingColorClass,
              )}
            >
              {t('pendingAction.labels.heading')}
            </h3>
          </CardTitle>
        </div>
        <Badge variant={badgeVariant} data-status={resolvedStatus}>
          <StatusIcon aria-hidden="true" />
          {statusLabel}
        </Badge>
      </CardHeader>

      <CardContent className="flex flex-col gap-2 p-0">
        <p className="text-[length:var(--assistant-confirm-body-size)] leading-relaxed text-[var(--assistant-confirm-body-fg)]">
          {description}
        </p>

        <dl className="m-0 flex flex-col gap-2 text-[length:var(--assistant-confirm-body-size)]">
          {targetText ? (
            <div className="flex flex-wrap gap-1">
              <dt className="font-medium text-[var(--color-text-primary)]">
                {t('pendingAction.labels.target')}
              </dt>
              <dd
                className="m-0 break-words text-[var(--assistant-confirm-body-fg)]"
                dir="auto"
              >
                {targetText}
              </dd>
            </div>
          ) : null}
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-[var(--color-text-primary)]">
              {t('pendingAction.labels.summary')}
            </dt>
            <dd
              className="m-0 break-words whitespace-pre-line text-[var(--assistant-confirm-body-fg)]"
              dir="auto"
            >
              {action.summary}
            </dd>
          </div>
          {resolvedStatus === 'executed' && resultText ? (
            <div className="flex flex-col gap-1">
              <dt className="font-medium text-[var(--color-text-primary)]">
                {t('pendingAction.labels.result')}
              </dt>
              <dd
                className="m-0 break-words text-[var(--assistant-confirm-body-fg)]"
                dir="auto"
              >
                {resultText}
              </dd>
            </div>
          ) : null}
        </dl>

        {resolvedStatus === 'pending' ? (
          <p className="m-0 text-[length:var(--text-xs-plus)] text-[var(--color-text-muted)]">
            {t('pendingAction.labels.expiresAt', { date: expiryText })}
          </p>
        ) : null}

        {resolvedStatus === 'failed' && failureReason ? (
          <Alert variant="danger">
            <CircleAlert aria-hidden="true" />
            <AlertTitle>{t('pendingAction.labels.failureReason')}</AlertTitle>
            <AlertDescription>
              <span dir="auto">{failureReason}</span>
            </AlertDescription>
          </Alert>
        ) : null}

        {errorKey ? (
          <Alert variant="danger">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{t(errorKey)}</AlertDescription>
          </Alert>
        ) : null}
      </CardContent>

      {resolvedStatus === 'pending' ? (
        <CardFooter className="flex flex-col gap-[var(--assistant-confirm-actions-gap)] p-0 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => void handleCancel()}
            disabled={!actionable || busyAction !== null}
            aria-busy={busyAction === 'cancel'}
          >
            {busyAction === 'cancel' ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <X aria-hidden="true" />
            )}
            {busyAction === 'cancel'
              ? t('pendingAction.actions.cancelBusy')
              : t('pendingAction.actions.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            className="w-full sm:w-auto"
            onClick={() => void handleConfirm()}
            disabled={!actionable || busyAction !== null}
            aria-busy={busyAction === 'confirm'}
          >
            {busyAction === 'confirm' ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Check aria-hidden="true" />
            )}
            {busyAction === 'confirm'
              ? t('pendingAction.actions.confirmBusy')
              : t('pendingAction.actions.confirm')}
          </Button>
        </CardFooter>
      ) : null}
    </Card>
  )
}
