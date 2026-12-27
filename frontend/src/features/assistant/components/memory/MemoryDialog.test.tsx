import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import {
  cancelPendingAction,
  clearMemory,
  confirmPendingAction,
  deleteConversation,
  fetchConversation,
  fetchConversationMessages,
  fetchConversations,
  fetchMemory,
  renameConversation,
} from '../../api/assistant.api'
import type { AssistantMemory } from '../../types/assistant.types'
import { MemoryButton } from './MemoryButton'
import { MemoryDialog } from './MemoryDialog'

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

const USER_A = {
  id: '0192f0c4-0000-7000-8000-000000000401',
  name: 'User A',
  username: 'user.a',
  role: 'viewer' as const,
  status: 'active' as const,
}

const USER_B = {
  id: '0192f0c4-0000-7000-8000-000000000402',
  name: 'User B',
  username: 'user.b',
  role: 'system_admin' as const,
  status: 'active' as const,
}

const memory: AssistantMemory = {
  summary: 'Prefers concise replies.\nWorks on Riyadh lighting assets.',
  updatedAt: '2026-12-24T08:10:00.000Z',
}

const EMPTY_MEMORY: AssistantMemory = {
  summary: '',
  updatedAt: null,
}

const MEMORY_KEYS = [
  'button',
  'title',
  'description',
  'loading',
  'emptyTitle',
  'emptyDescription',
  'close',
  'clear',
  'clearConfirmTitle',
  'clearConfirmDescription',
  'clearConfirm',
  'clearCancel',
  'clearBusy',
  'clearSuccessToast',
  'clearError',
  'loadError',
  'retry',
  'unavailable',
] as const

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

interface HarnessProps {
  initialOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

function Harness({ initialOpen = false, onOpenChange }: HarnessProps) {
  const [open, setOpen] = useState(initialOpen)

  return (
    <div>
      <MemoryButton onClick={() => setOpen(true)} />
      <MemoryDialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next)
          setOpen(next)
        }}
      />
    </div>
  )
}

function renderHarness(
  options: {
    queryClient?: QueryClient
    initialOpen?: boolean
    onOpenChange?: (open: boolean) => void
  } = {},
) {
  const queryClient = options.queryClient ?? createQueryClient()

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </I18nextProvider>
    )
  }

  return {
    queryClient,
    ...render(
      <Wrapper>
        <Harness
          initialOpen={options.initialOpen}
          onOpenChange={options.onOpenChange}
        />
      </Wrapper>,
    ),
  }
}

async function findSummary(expected: string) {
  const region = await screen.findByRole('region', {
    name: 'Assistant memory',
  })
  await waitFor(() => expect(region.textContent).toBe(expected))
  return region
}

function getFooter(dialog: HTMLElement) {
  return within(
    dialog.querySelector('[data-slot="dialog-footer"]') as HTMLElement,
  )
}

async function openWithMemory(
  user: ReturnType<typeof userEvent.setup>,
  values: AssistantMemory = memory,
) {
  vi.mocked(fetchMemory).mockResolvedValue(values)
  const rendered = renderHarness()
  await user.click(screen.getByRole('button', { name: 'Memory' }))
  await screen.findByRole('dialog', { name: 'Assistant memory' })
  if (values.summary.trim()) {
    await findSummary(values.summary)
  }
  return rendered
}

