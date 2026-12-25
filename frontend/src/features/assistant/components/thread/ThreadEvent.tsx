import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/cn'
import type { AssistantPendingActionStatus } from '../../types/assistant.types'
import { AssistantErrorAlert } from './AssistantErrorAlert'
import { MessageText } from './MessageText'
import type { ThreadEventKind } from './thread.types'

export interface ThreadEventProps {
  event: ThreadEventKind
  content: string
  status?: AssistantPendingActionStatus | null
  errorCode?: string | null
  className?: string
}

/**
 * Inline transcript event for proposal, confirmation, cancellation, result,
 * and error rows (DS-048). Text comes from the message content or localized
 * labels and is always escaped; raw metadata is never rendered. The error
 * variant reuses the inline danger alert without automatic retry.
 */
export function ThreadEvent({
  event,
  content,
  status = null,
  errorCode = null,
  className,
}: ThreadEventProps) {
  const { t } = useTranslation('assistant')

  if (event === 'error') {
    return <AssistantErrorAlert code={errorCode} className={className} />
  }

  let heading: string
  let body: string | null = content

  switch (event) {
    case 'proposal':
      heading = t('pendingAction.labels.heading')
      body = content
      break
    case 'confirmation':
      if (status) {
        heading = t(`pendingAction.statuses.${status}`)
        body = t(`pendingAction.descriptions.${status}`)
      } else {
        heading = t('pendingAction.labels.heading')
        body = content
      }
      break
    case 'cancellation':
      heading = t('pendingAction.statuses.cancelled')
      body = t('pendingAction.descriptions.cancelled')
      break
    case 'result':
      heading = status
        ? t(`pendingAction.statuses.${status}`)
        : t('pendingAction.labels.result')
      body = content
      break
  }

  return (
    <div
      data-slot="thread-event"
      data-event={event}
      className={cn('flex w-full min-w-0 justify-start', className)}
    >
      <div className="min-w-0 max-w-[var(--assistant-bubble-max-width)] rounded-[var(--assistant-summary-radius)] border border-[var(--assistant-summary-border)] bg-[var(--assistant-summary-bg)] p-[var(--assistant-summary-padding)] text-start max-[640px]:max-w-[var(--assistant-bubble-max-width-mobile)]">
        <p className="mb-1 text-[length:var(--assistant-bubble-role-size)] font-medium text-[var(--assistant-bubble-role-fg)] [overflow-wrap:anywhere]">
          {heading}
        </p>
        {body && body.length > 0 ? (
          <MessageText
            content={body}
            className="text-[length:var(--assistant-summary-font)] leading-[var(--assistant-summary-line-height)] text-[var(--color-text-secondary)]"
          />
        ) : null}
      </div>
    </div>
  )
}
