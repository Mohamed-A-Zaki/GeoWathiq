import { useRef } from 'react'
import { EllipsisVertical, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatDateTime } from '@/shared/i18n/formatters'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import type { AssistantConversationSummary } from '../../types/assistant.types'

export interface ConversationListItemProps {
  conversation: AssistantConversationSummary
  active: boolean
  onSelect: (conversationId: string) => void
  onRename: (
    conversation: AssistantConversationSummary,
    trigger: HTMLElement | null,
  ) => void
  onDelete: (
    conversation: AssistantConversationSummary,
    trigger: HTMLElement | null,
  ) => void
}

/**
 * One conversation row (DS-050): the row button selects the conversation and
 * exposes `aria-current` when active, while the overflow menu offers Rename
 * and Delete. Alignment uses logical properties so RTL and LTR mirror safely.
 */
export function ConversationListItem({
  conversation,
  active,
  onSelect,
  onRename,
  onDelete,
}: ConversationListItemProps) {
  const { t } = useTranslation('assistant')
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <li
      className={cn(
        'group flex items-center gap-1 rounded-[var(--assistant-list-item-radius)] border p-[var(--assistant-list-item-padding)] transition-colors duration-fast ease-out',
        active
          ? 'border-[var(--assistant-list-item-active-border)] bg-[var(--assistant-list-item-active-bg)]'
          : 'border-[var(--assistant-list-item-border)] hover:bg-[var(--assistant-list-item-hover-bg)]',
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(conversation.id)}
        aria-current={active ? 'true' : undefined}
        className="flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-[var(--radius-sm)] text-start outline-none focus-visible:shadow-[var(--color-focus-shadow)]"
      >
        <span
          className={cn(
            'w-full truncate text-[length:var(--assistant-list-item-title-size)] font-[var(--assistant-list-item-title-weight)]',
            active
              ? 'text-[var(--assistant-list-item-active-fg)]'
              : 'text-[var(--assistant-list-item-title-fg)]',
          )}
        >
          {conversation.title}
        </span>
        <span className="w-full truncate text-[length:var(--assistant-list-item-meta-size)] text-[var(--assistant-list-item-meta-fg)]">
          {t('chats.updatedAt', {
            date: formatDateTime(conversation.updatedAt),
          })}
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('chats.actions')}
            title={t('chats.actions')}
            className="size-[var(--assistant-list-item-overflow-size)] shrink-0 text-[var(--color-text-secondary)] hover:bg-[var(--assistant-list-item-hover-bg)] focus-visible:shadow-[var(--color-focus-shadow)]"
          >
            <EllipsisVertical className="size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[10rem]">
          <DropdownMenuItem
            onSelect={() => onRename(conversation, triggerRef.current)}
          >
            <Pencil aria-hidden="true" />
            <span>{t('chats.rename')}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => onDelete(conversation, triggerRef.current)}
          >
            <Trash2 aria-hidden="true" />
            <span>{t('chats.delete')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
