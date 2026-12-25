import { useState } from 'react'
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
import {
  ConversationListSheet,
  ConversationListSheetTrigger,
} from './ConversationListSheet'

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

interface HarnessProps {
  activeConversationId?: string | null
  onSelect?: (conversationId: string) => void
  onDeleted?: (conversationId: string) => void
  onNewChat?: () => void
  dir?: 'ltr' | 'rtl'
}

function Harness({
  activeConversationId = null,
  onSelect = vi.fn(),
  onDeleted,
  onNewChat,
  dir = 'ltr',
}: HarnessProps) {
  const [open, setOpen] = useState(false)
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return (
    <I18nextProvider i18n={i18n}>
      <Direction.DirectionProvider dir={dir}>
        <QueryClientProvider client={queryClient}>
          <ConversationListSheetTrigger onClick={() => setOpen(true)} />
          <main>
            <button type="button">Main thread action</button>
          </main>
          <ConversationListSheet
            open={open}
            onOpenChange={setOpen}
            activeConversationId={activeConversationId}
            onSelect={onSelect}
            onDeleted={onDeleted}
            onNewChat={onNewChat}
          />
        </QueryClientProvider>
      </Direction.DirectionProvider>
    </I18nextProvider>
  )
}

describe('ConversationListSheet', () => {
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

  it('opens from the accessible trigger, shows the shared list, closes, and returns focus', async () => {
    const user = userEvent.setup()
    render(<Harness activeConversationId={newest.id} />)

    const trigger = screen.getByRole('button', { name: 'Chats' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    expect(trigger).toHaveAttribute('title', 'Chats')

    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', { name: 'Chats' })
    expect(await within(dialog).findByText('Newest chat')).toBeInTheDocument()
    expect(within(dialog).getByText('Older chat')).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: /Newest chat/ }),
    ).toHaveAttribute('aria-current', 'true')

    await user.click(
      within(dialog).getByRole('button', { name: 'Close chats' }),
    )

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })

    const mainAction = screen.getByRole('button', {
      name: 'Main thread action',
    })
    await user.click(mainAction)
    expect(mainAction).toBeInTheDocument()
  })

  it('closes on Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const trigger = screen.getByRole('button', { name: 'Chats' })
    await user.click(trigger)
    await screen.findByRole('dialog', { name: 'Chats' })

    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('traps focus inside the sheet while open', async () => {
    const user = userEvent.setup()
    render(<Harness activeConversationId={newest.id} />)

    await user.click(screen.getByRole('button', { name: 'Chats' }))
    const dialog = await screen.findByRole('dialog', { name: 'Chats' })
    await within(dialog).findByText('Newest chat')

    for (let index = 0; index < 12; index += 1) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
  })

  it('selects a conversation, calls onSelect, and closes the sheet', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<Harness onSelect={onSelect} />)

    const trigger = screen.getByRole('button', { name: 'Chats' })
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', { name: 'Chats' })
    await user.click(
      await within(dialog).findByRole('button', { name: /Older chat/ }),
    )

    expect(onSelect).toHaveBeenCalledWith(older.id)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('starts a new chat from the sheet header and closes the sheet', async () => {
    const onNewChat = vi.fn()
    const user = userEvent.setup()
    render(<Harness onNewChat={onNewChat} />)

    const trigger = screen.getByRole('button', { name: 'Chats' })
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', { name: 'Chats' })
    await user.click(
      await within(dialog).findByRole('button', { name: 'New chat' }),
    )

    expect(onNewChat).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('offers the same Rename and Delete actions inside the sheet', async () => {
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
    vi.mocked(deleteConversation).mockImplementation(async (id) => {
      current = current.filter((conversation) => conversation.id !== id)
    })
    const onDeleted = vi.fn()
    const user = userEvent.setup()
    render(<Harness activeConversationId={newest.id} onDeleted={onDeleted} />)

    await user.click(screen.getByRole('button', { name: 'Chats' }))
    const dialog = await screen.findByRole('dialog', { name: 'Chats' })
    await within(dialog).findByText('Newest chat')

    const triggers = within(dialog).getAllByRole('button', {
      name: 'Chat actions',
    })
    await user.click(triggers[0])
    expect(
      await screen.findByRole('menuitem', { name: 'Rename' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: 'Rename' }))

    const input = await screen.findByLabelText(/Chat title/)
    await user.clear(input)
    await user.type(input, 'Renamed in sheet')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Chat renamed.')
    })
    expect(
      await within(dialog).findByText('Renamed in sheet'),
    ).toBeInTheDocument()

    const updatedTriggers = within(dialog).getAllByRole('button', {
      name: 'Chat actions',
    })
    await user.click(updatedTriggers[0])
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(onDeleted).toHaveBeenCalledWith(newest.id)
      expect(toast.success).toHaveBeenCalledWith('Chat deleted.')
    })
    await waitFor(() => {
      expect(within(dialog).queryByText('Renamed in sheet')).toBeNull()
      expect(within(dialog).getByText('Older chat')).toBeInTheDocument()
    })
  })

  it('opens from the inline-start edge: left in English LTR and right in Arabic RTL', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<Harness dir="ltr" />)

    await user.click(screen.getByRole('button', { name: 'Chats' }))
    const englishDialog = await screen.findByRole('dialog', { name: 'Chats' })
    expect(englishDialog).toHaveClass('left-0')
    expect(englishDialog).not.toHaveClass('right-0')
    unmount()

    await i18n.changeLanguage('ar')
    render(<Harness dir="rtl" onNewChat={vi.fn()} />)

    const trigger = screen.getByRole('button', { name: 'المحادثات' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await user.click(trigger)
    const arabicDialog = await screen.findByRole('dialog', {
      name: 'المحادثات',
    })
    expect(arabicDialog).toHaveClass('right-0')
    expect(arabicDialog).not.toHaveClass('left-0')
    expect(
      within(arabicDialog).getByRole('button', { name: 'إغلاق المحادثات' }),
    ).toBeInTheDocument()
    expect(
      await within(arabicDialog).findByText('Newest chat'),
    ).toBeInTheDocument()
    expect(
      within(arabicDialog).getByRole('button', { name: 'محادثة جديدة' }),
    ).toBeInTheDocument()
  })
})
