import { CopyReply } from './CopyReply'
import { MarkdownReply } from './MarkdownReply'
import { useTranslation } from 'react-i18next'
import { BidiText } from '@/shared/components/layout/BidiText'
import { formatDateTime } from '@/shared/i18n/formatters'
import { cn } from '@/shared/lib/cn'
import { AssistantAvatar } from './AssistantAvatar'
import { AssistantTypingIndicator } from './AssistantTypingIndicator'
import { MessageText } from './MessageText'
import { StreamingCursor } from './StreamingCursor'

export interface MessageBubbleProps {
  role: 'user' | 'assistant'
  content: string
  createdAt?: string
  /** Shows the inline streaming cursor after the text (assistant only). */
  streaming?: boolean
  /** Shows the three-dot typing indicator when there is no text yet. */
  typing?: boolean
  className?: string
}

/**
 * One chat turn bubble (DS-048): assistant bubbles align inline-start on the
 * default surface with the sparkles avatar and a speaker label; user bubbles
 * align inline-end on the primary-tinted surface. Bubble max-width is 88% on
 * desktop and 92% at <=640px; long words and URLs wrap without causing
 * horizontal overflow.
 */
export function MessageBubble({
  role,
  content,
  createdAt,
  streaming = false,
  typing = false,
  className,
}: MessageBubbleProps) {
  const { t } = useTranslation('assistant')
  const isAssistant = role === 'assistant'
  const roleLabel = isAssistant
    ? t('thread.assistantLabel')
    : t('thread.userLabel')
  const parsedDate = createdAt ? new Date(createdAt) : null
  const hasValidDate =
    parsedDate !== null && !Number.isNaN(parsedDate.getTime())
  const hasContent = content.length > 0
  const showCursor = isAssistant && streaming && hasContent
  const showTyping = isAssistant && typing && !hasContent

  return (
    <div
      data-slot="message-bubble"
      data-role={role}
      className={cn(
        'flex w-full min-w-0 gap-[var(--assistant-bubble-gap)]',
        isAssistant ? 'items-start justify-start' : 'justify-end',
        className,
      )}
    >
      {isAssistant ? <AssistantAvatar className="mt-0.5" /> : null}
      <div
        data-slot="message-column"
        className={cn(
          'flex min-w-0 max-w-[var(--assistant-bubble-max-width)] flex-col gap-1 max-[640px]:max-w-[var(--assistant-bubble-max-width-mobile)]',
          isAssistant ? 'items-start' : 'items-end',
        )}
      >
        <div className="flex flex-wrap items-center gap-1.5 text-[length:var(--assistant-bubble-role-size)] text-[var(--assistant-bubble-role-fg)]">
          <span className="font-medium">{roleLabel}</span>
          {hasValidDate && createdAt ? (
            <time dateTime={createdAt}>
              <BidiText>{formatDateTime(createdAt)}</BidiText>
            </time>
          ) : null}
        </div>
        <div
          data-slot="bubble-surface"
          className={cn(
            'min-w-0 max-w-full rounded-[var(--assistant-bubble-radius)] border p-[var(--assistant-bubble-padding)] text-start',
            isAssistant
              ? 'border-[var(--assistant-bubble-assistant-border)] bg-[var(--assistant-bubble-assistant-bg)] text-[var(--assistant-bubble-assistant-fg)]'
              : 'border-[var(--assistant-bubble-user-border)] bg-[var(--assistant-bubble-user-bg)] text-[var(--assistant-bubble-user-fg)]',
          )}
        >
          {showTyping ? <AssistantTypingIndicator /> : null}
          {hasContent &&
            (isAssistant ? (
              <MarkdownReply content={content} />
            ) : (
              <MessageText
                content={content}
                className="text-[var(--assistant-bubble-user-fg)]"
              />
            ))}
          {showCursor && <StreamingCursor />}
        </div>
        {isAssistant && createdAt && !streaming && hasContent && (
          <CopyReply content={content} />
        )}
      </div>
    </div>
  )
}
