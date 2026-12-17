import { CircleAlert } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'

export interface ErrorStateProps {
  /** Localized error title. */
  title: string
  /** Localized error explanation. */
  message: string
  /** Localized retry button label. */
  retryLabel: string
  onRetry: () => void
}

/**
 * Explicit error state (DS-038): inline alert with the localized error and a
 * retry action.
 */
export function ErrorState({
  title,
  message,
  retryLabel,
  onRetry,
}: ErrorStateProps) {
  return (
    <Alert variant="error">
      <CircleAlert aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <span>{message}</span>
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
      </AlertDescription>
    </Alert>
  )
}
