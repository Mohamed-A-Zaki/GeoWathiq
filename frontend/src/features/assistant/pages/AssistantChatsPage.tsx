import { useEffect, useRef, useState } from 'react'
import { useUiPreferencesStore } from '@/shared/stores/ui-preferences.store'
import { PanelLeftClose, PanelLeftOpen, Plus } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { PageHeader } from '@/shared/components/page-header'
import { formatDateTime } from '@/shared/i18n/formatters'
import { ApiError } from '@/shared/types/api'
import { Button } from '@/shared/ui/button'
import { assistantKeys } from '../api/assistant.keys'
import {
  useAssistantTurn,
  useConversationMessagesQuery,
  useConversationQuery,
} from '../api/assistant.hooks'
import { Composer } from '../components/composer'
import {
  ConversationList,
  ConversationListSheet,
  ConversationListSheetTrigger,
} from '../components/conversation-list'
import { MemoryButton, MemoryDialog } from '../components/memory'
import { PendingActionCard } from '../components/pending-action'
import type { PendingActionViewModel } from '../lib/pending-action-status'
import {
  AssistantErrorAlert,
  Thread,
  type ThreadLiveTurn,
  type ThreadProposal,
} from '../components/thread'

function isConversationUnavailable(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false
  }
  if (error.status === 404 || error.code === 'CONVERSATION_NOT_FOUND') {
    return true
  }
  return error.status === 400 || error.code === 'VALIDATION_FAILED'
}

function isAssistantUnavailable(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'ASSISTANT_UNAVAILABLE'
}

function toCardViewModel(
  proposal: ThreadProposal,
  conversationId: string,
): PendingActionViewModel | null {
  if (
    proposal.operation === null ||
    proposal.status === null ||
    proposal.expiresAt === null
  ) {
    return null
  }

  return {
    id: proposal.pendingActionId,
    conversationId,
    operation: proposal.operation,
    targetId: proposal.targetId,
    summary: proposal.summary,
    status: proposal.status,
    result: proposal.result ?? null,
    failureReason: proposal.failureReason ?? null,
    expiresAt: proposal.expiresAt,
    createdAt: proposal.createdAt,
    messageId: proposal.messageId,
  }
}

/**
 * AI assistant chats page (PRD-050, PRD-053, PRD-054, PRD-056, DS-046, DS-047,
 * TASK-080). Keeps the active conversation in `?chat=<id>`, composes the
 * conversation list, thread, composer, pending-action cards, and memory dialog,
 * and treats invalid/foreign ids as a non-disclosing unavailable state.
 */