describe('assistant memory dialog', () => {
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
    useSessionStore.setState({ user: USER_A, status: 'authenticated' })
    await i18n.changeLanguage('en')
  })

  it('is closed by default and opens from the secondary Memory header button', async () => {
    const user = userEvent.setup()
    const pending = deferred<AssistantMemory>()
    vi.mocked(fetchMemory).mockReturnValue(pending.promise)

    renderHarness()

    const trigger = screen.getByRole('button', { name: 'Memory' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    expect(trigger.className).toContain('var(--button-secondary-border)')
    expect(trigger.querySelector('svg')).not.toBeNull()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(trigger)

    const dialog = await screen.findByRole('dialog', {
      name: 'Assistant memory',
    })
    expect(dialog).toHaveAccessibleDescription(
      'Memory is shared across your chats and is visible only to you.',
    )
    expect(dialog).toHaveClass(
      'max-w-[var(--assistant-memory-dialog-max-width)]',
    )
    expect(screen.getByRole('status')).toHaveTextContent('Loading memory...')

    await act(async () => {
      pending.resolve(memory)
    })

    const summary = await screen.findByRole('region', {
      name: 'Assistant memory',
    })
    expect(summary.textContent).toBe(memory.summary)
    expect(summary).toHaveAttribute('tabindex', '0')
    expect(summary.className).toContain('overflow-y-auto')
    expect(summary.className).toContain(
      'max-h-[var(--assistant-summary-max-height)]',
    )
  })

  it('renders special characters and line breaks as escaped scrollable text', async () => {
    const user = userEvent.setup()
    const summary =
      'Line one <script>window.__xss = true</script>\n<b>bold literal</b> & "quoted"\nLine three'
    await openWithMemory(user, { summary, updatedAt: memory.updatedAt })

    const region = await screen.findByRole('region', {
      name: 'Assistant memory',
    })
    expect(region.textContent).toBe(summary)
    expect(region.textContent).toContain('\n<b>bold literal</b> & "quoted"\n')
    expect(region.querySelector('script')).toBeNull()
    expect(region.querySelector('b')).toBeNull()
    expect(region.className).toContain('whitespace-pre-wrap')
    expect(region.className).toContain('break-words')
    expect(region.className).toContain('overflow-y-auto')
  })

  it('shows the localized empty state and disables clearing when nothing is remembered', async () => {
    const user = userEvent.setup()
    await openWithMemory(user, EMPTY_MEMORY)

    expect(
      await screen.findByText('Nothing remembered yet'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'When you ask the assistant to remember something, it appears here.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Assistant memory' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear memory' })).toBeDisabled()
  })

  it('shows a localized loading error with manual retry and never exposes raw backend details', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchMemory)
      .mockRejectedValueOnce(
        new ApiError('HTTP_500', 'RAW_INTERNAL_DETAILS_LEAK'),
      )
      .mockResolvedValueOnce(memory)

    renderHarness()
    await user.click(screen.getByRole('button', { name: 'Memory' }))

    const dialog = await screen.findByRole('dialog', {
      name: 'Assistant memory',
    })
    expect(
      await within(dialog).findByText('Could not load memory. Try again.'),
    ).toBeInTheDocument()
    expect(dialog).not.toHaveTextContent('RAW_INTERNAL_DETAILS_LEAK')
    expect(screen.queryByText('Nothing remembered yet')).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Retry' }))

    await findSummary(memory.summary)
    expect(fetchMemory).toHaveBeenCalledTimes(2)
  })

  it('shows the assistant unavailable message instead of a misleading empty state and retries manually', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchMemory)
      .mockRejectedValueOnce(
        new ApiError('ASSISTANT_UNAVAILABLE', 'RAW_UNAVAILABLE_DETAIL'),
      )
      .mockResolvedValueOnce(memory)

    renderHarness()
    await user.click(screen.getByRole('button', { name: 'Memory' }))

    const dialog = await screen.findByRole('dialog', {
      name: 'Assistant memory',
    })
    expect(
      await within(dialog).findByText(
        'Assistant memory is unavailable right now. Try again later.',
      ),
    ).toBeInTheDocument()
    expect(dialog).not.toHaveTextContent('RAW_UNAVAILABLE_DETAIL')
    expect(screen.queryByText('Nothing remembered yet')).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Retry' }))
    await findSummary(memory.summary)
  })

  it('asks for confirmation, defaults focus to Cancel, and sends no request on cancel or Escape', async () => {
    const user = userEvent.setup()
    await openWithMemory(user)

    const clearButton = screen.getByRole('button', { name: 'Clear memory' })
    await user.click(clearButton)

    const confirm = await screen.findByRole('alertdialog', {
      name: 'Clear assistant memory?',
    })
    expect(confirm).toHaveAccessibleDescription(
      'Clearing memory affects future assistant replies. Your saved chats and messages stay available.',
    )
    const cancel = within(confirm).getByRole('button', { name: 'Cancel' })
    await waitFor(() => expect(cancel).toHaveFocus())

    await user.click(cancel)
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(clearMemory).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'Assistant memory' }).textContent,
    ).toBe(memory.summary)
    await waitFor(() => expect(clearButton).toHaveFocus())

    await user.click(clearButton)
    await screen.findByRole('alertdialog')
    await user.keyboard('{Escape}')

    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(clearMemory).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await waitFor(() => expect(clearButton).toHaveFocus())

    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(clearMemory).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Memory' })).toHaveFocus(),
    )
  })

  it('traps focus inside the confirmation and closes only the topmost dialog on Escape', async () => {
    const user = userEvent.setup()
    await openWithMemory(user)

    await user.click(screen.getByRole('button', { name: 'Clear memory' }))
    const confirm = await screen.findByRole('alertdialog')
    const cancel = within(confirm).getByRole('button', { name: 'Cancel' })
    const confirmAction = within(confirm).getByRole('button', {
      name: 'Clear memory',
    })

    await waitFor(() => expect(cancel).toHaveFocus())
    await user.tab()
    expect(confirmAction).toHaveFocus()
    await user.tab()
    expect(cancel).toHaveFocus()
    await user.tab({ shift: true })
    expect(confirmAction).toHaveFocus()

    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'Assistant memory' }).textContent,
    ).toBe(memory.summary)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Clear memory' }),
      ).toHaveFocus(),
    )
  })

  it('clears once on double-click with a busy state, shows a success toast, and shows the empty state', async () => {
    const user = userEvent.setup()
    const clearPending = deferred<AssistantMemory>()
    vi.mocked(fetchMemory)
      .mockResolvedValueOnce(memory)
      .mockResolvedValue(EMPTY_MEMORY)
    vi.mocked(clearMemory).mockReturnValue(clearPending.promise)

    renderHarness()
    await user.click(screen.getByRole('button', { name: 'Memory' }))
    await findSummary(memory.summary)
    await user.click(screen.getByRole('button', { name: 'Clear memory' }))

    const confirm = await screen.findByRole('alertdialog')
    const confirmAction = within(confirm).getByRole('button', {
      name: 'Clear memory',
    })
    const cancel = within(confirm).getByRole('button', { name: 'Cancel' })

    await user.dblClick(confirmAction)

    expect(clearMemory).toHaveBeenCalledTimes(1)
    const busyAction = await within(confirm).findByRole('button', {
      name: 'Clearing memory...',
    })
    expect(busyAction).toBeDisabled()
    expect(busyAction).toHaveAttribute('aria-busy', 'true')
    expect(cancel).toBeDisabled()

    await user.click(busyAction)
    expect(clearMemory).toHaveBeenCalledTimes(1)

    await act(async () => {
      clearPending.resolve(EMPTY_MEMORY)
    })

    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(toast.success).toHaveBeenCalledWith('Assistant memory cleared.')
    expect(
      await screen.findByText('Nothing remembered yet'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Assistant memory' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear memory' })).toBeDisabled()
    expect(deleteConversation).not.toHaveBeenCalled()
    expect(renameConversation).not.toHaveBeenCalled()
    expect(confirmPendingAction).not.toHaveBeenCalled()
    expect(cancelPendingAction).not.toHaveBeenCalled()
    expect(fetchConversations).not.toHaveBeenCalled()
    expect(fetchConversation).not.toHaveBeenCalled()
    expect(fetchConversationMessages).not.toHaveBeenCalled()
  })

  it('shows a localized clear failure while keeping the summary and never claims memory was cleared', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchMemory).mockResolvedValue(memory)
    vi.mocked(clearMemory)
      .mockRejectedValueOnce(
        new ApiError('INTERNAL_ERROR', 'RAW_CLEAR_FAILURE_SECRET'),
      )
      .mockResolvedValueOnce(EMPTY_MEMORY)

    renderHarness()
    await user.click(screen.getByRole('button', { name: 'Memory' }))
    await findSummary(memory.summary)
    await user.click(screen.getByRole('button', { name: 'Clear memory' }))
    const confirm = await screen.findByRole('alertdialog')
    await user.click(
      within(confirm).getByRole('button', { name: 'Clear memory' }),
    )

    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    const dialog = screen.getByRole('dialog')
    expect(
      await within(dialog).findByText(
        'Could not clear memory. Nothing was removed; try again.',
      ),
    ).toBeInTheDocument()
    expect(dialog.textContent).toContain(memory.summary)
    expect(dialog).not.toHaveTextContent('RAW_CLEAR_FAILURE_SECRET')
    expect(dialog).not.toHaveTextContent('Nothing remembered yet')
    expect(toast.success).not.toHaveBeenCalled()
    expect(clearMemory).toHaveBeenCalledTimes(1)

    await user.click(within(dialog).getByRole('button', { name: 'Retry' }))

    expect(clearMemory).toHaveBeenCalledTimes(2)
    expect(
      await within(dialog).findByText('Nothing remembered yet'),
    ).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith('Assistant memory cleared.')
  })

  it('maps an unavailable clear failure to the localized unavailable message', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchMemory).mockResolvedValue(memory)
    vi.mocked(clearMemory).mockRejectedValue(
      new ApiError('ASSISTANT_UNAVAILABLE', 'RAW_UNAVAILABLE_CLEAR'),
    )

    renderHarness()
    await user.click(screen.getByRole('button', { name: 'Memory' }))
    await findSummary(memory.summary)
    await user.click(screen.getByRole('button', { name: 'Clear memory' }))
    const confirm = await screen.findByRole('alertdialog')
    await user.click(
      within(confirm).getByRole('button', { name: 'Clear memory' }),
    )

    const dialog = screen.getByRole('dialog')
    expect(
      await within(dialog).findByText(
        'Assistant memory is unavailable right now. Try again later.',
      ),
    ).toBeInTheDocument()
    expect(dialog.textContent).toContain(memory.summary)
    expect(dialog).not.toHaveTextContent('RAW_UNAVAILABLE_CLEAR')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('does not flash a previous user cached summary after account switch', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchMemory).mockResolvedValueOnce(memory)
    const { queryClient } = renderHarness()

    await user.click(screen.getByRole('button', { name: 'Memory' }))
    await findSummary(memory.summary)
    const dialog = await screen.findByRole('dialog', {
      name: 'Assistant memory',
    })
    await user.click(getFooter(dialog).getByRole('button', { name: 'Close' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )

    // Sign-out clears the query cache (useSignOut) and switches the session.
    queryClient.clear()
    useSessionStore.setState({ user: USER_B, status: 'authenticated' })
    const userBPending = deferred<AssistantMemory>()
    vi.mocked(fetchMemory).mockReturnValueOnce(userBPending.promise)

    await user.click(screen.getByRole('button', { name: 'Memory' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Loading memory...',
    )
    expect(
      screen.queryByRole('region', { name: 'Assistant memory' }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('Loading memory...')).toBeInTheDocument()

    await act(async () => {
      userBPending.resolve({
        summary: 'User B remembers maintenance schedules.',
        updatedAt: '2026-12-25T09:00:00.000Z',
      })
    })

    expect(
      await screen.findByText('User B remembers maintenance schedules.'),
    ).toBeInTheDocument()
    const userBSummary = screen.getByRole('region', {
      name: 'Assistant memory',
    })
    expect(userBSummary.textContent).toBe(
      'User B remembers maintenance schedules.',
    )
    expect(userBSummary.textContent).not.toBe(memory.summary)
    expect(fetchMemory).toHaveBeenCalledTimes(2)
  })

  it('uses localized English and Arabic labels with accessible names', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchMemory).mockResolvedValue(EMPTY_MEMORY)

    const { unmount } = renderHarness()
    await user.click(screen.getByRole('button', { name: 'Memory' }))
    let dialog = await screen.findByRole('dialog', {
      name: 'Assistant memory',
    })
    expect(
      getFooter(dialog).getByRole('button', { name: 'Close' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Clear memory' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('Nothing remembered yet'),
    ).toBeInTheDocument()
    unmount()

    await act(async () => {
      await i18n.changeLanguage('ar')
    })

    renderHarness()
    const memoryButton = screen.getByRole('button', { name: 'الذاكرة' })
    await user.click(memoryButton)
    dialog = await screen.findByRole('dialog', { name: 'ذاكرة المساعد' })
    expect(
      getFooter(dialog).getByRole('button', { name: 'إغلاق' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'مسح الذاكرة' }),
    ).toBeInTheDocument()
    expect(
      await within(dialog).findByText('لا شيء محفوظ بعد'),
    ).toBeInTheDocument()
  })

  it('has every memory i18n key in both Arabic and English', async () => {
    for (const language of ['ar', 'en'] as const) {
      await i18n.changeLanguage(language)
      for (const key of MEMORY_KEYS) {
        const fullKey = `memory.${key}`
        expect(i18n.exists(fullKey, { ns: 'assistant' })).toBe(true)
        const value = i18n.t(fullKey, { ns: 'assistant' })
        expect(value.trim().length).toBeGreaterThan(0)
        expect(value).not.toBe(fullKey)
      }
    }
  })
})
