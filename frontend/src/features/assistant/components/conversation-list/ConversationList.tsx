import { useRef, useState, type ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/shared/components/empty-state'
import { ErrorState } from '@/shared/components/error-state'
import { LoadingState } from '@/shared/components/loading-state'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { useConversationsQuery } from '../../api/assistant.hooks'
import type { AssistantConversationSummary } from '../../types/assistant.types'
import { DeleteConversationDialog } from '../conversation-dialogs/DeleteConversationDialog'
import { RenameConversationDialog } from '../conversation-dialogs/RenameConversationDialog'
import { ConversationListItem } from './ConversationListItem'

export interface ConversationListProps {
  activeConversationId: string | null
  onSelect: (conversationId: string) => void
  onDeleted?: (conversationId: string) => void
  onNewChat?: () => void
  headerActions?: ReactNode
  showTitle?: boolean
  className?: string
}

/**
 * Conversation list pane (DS-047, DS-050, DS-053): 280px inline-start pane
 * with a header/actions slot, server-ordered conversations (newest first),
 * loading skeleton rows, empty state, and an inline error with manual retry.
 * Rename and delete dialogs are owned here so the desktop pane and the mobile
 * Sheet share the same behavior.
 */
export function ConversationList({
  activeConversationId,
  onSelect,
  onDeleted,
  onNewChat,
  headerActions,
  showTitle = true,
  className,
}: ConversationListProps) {
  const { t } = useTranslation('assistant')
  const conversationsQuery = useConversationsQuery()
  const [renameTarget, setRenameTarget] =
    useState<AssistantConversationSummary | null>(null)
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] =
    useState<AssistantConversationSummary | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const conversations = conversationsQuery.data ?? []
  const isLoading = conversationsQuery.isLoading
  const isError = conversationsQuery.isError

  function handleRename(
    conversation: AssistantConversationSummary,
    trigger: HTMLElement | null,
  ) {
    returnFocusRef.current = trigger
    setRenameTarget(conversation)
    setRenameOpen(true)
  }

  function handleDelete(
    conversation: AssistantConversationSummary,
    trigger: HTMLElement | null,
  ) {
    returnFocusRef.current = trigger
    setDeleteTarget(conversation)
    setDeleteOpen(true)
  }

  function handleDeleted(conversationId: string) {
    returnFocusRef.current = listRef.current
    onDeleted?.(conversationId)
  }

  return (
    <aside
      aria-label={t('chats.title')}
      className={cn(
        'flex h-full min-h-0 w-[var(--assistant-list-width)] shrink-0 flex-col border-e border-[var(--assistant-list-border)] bg-[var(--assistant-list-bg)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--assistant-list-head-border)] p-[var(--assistant-list-head-padding)]">
        <div className="flex min-w-0 items-center gap-2">
          {showTitle ? (
            <h2 className="truncate text-[length:var(--text-md)] font-semibold text-[var(--color-text-primary)]">
              {t('chats.title')}
            </h2>
          ) : null}
          {!isLoading && !isError ? (
            <span className="shrink-0 text-[length:var(--assistant-list-item-meta-size)] text-[var(--assistant-list-item-meta-fg)]">
              {t('chats.countLabel', { count: conversations.length })}
            </span>
          ) : null}
        </div>
        {headerActions ? (
          <div className="flex shrink-0 items-center gap-1">
            {headerActions}
          </div>
        ) : null}
      </div>
      <div
        ref={listRef}
        tabIndex={-1}
        className="min-h-0 flex-1 overflow-y-auto p-2 outline-none"
      >
        {isLoading ? (
          <LoadingState label={t('chats.loading')} rows={5} />
        ) : isError ? (
          <ErrorState
            title={t('chats.errorTitle')}
            message={t('chats.errorMessage')}
            retryLabel={t('chats.retry')}
            onRetry={() => {
              void conversationsQuery.refetch()
            }}
          />
        ) : conversations.length === 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-center text-[length:var(--text-md)] font-semibold text-[var(--color-text-primary)]">
              {t('chats.emptyTitle')}
            </p>
            <EmptyState
              message={t('chats.emptyDescription')}
              action={
                onNewChat ? (
                  <Button type="button" onClick={onNewChat}>
                    <Plus className="size-4" aria-hidden="true" />
                    <span>{t('chats.newChat')}</span>
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <ul className="flex flex-col gap-[var(--assistant-list-item-gap)]">
            {conversations.map((conversation) => (
              <ConversationListItem
                key={conversation.id}
                conversation={conversation}
                active={conversation.id === activeConversationId}
                onSelect={onSelect}
                onRename={handleRename}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        )}
      </div>
      <RenameConversationDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        conversation={renameTarget}
        returnFocusRef={returnFocusRef}
      />
      <DeleteConversationDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        conversation={deleteTarget}
        onDeleted={handleDeleted}
        returnFocusRef={returnFocusRef}
      />
    </aside>
  )
}
