import { useRef, useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { useRenameConversationMutation } from '../../api/assistant.hooks'
import type { AssistantConversationSummary } from '../../types/assistant.types'
import { RenameConversationDialog } from './RenameConversationDialog'

vi.mock('../../api/assistant.hooks', () => ({
  useRenameConversationMutation: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const conversation: AssistantConversationSummary = {
  id: 'conversation-1',
  title: 'Lighting assets in Riyadh',
  createdAt: '2026-12-24T08:00:00.000Z',
  updatedAt: '2026-12-24T08:05:00.000Z',
}

interface MutationOptions {
  onSuccess?: (updated: AssistantConversationSummary) => void
  onError?: (error: unknown) => void
}

function mockRename(
  options: {
    mutate?: ReturnType<typeof vi.fn>
    isPending?: boolean
    error?: unknown
  } = {},
) {
  const mutate =
    options.mutate ??
    vi.fn((_variables: unknown, opts?: MutationOptions) => {
      if (options.error) {
        opts?.onError?.(options.error)
      } else {
        opts?.onSuccess?.({ ...conversation, title: 'Updated title' })
      }
    })

  vi.mocked(useRenameConversationMutation).mockReturnValue({
    mutate,
    isPending: options.isPending ?? false,
    error: options.error ?? null,
    reset: vi.fn(),
  } as unknown as ReturnType<typeof useRenameConversationMutation>)

  return mutate
}

function Harness({
  onRenamed,
  onOpenChange,
}: {
  onRenamed?: (updated: AssistantConversationSummary) => void
  onOpenChange?: (open: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <I18nextProvider i18n={i18n}>
      <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
        Open rename
      </button>
      <RenameConversationDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          onOpenChange?.(next)
        }}
        conversation={conversation}
        onRenamed={onRenamed}
        returnFocusRef={triggerRef}
      />
    </I18nextProvider>
  )
}

async function openDialog() {
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'Open rename' }))
  const dialog = await screen.findByRole('dialog')
  return { user, dialog }
}

describe('RenameConversationDialog', () => {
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
    mockRename()
  })

  it('prefills the current title, shows the counter, saves a valid title, and returns focus', async () => {
    const mutate = mockRename()
    const onRenamed = vi.fn()
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onRenamed={onRenamed} onOpenChange={onOpenChange} />)

    const trigger = screen.getByRole('button', { name: 'Open rename' })
    await user.click(trigger)

    const input = await screen.findByLabelText(/Chat title/)
    expect(input).toHaveValue(conversation.title)
    expect(screen.getByText('25/100')).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, '  Updated title  ')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(mutate).toHaveBeenCalledWith(
      { conversationId: conversation.id, title: 'Updated title' },
      expect.any(Object),
    )
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Chat renamed.')
    })
    expect(onRenamed).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Updated title' }),
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('accepts 1 and 100 characters', async () => {
    const mutate = mockRename()
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open rename' })

    await user.click(trigger)
    let input = await screen.findByLabelText(/Chat title/)
    await user.clear(input)
    await user.type(input, 'a')
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(mutate).toHaveBeenLastCalledWith(
      { conversationId: conversation.id, title: 'a' },
      expect.any(Object),
    )
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    await user.click(trigger)
    input = await screen.findByLabelText(/Chat title/)
    await user.clear(input)
    await user.type(input, 'a'.repeat(100))
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(mutate).toHaveBeenLastCalledWith(
      { conversationId: conversation.id, title: 'a'.repeat(100) },
      expect.any(Object),
    )
  })

  it('rejects empty, whitespace-only, and 101-character titles without calling the server', async () => {
    const mutate = mockRename()
    const { user } = await openDialog()
    const input = screen.getByLabelText(/Chat title/)
    const save = screen.getByRole('button', { name: 'Save' })

    await user.clear(input)
    expect(screen.getByText('Enter a title for the chat.')).toBeInTheDocument()
    expect(save).toBeDisabled()

    await user.type(input, '   ')
    expect(screen.getByText('Enter a title for the chat.')).toBeInTheDocument()
    expect(save).toBeDisabled()

    await user.clear(input)
    await user.type(input, 'a'.repeat(101))
    expect(
      screen.getByText('The title must be 100 characters or fewer.'),
    ).toBeInTheDocument()
    expect(screen.getByText('101/100')).toBeInTheDocument()
    expect(save).toBeDisabled()

    await user.click(save)
    expect(mutate).not.toHaveBeenCalled()
  })

  it('shows the server error and keeps the dialog open', async () => {
    mockRename({
      error: new ApiError('INTERNAL_ERROR', 'Server error', undefined, 500),
    })
    await openDialog()

    expect(
      screen.getByText('Could not rename the chat. Try again.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('shows a busy state and disables actions while pending', async () => {
    mockRename({ isPending: true })
    await openDialog()

    const save = screen.getByRole('button', { name: 'Save' })
    expect(save).toBeDisabled()
    expect(save).toHaveAttribute('aria-busy', 'true')
    expect(save.querySelector('svg.animate-spin')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(screen.getByLabelText(/Chat title/)).toBeDisabled()
  })

  it('closes on Escape and returns focus to the opener', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open rename' })
    await user.click(trigger)
    await screen.findByRole('dialog')

    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('renders Arabic labels and validation copy', async () => {
    await i18n.changeLanguage('ar')
    const { user } = await openDialog()

    expect(
      screen.getByRole('heading', { name: 'إعادة تسمية المحادثة' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/عنوان المحادثة/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'حفظ' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'إلغاء' })).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/عنوان المحادثة/))
    expect(screen.getByText('أدخل عنوانًا للمحادثة.')).toBeInTheDocument()
  })
})