export function AssistantChatsPage() {
  const { t, i18n } = useTranslation('assistant')
  const collapsed = useUiPreferencesStore((s) => s.assistantListCollapsed)
  const toggle = useUiPreferencesStore((s) => s.toggleDesktop)
  const railButton = useRef<HTMLButtonElement>(null)
  const listButton = useRef<HTMLButtonElement>(null)
  function toggleList() {
    toggle('assistantListCollapsed')
    requestAnimationFrame(() =>
      (collapsed ? listButton : railButton).current?.focus(),
    )
  }
  const label =
    i18n.dir() === 'rtl'
      ? collapsed
        ? 'توسيع المحادثات'
        : 'طي المحادثات'
      : collapsed
        ? 'Expand conversations'
        : 'Collapse conversations'
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const control = (
    <Button
      ref={collapsed ? railButton : listButton}
      type="button"
      variant="ghost"
      className="size-[30px] p-0"
      aria-label={label}
      title={label}
      aria-expanded={!collapsed}
      aria-controls="desktop-conversations"
      onClick={toggleList}
    >
      <ToggleIcon className="size-4 rtl:-scale-x-100" />
    </Button>
  )

  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  const rawChatId = searchParams.get('chat')
  const chatId = rawChatId && rawChatId.trim().length > 0 ? rawChatId : null

  const [sheetOpen, setSheetOpen] = useState(false)
  const [memoryOpen, setMemoryOpen] = useState(false)
  const [createdChatId, setCreatedChatId] = useState<string | null>(null)
  const [turnBaselineSeq, setTurnBaselineSeq] = useState(0)
  const sendingRef = useRef(false)
  const resetTokenRef = useRef(0)
  const previousChatIdRef = useRef<string | null>(chatId)
  const selfNavigatedChatIdRef = useRef<string | null>(null)

  const conversationsQueryKey = assistantKeys.conversations()
  const turn = useAssistantTurn({
    onConversationCreated: (conversationId) => {
      selfNavigatedChatIdRef.current = conversationId
      setCreatedChatId(conversationId)
      navigate(`/assistant?chat=${encodeURIComponent(conversationId)}`, {
        replace: true,
      })
    },
    onTurnDone: () => {
      void queryClient.invalidateQueries({
        queryKey: conversationsQueryKey,
      })
    },
  })
  const { state, sendMessage, reset } = turn

  const messagesQuery = useConversationMessagesQuery(chatId)
  const conversationQuery = useConversationQuery(chatId)

  const isUnavailable =
    chatId !== null &&
    (isConversationUnavailable(messagesQuery.error) ||
      isConversationUnavailable(conversationQuery.error))
  const isAssistantDown =
    chatId !== null &&
    !isUnavailable &&
    (isAssistantUnavailable(messagesQuery.error) ||
      isAssistantUnavailable(conversationQuery.error))
  const isLoadError =
    chatId !== null &&
    !isUnavailable &&
    !isAssistantDown &&
    (messagesQuery.isError || conversationQuery.isError)
  const isLoadingThread =
    chatId !== null &&
    !isUnavailable &&
    !isAssistantDown &&
    !isLoadError &&
    (messagesQuery.isLoading || conversationQuery.isLoading)

  useEffect(() => {
    const previous = previousChatIdRef.current
    previousChatIdRef.current = chatId
    if (previous === chatId) {
      return
    }
    if (selfNavigatedChatIdRef.current === chatId) {
      selfNavigatedChatIdRef.current = null
      return
    }
    resetTokenRef.current += 1
    reset()
    setCreatedChatId(null)
  }, [chatId, reset])

  const liveConversationId = state.conversationId ?? createdChatId
  const hasLiveContent =
    state.isStreaming ||
    state.userMessage !== null ||
    state.streamingText.length > 0 ||
    state.proposals.length > 0 ||
    state.result !== null ||
    state.error !== null
  const showLiveTurn =
    hasLiveContent &&
    liveConversationId === chatId &&
    !isUnavailable &&
    !isAssistantDown &&
    !isLoadError

  const retryFailedTurn =
    state.error !== null && state.userMessage !== null && !state.isStreaming
      ? () => {
          if (state.userMessage !== null) {
            void handleSend(state.userMessage)
          }
        }
      : undefined

  const liveTurn: ThreadLiveTurn | null = showLiveTurn
    ? {
        userMessage: state.userMessage,
        streamingText: state.streamingText,
        isStreaming: state.isStreaming,
        error: state.error,
        proposals: state.proposals,
        onRetry: retryFailedTurn,
        retryDisabled: state.isStreaming,
      }
    : null

  const composerBlocked =
    chatId !== null &&
    (isLoadingThread || isUnavailable || isAssistantDown || isLoadError)

  const persistedMessages =
    chatId !== null &&
    messagesQuery.isSuccess &&
    !isUnavailable &&
    !isAssistantDown &&
    !isLoadError
      ? (messagesQuery.data ?? [])
      : []
  const messages = showLiveTurn
    ? persistedMessages.filter((message) => message.seq <= turnBaselineSeq)
    : persistedMessages

  const activeTitle = chatId
    ? isUnavailable
      ? t('conversationUnavailable.title')
      : (conversationQuery.data?.title ?? t('title'))
    : t('chats.newChat')
  const activeMeta = chatId
    ? conversationQuery.data &&
      t('chats.updatedAt', {
        date: formatDateTime(conversationQuery.data.updatedAt),
      })
    : null

  async function handleSend(text: string) {
    if (sendingRef.current || state.isStreaming || composerBlocked) {
      return
    }
    sendingRef.current = true
    const token = ++resetTokenRef.current
    const targetConversationId = chatId
    if (!hasLiveContent) {
      const loadedMessages =
        chatId !== null && messagesQuery.isSuccess
          ? (messagesQuery.data ?? [])
          : []
      setTurnBaselineSeq(
        loadedMessages.reduce(
          (highest, message) => Math.max(highest, message.seq),
          0,
        ),
      )
    }
    try {
      const result = await sendMessage({
        conversationId: targetConversationId,
        message: text,
      })
      if (!result.aborted && result.conversationId) {
        await queryClient.refetchQueries({
          queryKey: assistantKeys.messages(result.conversationId),
          exact: true,
        })
        if (resetTokenRef.current === token) {
          reset()
          setCreatedChatId(null)
        }
      }
    } catch {
      // The streaming hook keeps the failed user message and typed error for
      // the inline alert and explicit manual retry.
    } finally {
      sendingRef.current = false
    }
  }

  function handleSelect(conversationId: string) {
    if (conversationId === chatId) {
      return
    }
    resetTokenRef.current += 1
    reset()
    setCreatedChatId(null)
    navigate(`/assistant?chat=${encodeURIComponent(conversationId)}`)
  }

  function handleNewChat() {
    resetTokenRef.current += 1
    reset()
    setCreatedChatId(null)
    if (chatId !== null) {
      navigate('/assistant')
    }
  }

  function handleDeleted(conversationId: string) {
    if (conversationId !== chatId) {
      return
    }
    resetTokenRef.current += 1
    reset()
    setCreatedChatId(null)
    navigate('/assistant', { replace: true })
  }

  function retryLoad() {
    void messagesQuery.refetch()
    void conversationQuery.refetch()
  }

  function renderPendingActionCard(proposal: ThreadProposal) {
    const conversationIdForCard = chatId ?? state.conversationId ?? ''
    const action = toCardViewModel(proposal, conversationIdForCard)
    if (!action) {
      return (
        <p className="text-start text-[length:var(--assistant-confirm-body-size)] text-[var(--assistant-confirm-body-fg)] [overflow-wrap:anywhere]">
          {proposal.summary}
        </p>
      )
    }

    return (
      <PendingActionCard
        key={`${conversationIdForCard}-${action.id}`}
        action={action}
        conversationId={conversationIdForCard}
        onReconcile={
          conversationIdForCard
            ? async () => {
                await queryClient.refetchQueries(
                  {
                    queryKey: assistantKeys.messages(conversationIdForCard),
                    exact: true,
                  },
                  { throwOnError: true },
                )
              }
            : undefined
        }
      />
    )
  }

  let threadBody
  if (isUnavailable) {
    threadBody = (
      <div
        role="alert"
        data-slot="assistant-conversation-unavailable"
        className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-2 p-[var(--assistant-thread-padding)] text-center"
      >
        <h2 className="text-[length:var(--assistant-thread-header-title-size)] font-semibold text-[var(--color-text-primary)]">
          {t('conversationUnavailable.title')}
        </h2>
        <p className="max-w-[var(--empty-text-max-width)] text-[length:var(--assistant-confirm-body-size)] text-[var(--assistant-empty-fg)] [overflow-wrap:anywhere]">
          {t('conversationUnavailable.description')}
        </p>
      </div>
    )
  } else if (isAssistantDown) {
    threadBody = (
      <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center p-[var(--assistant-thread-padding)]">
        <AssistantErrorAlert
          code="ASSISTANT_UNAVAILABLE"
          onRetry={retryLoad}
          className="w-full max-w-[var(--assistant-thread-max-width)]"
        />
      </div>
    )
  } else {
    threadBody = (
      <Thread
        messages={messages}
        isLoading={isLoadingThread}
        loadError={isLoadError}
        onRetryLoad={retryLoad}
        renderPendingActionCard={renderPendingActionCard}
        liveTurn={liveTurn}
      />
    )
  }

  return (
    <div data-slot="assistant-page" className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        action={
          <>
            <MemoryButton onClick={() => setMemoryOpen(true)} />
            <Button type="button" onClick={handleNewChat}>
              <Plus className="size-4" aria-hidden="true" />
              <span>{t('chats.newChat')}</span>
            </Button>
          </>
        }
      />

      <div
        data-slot="assistant-workspace"
        className="flex min-h-0 min-w-0 flex-1 overflow-hidden rounded-[var(--assistant-workspace-radius)] border border-[var(--assistant-workspace-border)] bg-[var(--assistant-workspace-bg)]"
      >
        {collapsed && (
          <div className="flex w-[44px] shrink-0 justify-center border-e border-[var(--assistant-list-border)] bg-[var(--assistant-list-bg)] pt-2 max-compact:hidden">
            {control}
          </div>
        )}
        <div
          id="desktop-conversations"
          hidden={collapsed}
          className="min-h-0 shrink-0 max-compact:hidden"
        >
          <ConversationList
            headerActions={collapsed ? null : control}
            activeConversationId={chatId}
            onSelect={handleSelect}
            onDeleted={handleDeleted}
            onNewChat={handleNewChat}
          />
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div
            data-slot="assistant-thread-header"
            className="flex min-h-[var(--assistant-thread-header-min-height)] shrink-0 items-center gap-2 border-b border-[var(--assistant-thread-header-border)] bg-[var(--assistant-thread-header-bg)] p-[var(--assistant-thread-header-padding)]"
          >
            <ConversationListSheetTrigger
              onClick={() => setSheetOpen(true)}
              className="hidden max-compact:inline-flex"
            />
            <div className="flex min-w-0 flex-1 items-baseline gap-2">
              <h2 className="truncate text-[length:var(--assistant-thread-header-title-size)] font-semibold text-[var(--color-text-primary)]">
                {activeTitle}
              </h2>
              {activeMeta ? (
                <span className="shrink-0 truncate text-[length:var(--assistant-thread-header-meta-size)] text-[var(--assistant-thread-header-meta-fg)] max-mobile:hidden">
                  {activeMeta}
                </span>
              ) : null}
            </div>
          </div>

          {threadBody}

          <Composer
            onSend={(text) => {
              void handleSend(text)
            }}
            disabled={composerBlocked}
            isStreaming={state.isStreaming}
            autoFocus={chatId === null}
          />
        </div>

        <ConversationListSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          activeConversationId={chatId}
          onSelect={handleSelect}
          onDeleted={handleDeleted}
          onNewChat={handleNewChat}
        />

        <MemoryDialog open={memoryOpen} onOpenChange={setMemoryOpen} />
      </div>
    </div>
  )
}
