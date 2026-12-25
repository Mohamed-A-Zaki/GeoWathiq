import { Brain, CircleAlert, Loader2, Trash2 } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '@/shared/types/api'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { Skeleton } from '@/shared/ui/skeleton'
import { toast } from '@/shared/ui/toast'
import {
  useClearMemoryMutation,
  useMemoryQuery,
} from '../../api/assistant.hooks'
import {
  EMPTY_ASSISTANT_MEMORY,
  type AssistantMemory,
} from '../../types/assistant.types'

export interface MemoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function isUnavailableError(error: unknown): boolean {
  return error instanceof ApiError
    ? error.code === 'ASSISTANT_UNAVAILABLE'
    : typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: unknown }).code === 'ASSISTANT_UNAVAILABLE'
}

interface MemoryErrorAlertProps {
  message: string
  retryLabel: string
  onRetry: () => void
  retryDisabled?: boolean
}

/** Inline localized error alert with a manual retry action (DS-038, DS-053). */
function MemoryErrorAlert({
  message,
  retryLabel,
  onRetry,
  retryDisabled = false,
}: MemoryErrorAlertProps) {
  return (
    <Alert variant="destructive">
      <CircleAlert aria-hidden="true" />
      <AlertDescription>
        <span>{message}</span>
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          onClick={onRetry}
          disabled={retryDisabled}
        >
          {retryLabel}
        </Button>
      </AlertDescription>
    </Alert>
  )
}

/**
 * Loads and clears the signed-in user's shared assistant memory (PRD-054,
 * DS-051). It runs inside the always-controlled DialogContent so the query
 * mounts only while the dialog is open, fetches the current user's memory from
 * the shared session-scoped cache, and never renders a backend error message.
 */
function MemoryDialogBody() {
  const { t } = useTranslation('assistant')
  const memoryQuery = useMemoryQuery()
  const clearMemory = useClearMemoryMutation()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [clearedMemory, setClearedMemory] = useState<AssistantMemory | null>(
    null,
  )
  const [clearFailure, setClearFailure] = useState<unknown>(null)
  const confirmInFlightRef = useRef(false)
  const cancelRef = useRef<HTMLButtonElement>(null)

  const isClearing = clearMemory.isPending
  const memory = clearedMemory ?? memoryQuery.data
  const summary = memory?.summary ?? ''
  const hasSummary = summary.trim().length > 0
  const canClear =
    hasSummary && !isClearing && !memoryQuery.isPending && !memoryQuery.isError

  function runClear() {
    if (confirmInFlightRef.current || isClearing) {
      return
    }
    confirmInFlightRef.current = true
    setClearFailure(null)
    clearMemory.mutate(undefined, {
      onSuccess: (data) => {
        confirmInFlightRef.current = false
        setClearedMemory(data ?? EMPTY_ASSISTANT_MEMORY)
        setConfirmOpen(false)
        toast.success(t('memory.clearSuccessToast'))
      },
      onError: (error) => {
        confirmInFlightRef.current = false
        setClearFailure(error)
        setConfirmOpen(false)
      },
    })
  }

  function handleConfirmOpenChange(next: boolean) {
    if (!next && isClearing) {
      return
    }
    if (next) {
      setClearFailure(null)
    }
    setConfirmOpen(next)
  }

  let body: ReactNode
  if (memoryQuery.isPending && !clearedMemory) {
    body = (
      <div role="status" className="flex flex-col gap-2">
        <span className="sr-only">{t('memory.loading')}</span>
        <div aria-hidden="true" className="flex flex-col gap-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    )
  } else if (memoryQuery.isError && !clearedMemory) {
    body = (
      <MemoryErrorAlert
        message={t(
          isUnavailableError(memoryQuery.error)
            ? 'memory.unavailable'
            : 'memory.loadError',
        )}
        retryLabel={t('memory.retry')}
        onRetry={() => void memoryQuery.refetch()}
      />
    )
  } else if (!hasSummary) {
    body = (
      <div
        role="status"
        className="flex flex-col items-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-subtle)] p-[var(--assistant-empty-padding)] text-center text-[var(--assistant-empty-fg)]"
      >
        <span
          aria-hidden="true"
          className="mb-2.5 inline-flex size-[var(--empty-icon-size)] items-center justify-center rounded-full bg-[var(--empty-icon-bg)] text-[var(--empty-icon-fg)]"
        >
          <Brain aria-hidden="true" className="size-[var(--icon-size-lg)]" />
        </span>
        <p className="text-[length:var(--text-md)] font-semibold text-[var(--color-text-primary)]">
          {t('memory.emptyTitle')}
        </p>
        <p className="mt-1 max-w-[var(--empty-text-max-width)] text-[length:var(--text-md)] leading-[var(--assistant-summary-line-height)]">
          {t('memory.emptyDescription')}
        </p>
      </div>
    )
  } else {
    body = (
      <div
        role="region"
        aria-label={t('memory.title')}
        tabIndex={0}
        data-slot="assistant-memory-summary"
        className="max-h-[var(--assistant-summary-max-height)] overflow-y-auto whitespace-pre-wrap break-words rounded-[var(--assistant-summary-radius)] border border-[var(--assistant-summary-border)] bg-[var(--assistant-summary-bg)] p-[var(--assistant-summary-padding)] text-[length:var(--assistant-summary-font)] leading-[var(--assistant-summary-line-height)] text-[var(--color-text-primary)] focus-visible:shadow-[var(--color-focus-shadow)] focus-visible:outline-none"
      >
        {summary}
      </div>
    )
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('memory.title')}</DialogTitle>
        <DialogDescription>{t('memory.description')}</DialogDescription>
      </DialogHeader>

      <div className="flex min-h-0 flex-col gap-3">
        {clearFailure ? (
          <MemoryErrorAlert
            message={t(
              isUnavailableError(clearFailure)
                ? 'memory.unavailable'
                : 'memory.clearError',
            )}
            retryLabel={t('memory.retry')}
            onRetry={runClear}
            retryDisabled={isClearing}
          />
        ) : null}
        {body}
      </div>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="secondary">
            {t('memory.close')}
          </Button>
        </DialogClose>
        <Button
          type="button"
          variant="destructive"
          onClick={() => setConfirmOpen(true)}
          disabled={!canClear}
          aria-busy={isClearing}
        >
          {isClearing ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 className="size-4" aria-hidden="true" />
          )}
          <span>{isClearing ? t('memory.clearBusy') : t('memory.clear')}</span>
        </Button>
      </DialogFooter>

      <AlertDialog open={confirmOpen} onOpenChange={handleConfirmOpenChange}>
        <AlertDialogContent
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            cancelRef.current?.focus()
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{t('memory.clearConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('memory.clearConfirmDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel ref={cancelRef} disabled={isClearing}>
              {t('memory.clearCancel')}
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={runClear}
              disabled={isClearing}
              aria-busy={isClearing}
            >
              {isClearing ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="size-4" aria-hidden="true" />
              )}
              <span>
                {isClearing ? t('memory.clearBusy') : t('memory.clearConfirm')}
              </span>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/**
 * Assistant memory dialog (PRD-054, DS-051). The parent controls visibility;
 * opening fetches the signed-in user's readable memory summary or empty state,
 * and clearing goes through a destructive confirmation dialog that defaults to
 * Cancel.
 */
export function MemoryDialog({ open, onOpenChange }: MemoryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[var(--assistant-memory-dialog-max-width)]">
        <MemoryDialogBody />
      </DialogContent>
    </Dialog>
  )
}
