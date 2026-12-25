import { CircleAlert, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/cn'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { assistantErrorKey } from './thread.utils'

export interface AssistantErrorAlertProps {
  /** Backend error code mapped to the localized assistant error message. */
  code?: string | null
  /**
   * Manual retry handler. The Retry button is rendered only when this is
   * provided, which keeps it hidden when there is no failed user message.
   */
  onRetry?: () => void
  retryDisabled?: boolean
  className?: string
}

/**
 * Inline danger alert for model/turn failures and unavailable state
 * (PRD-056, DS-053). It only shows a localized explanation and an explicit
 * manual Retry action; it never retries by itself and never fabricates an
 * assistant reply.
 */
export function AssistantErrorAlert({
  code,
  onRetry,
  retryDisabled = false,
  className,
}: AssistantErrorAlertProps) {
  const { t } = useTranslation('assistant')

  return (
    <Alert
      variant="danger"
      data-slot="assistant-error-alert"
      className={cn('min-w-0 max-w-full', className)}
    >
      <CircleAlert aria-hidden="true" />
      <AlertDescription className="flex min-w-0 flex-col items-start gap-2">
        <p className="text-start [overflow-wrap:anywhere]">
          {t(assistantErrorKey(code))}
        </p>
        {onRetry ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onRetry()}
            disabled={retryDisabled}
          >
            <RefreshCw aria-hidden="true" />
            {t('errors.retry')}
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  )
}
