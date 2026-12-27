import { CircleAlert, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/cn'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import type { AssistantMessage } from '../../types/assistant.types'
import { AssistantErrorAlert } from './AssistantErrorAlert'
import { MessageBubble } from './MessageBubble'
import { ThreadEmptyState } from './ThreadEmptyState'
import { ThreadEvent } from './ThreadEvent'
import { ThreadSkeleton } from './ThreadSkeleton'
import type { ThreadProps, ThreadProposal } from './thread.types'
import {
  extractProposal,
  getMessageErrorCode,
  getMessageStatus,
  sortMessages,
} from './thread.utils'

/**
 * Assistant thread transcript (DS-048, DS-053): renders persisted events in
 * ascending `seq` order, appends the optimistic live turn (user message,
 * proposals, typing dots, streamed text with cursor, error alert), and shows
 * the loading skeleton, new-chat empty state, or load error inline. Pending
 * action cards are supplied by TASK-078 through the `renderPendingActionCard`
 * render slot; raw metadata and secrets are never displayed.
 */
export function Thread({
  messages = [],
  isLoading = false,
  loadError = false,
  onRetryLoad,
  readOnly = false,
  renderPendingActionCard,
  liveTurn = null,
  className,
}: ThreadProps) {
  const { t } = useTranslation('assistant')
  const ordered = sortMessages(messages)

  const liveUserMessage =
    liveTurn?.userMessage && liveTurn.userMessage.trim().length > 0
      ? liveTurn.userMessage
      : null
  const liveText = liveTurn?.streamingText ?? ''
  const isStreaming = liveTurn?.isStreaming ?? false
  const liveProposals = liveTurn?.proposals ?? []
  const liveError = liveTurn?.error ?? null
  const showLiveAssistant = Boolean(
    liveTurn && (isStreaming || liveText.length > 0),
  )
  const showTyping = Boolean(isStreaming && liveText.length === 0)
  const hasLiveContent = Boolean(
    liveUserMessage ||
    showLiveAssistant ||
    liveProposals.length > 0 ||
    liveError,
  )
  const hasFailedUserMessage = liveUserMessage !== null
  const retryHandler =
    liveTurn?.onRetry && hasFailedUserMessage && !isStreaming
      ? liveTurn.onRetry
      : undefined
  const isEmpty =
    !isLoading && !loadError && ordered.length === 0 && !hasLiveContent
  const showLoadError =
    !isLoading && loadError && ordered.length === 0 && !hasLiveContent

  const lastCompletedReply = [...ordered]
    .reverse()
    .find(
      (message) =>
        message.kind === 'assistant_message' && message.content.trim() !== '',
    )

  function renderPersistedMessage(message: AssistantMessage): ReactNode {
    switch (message.kind) {
      case 'user_message':
        return (
          <MessageBubble
            role="user"
            content={message.content}
            createdAt={message.createdAt}
          />
        )
      case 'assistant_message':
        return (
          <MessageBubble
            role="assistant"
            content={message.content}
            createdAt={message.createdAt}
          />
        )
      case 'proposal': {
        const proposal = extractProposal(message)
        if (proposal && renderPendingActionCard) {
          return renderPendingActionCard(proposal)
        }
        return <ThreadEvent event="proposal" content={message.content} />
      }
      case 'confirmation':
        return (
          <ThreadEvent
            event="confirmation"
            content={message.content}
            status={getMessageStatus(message)}
          />
        )
      case 'cancellation':
        return <ThreadEvent event="cancellation" content={message.content} />
      case 'result':
        return (
          <ThreadEvent
            event="result"
            content={message.content}
            status={getMessageStatus(message)}
          />
        )
      case 'error':
        return (
          <ThreadEvent
            event="error"
            content={message.content}
            errorCode={getMessageErrorCode(message)}
          />
        )
      default:
        return null
    }
  }

  function renderLiveProposal(proposal: ThreadProposal, index: number) {
    return (
      <li
        key={`live-proposal-${proposal.pendingActionId}-${index}`}
        className="min-w-0"
      >
        {renderPendingActionCard ? (
          renderPendingActionCard(proposal)
        ) : (
          <ThreadEvent event="proposal" content={proposal.summary} />
        )}
      </li>
    )
  }

  let body: ReactNode

  if (isLoading && !hasLiveContent) {
    body = <ThreadSkeleton />
  } else if (showLoadError) {
    body = (
      <Alert variant="danger" className="min-w-0 max-w-full">
        <CircleAlert aria-hidden="true" />
        <AlertDescription className="flex min-w-0 flex-col items-start gap-2">
          <p className="text-start [overflow-wrap:anywhere]">
            {t('thread.loadError')}
          </p>
          {onRetryLoad ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onRetryLoad()}
            >
              <RefreshCw aria-hidden="true" />
              {t('thread.retry')}
            </Button>
          ) : null}
        </AlertDescription>
      </Alert>
    )
  } else if (isEmpty) {
    body = <ThreadEmptyState readOnly={readOnly} className="flex-1" />
  } else {
    body = (
      <ol className="flex min-w-0 flex-col gap-[var(--assistant-thread-gap)]">
        {ordered.map((message) => (
          <li key={message.id} className="min-w-0">
            {renderPersistedMessage(message)}
          </li>
        ))}
        {liveUserMessage ? (
          <li key="live-user" className="min-w-0">
            <MessageBubble role="user" content={liveUserMessage} />
          </li>
        ) : null}
        {liveProposals.map(renderLiveProposal)}
        {showLiveAssistant ? (
          <li key="live-assistant" className="min-w-0">
            <MessageBubble
              role="assistant"
              content={liveText}
              typing={showTyping}
              streaming={isStreaming && liveText.length > 0}
            />
          </li>
        ) : null}
        {liveError ? (
          <li key="live-error" className="min-w-0">
            <AssistantErrorAlert
              code={liveError.code}
              onRetry={retryHandler}
              retryDisabled={liveTurn?.retryDisabled}
            />
          </li>
        ) : null}
      </ol>
    )
  }

  return (
    <div
      data-slot="assistant-thread"
      className={cn(
        'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--assistant-thread-bg)]',
        className,
      )}
    >
      <p
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-slot="thread-live-region"
      >
        {lastCompletedReply?.content ?? ''}
      </p>
      <div
        role="log"
        aria-label={t('title')}
        aria-live="off"
        tabIndex={0}
        data-slot="thread-scroll"
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-[var(--assistant-thread-padding)] focus-visible:shadow-[inset_0_0_0_2px_var(--color-primary-600)] focus-visible:outline-none"
      >
        <div className="mx-auto flex min-h-full w-full min-w-0 max-w-[var(--assistant-thread-max-width)] flex-col gap-[var(--assistant-thread-gap)]">
          {body}
        </div>
      </div>
    </div>
  )
}
