import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/cn'

export interface ThreadEmptyStateProps {
  readOnly?: boolean
  className?: string
}

/**
 * New/empty conversation state (DS-053): centered sparkles icon, localized
 * title, and a short description of the allowed scope. It never shows fake
 * example chats; a Viewer also sees the localized read-only note.
 */
export function ThreadEmptyState({
  readOnly = false,
  className,
}: ThreadEmptyStateProps) {
  const { t } = useTranslation('assistant')

  return (
    <div
      data-slot="thread-empty-state"
      className={cn(
        'flex min-w-0 flex-col items-center justify-center p-[var(--assistant-empty-padding)] text-center text-[var(--assistant-empty-fg)]',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="mb-3 inline-flex size-[var(--empty-icon-size)] shrink-0 items-center justify-center rounded-full bg-[var(--assistant-avatar-bg)] text-[var(--color-primary-700)]"
      >
        <Sparkles aria-hidden="true" className="size-[var(--icon-size-lg)]" />
      </span>
      <h2 className="max-w-full text-[length:var(--empty-title-size)] font-semibold text-[var(--color-text-primary)] [overflow-wrap:anywhere]">
        {t('thread.emptyTitle')}
      </h2>
      <p className="mt-2 max-w-[var(--empty-text-max-width)] text-[length:var(--text-sm-plus)] leading-relaxed [overflow-wrap:anywhere]">
        {t('thread.emptyDescription')}
      </p>
      {readOnly ? (
        <p
          role="note"
          className="mt-3 max-w-[var(--empty-text-max-width)] text-[length:var(--text-sm-plus)] leading-relaxed [overflow-wrap:anywhere]"
        >
          {t('thread.readOnlyNote')}
        </p>
      ) : null}
    </div>
  )
}
