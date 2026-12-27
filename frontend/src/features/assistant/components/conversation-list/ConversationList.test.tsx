import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Direction } from 'radix-ui'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { toast } from '@/shared/ui/toast'
import {
  deleteConversation,
  fetchConversations,
  renameConversation,
} from '../../api/assistant.api'
import type { AssistantConversationSummary } from '../../types/assistant.types'
import { ConversationList } from './ConversationList'

vi.mock('../../api/assistant.api', () => ({
  fetchConversations: vi.fn(),
  fetchConversation: vi.fn(),
  fetchConversationMessages: vi.fn(),
  fetchMemory: vi.fn(),
  renameConversation: vi.fn(),
  deleteConversation: vi.fn(),
  confirmPendingAction: vi.fn(),
  cancelPendingAction: vi.fn(),
  clearMemory: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const newest: AssistantConversationSummary = {
  id: 'conversation-new',
  title: 'Newest chat',
  createdAt: '2026-12-24T09:00:00.000Z',
  updatedAt: '2026-12-24T10:00:00.000Z',
}

const older: AssistantConversationSummary = {
  id: 'conversation-old',
  title: 'Older chat',
  createdAt: '2026-12-23T09:00:00.000Z',
  updatedAt: '2026-12-23T10:00:00.000Z',
}

interface RenderOptions {
  activeConversationId?: string | null
  onSelect?: (conversationId: string) => void
  onDeleted?: (conversationId: string) => void
  onNewChat?: () => void
  dir?: 'ltr' | 'rtl'
}

function renderList(options: RenderOptions = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <Direction.DirectionProvider dir={options.dir ?? 'ltr'}>
        <QueryClientProvider client={queryClient}>
          <ConversationList
            activeConversationId={options.activeConversationId ?? null}
            onSelect={options.onSelect ?? vi.fn()}
            onDeleted={options.onDeleted}
            onNewChat={options.onNewChat}
          />
        </QueryClientProvider>
      </Direction.DirectionProvider>
    </I18nextProvider>,
  )
}

describe('ConversationList', () => {
  beforeAll(() => {
    if (!window.ResizeObserver) {
      class ResizeObserverMock {
        observe() {}
        unobserve() {}
        disconnect() {}
      }

      window.ResizeObserver =
        ResizeObserverMock as unknown as typeof ResizeObserver
    }

    if (!window.matchMedia) {
      window.matchMedia = vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as typeof window.matchMedia
    }

    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.releasePointerCapture = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
  })

  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
    vi.mocked(fetchConversations).mockResolvedValue([newest, older])
    vi.mocked(renameConversation).mockResolvedValue(newest)
    vi.mocked(deleteConversation).mockResolvedValue(undefined)
  })

  it('renders conversations in server order (newest first) with the active highlight and 280px pane', async () => {
    renderList({ activeConversationId: newest.id })

    expect(await screen.findByText('Newest chat')).toBeInTheDocument()
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('Newest chat')).toBeInTheDocument()
    expect(within(items[1]).getByText('Older chat')).toBeInTheDocument()

    const activeButton = screen.getByRole('button', { name: /Newest chat/ })
    expect(activeButton).toHaveAttribute('aria-current', 'true')
    expect(within(activeButton).getByText('Newest chat')).toHaveClass(
      'text-[var(--assistant-list-item-active-fg)]',
    )
    expect(items[0]).toHaveClass(
      'bg-[var(--assistant-list-item-active-bg)]',
      'border-[var(--assistant-list-item-active-border)]',
    )
    expect(
      screen.getByRole('button', { name: /Older chat/ }),
    ).not.toHaveAttribute('aria-current')

    const pane = screen.getByRole('complementary', { name: 'Chats' })
    expect(pane).toHaveClass(
      'w-[var(--assistant-list-width)]',
      'border-e',
      'bg-[var(--assistant-list-bg)]',
    )
  })

  it('opens the overflow menu with Rename and Delete and supports keyboard operation', async () => {
    const user = userEvent.setup()
    renderList()

    await screen.findByText('Newest chat')
    const trigger = screen.getAllByRole('button', {
      name: 'Chat actions',
    })[0]

    trigger.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('menu')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument()

    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus()
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })

    await user.keyboard(' ')
    expect(await screen.findByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })
  })

  it('renames a conversation, updates the displayed title after invalidation, and returns focus', async () => {
    let current = [newest, older]
    vi.mocked(fetchConversations).mockImplementation(async () => current)
    vi.mocked(renameConversation).mockImplementation(async (id, payload) => {
      current = current.map((conversation) =>
        conversation.id === id
          ? { ...conversation, title: payload.title }
          : conversation,
      )
      return { ...newest, title: payload.title }
    })
    const user = userEvent.setup()
    renderList({ activeConversationId: newest.id })

    await screen.findByText('Newest chat')
    const trigger = screen.getAllByRole('button', {
      name: 'Chat actions',
    })[0]
    await user.click(trigger)
    await user.click(screen.getByRole('menuitem', { name: 'Rename' }))

    const input = await screen.findByLabelText(/Chat title/)
    expect(input).toHaveValue('Newest chat')
    await user.clear(input)
    await user.type(input, 'Renamed chat')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(renameConversation).toHaveBeenCalledWith(newest.id, {
      title: 'Renamed chat',
    })
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Chat renamed.')
    })
    expect(await screen.findByText('Renamed chat')).toBeInTheDocument()
    expect(screen.queryByText('Newest chat')).not.toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('deletes only after confirmation, refreshes the list, fires onDeleted for the active chat, and returns focus', async () => {
    let current = [newest, older]
    vi.mocked(fetchConversations).mockImplementation(async () => current)
    vi.mocked(deleteConversation).mockImplementation(async (id) => {
      current = current.filter((conversation) => conversation.id !== id)
    })
    const onDeleted = vi.fn()
    const user = userEvent.setup()
    renderList({ activeConversationId: newest.id, onDeleted })

    await screen.findByText('Newest chat')
    const trigger = screen.getAllByRole('button', {
      name: 'Chat actions',
    })[0]
    await user.click(trigger)
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(deleteConversation).not.toHaveBeenCalled()
    expect(
      screen.getByText(
        '"Newest chat" and all of its messages will be permanently deleted. This cannot be undone.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(deleteConversation).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })

    await user.click(trigger)
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    await screen.findByRole('alertdialog')
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(deleteConversation).toHaveBeenCalledWith(newest.id)
    await waitFor(() => {
      expect(onDeleted).toHaveBeenCalledWith(newest.id)
      expect(toast.success).toHaveBeenCalledWith('Chat deleted.')
    })
    await waitFor(() => {
      expect(screen.queryByText('Newest chat')).not.toBeInTheDocument()
      expect(screen.getByText('Older chat')).toBeInTheDocument()
    })
    const pane = screen.getByRole('complementary', { name: 'Chats' })
    await waitFor(() => {
      expect(pane.contains(document.activeElement)).toBe(true)
    })
  })

  it('shows skeleton loading rows', async () => {
    vi.mocked(fetchConversations).mockImplementation(
      () => new Promise(() => {}),
    )
    renderList()

    expect(screen.getByText('Loading chats...')).toBeInTheDocument()
    expect(
      document.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThan(0)
  })

  it('shows the empty state with a New chat action', async () => {
    vi.mocked(fetchConversations).mockResolvedValue([])
    const onNewChat = vi.fn()
    const user = userEvent.setup()
    renderList({ onNewChat })

    expect(await screen.findByText('No conversations yet')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Start a new chat to ask about GeoWathiq data or request a task.',
      ),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'New chat' }))
    expect(onNewChat).toHaveBeenCalledTimes(1)
  })

  it('shows the error state with manual retry', async () => {
    vi.mocked(fetchConversations)
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce([newest])
    const user = userEvent.setup()
    renderList()

    expect(await screen.findByText('Could not load chats')).toBeInTheDocument()
    expect(
      screen.getByText('Something went wrong while loading your chats.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Newest chat')).toBeInTheDocument()
  })

  it('renders Arabic labels and RTL-safe logical classes', async () => {
    await i18n.changeLanguage('ar')
    const user = userEvent.setup()
    renderList({ activeConversationId: newest.id, dir: 'rtl' })

    expect(await screen.findByText('Newest chat')).toBeInTheDocument()
    const pane = screen.getByRole('complementary', { name: 'المحادثات' })
    expect(pane).toHaveClass('border-e')
    expect(screen.getByText('آخر تحديث 24/12/2026 13:00')).toBeInTheDocument()

    const triggers = screen.getAllByRole('button', {
      name: 'إجراءات المحادثة',
    })
    expect(triggers).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Chat actions' })).toBeNull()

    await user.click(triggers[0])
    expect(
      await screen.findByRole('menuitem', { name: 'إعادة تسمية' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'حذف' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBeNull()
  })
})
