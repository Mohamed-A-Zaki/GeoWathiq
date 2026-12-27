import { useRef, useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { useDeleteConversationMutation } from '../../api/assistant.hooks'
import type { AssistantConversationSummary } from '../../types/assistant.types'
import { DeleteConversationDialog } from './DeleteConversationDialog'

vi.mock('../../api/assistant.hooks', () => ({
  useDeleteConversationMutation: vi.fn(),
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
  onSuccess?: () => void
  onError?: (error: unknown) => void
}

function mockDelete(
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
        opts?.onSuccess?.()
      }
    })

  vi.mocked(useDeleteConversationMutation).mockReturnValue({
    mutate,
    isPending: options.isPending ?? false,
    error: options.error ?? null,
    reset: vi.fn(),
  } as unknown as ReturnType<typeof useDeleteConversationMutation>)

  return mutate
}

function Harness({
  onDeleted,
  onOpenChange,
}: {
  onDeleted?: (conversationId: string) => void
  onOpenChange?: (open: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <I18nextProvider i18n={i18n}>
      <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
        Open delete
      </button>
      <DeleteConversationDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          onOpenChange?.(next)
        }}
        conversation={conversation}
        onDeleted={onDeleted}
        returnFocusRef={triggerRef}
      />
    </I18nextProvider>
  )
}

async function openDialog() {
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'Open delete' }))
  const dialog = await screen.findByRole('alertdialog')
  return { user, dialog }
}

describe('DeleteConversationDialog', () => {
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
    mockDelete()
  })

  it('shows the permanent-deletion copy and focuses Cancel by default', async () => {
    await openDialog()

    expect(
      screen.getByRole('heading', { name: 'Delete chat?' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        '"Lighting assets in Riyadh" and all of its messages will be permanently deleted. This cannot be undone.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })

  it('calls the mutation only after confirmation, refreshes, fires onDeleted, and returns focus', async () => {
    const mutate = mockDelete()
    const onDeleted = vi.fn()
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onDeleted={onDeleted} onOpenChange={onOpenChange} />)

    const trigger = screen.getByRole('button', { name: 'Open delete' })
    await user.click(trigger)
    await screen.findByRole('alertdialog')
    expect(mutate).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(mutate).toHaveBeenCalledWith(
      { conversationId: conversation.id },
      expect.any(Object),
    )
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Chat deleted.')
    })
    expect(onDeleted).toHaveBeenCalledWith(conversation.id)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('cancel changes nothing and closes', async () => {
    const mutate = mockDelete()
    const onDeleted = vi.fn()
    const user = userEvent.setup()
    render(<Harness onDeleted={onDeleted} />)
    const trigger = screen.getByRole('button', { name: 'Open delete' })
    await user.click(trigger)
    await screen.findByRole('alertdialog')

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(mutate).not.toHaveBeenCalled()
    expect(onDeleted).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('Escape closes without sending a request', async () => {
    const mutate = mockDelete()
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open delete' })
    await user.click(trigger)
    await screen.findByRole('alertdialog')

    await user.keyboard('{Escape}')

    expect(mutate).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('shows the error and keeps the dialog open on failure', async () => {
    mockDelete({
      error: new ApiError('INTERNAL_ERROR', 'Server error', undefined, 500),
    })
    await openDialog()

    expect(
      screen.getByText('Could not delete the chat. Try again.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('shows a busy state and disables both actions while pending', async () => {
    mockDelete({ isPending: true })
    await openDialog()

    const confirm = screen.getByRole('button', { name: 'Delete' })
    expect(confirm).toBeDisabled()
    expect(confirm).toHaveAttribute('aria-busy', 'true')
    expect(confirm.querySelector('svg.animate-spin')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })

  it('renders Arabic labels and copy', async () => {
    await i18n.changeLanguage('ar')
    await openDialog()

    expect(
      screen.getByRole('heading', { name: 'حذف المحادثة؟' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /سيتم حذف "Lighting assets in Riyadh" وجميع رسائله نهائيًا/,
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'إلغاء' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'حذف' })).toBeInTheDocument()
  })
})
