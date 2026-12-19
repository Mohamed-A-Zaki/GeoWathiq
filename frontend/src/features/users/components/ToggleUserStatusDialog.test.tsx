import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { useUpdateUser } from '../api/useUpdateUser'
import type { User } from '../types'
import { ToggleUserStatusDialog } from './ToggleUserStatusDialog'

vi.mock('../api/useUpdateUser', () => ({
  useUpdateUser: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const ACTIVE: User = {
  id: '22222222-2222-2222-2222-222222222222',
  name: 'Viewer One',
  username: 'viewer.one',
  role: 'viewer',
  status: 'active',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

const INACTIVE: User = {
  ...ACTIVE,
  id: '33333333-3333-3333-3333-333333333333',
  name: 'Viewer Two',
  username: 'viewer.two',
  status: 'inactive',
}

interface MutationOptions {
  onSuccess?: () => void
  onError?: (error: unknown) => void
}

function mockUpdateUser(
  overrides: {
    mutate?: ReturnType<typeof vi.fn>
    isPending?: boolean
    error?: unknown
  } = {},
) {
  const mutate =
    overrides.mutate ??
    vi.fn((_variables: unknown, options?: MutationOptions) => {
      options?.onSuccess?.()
    })

  vi.mocked(useUpdateUser).mockReturnValue({
    mutate,
    isPending: overrides.isPending ?? false,
    error: overrides.error ?? null,
  } as unknown as ReturnType<typeof useUpdateUser>)

  return mutate
}

function Harness({
  user,
  onOpenChange,
}: {
  user: User
  onOpenChange?: (open: boolean) => void
}) {
  const [open, setOpen] = useState(true)

  return (
    <ToggleUserStatusDialog
      open={open}
      user={user}
      onOpenChange={(next) => {
        onOpenChange?.(next)
        setOpen(next)
      }}
    />
  )
}

function renderDialog(user: User = ACTIVE, onOpenChange = vi.fn()) {
  const view = render(
    <I18nextProvider i18n={i18n}>
      <Harness user={user} onOpenChange={onOpenChange} />
    </I18nextProvider>,
  )

  return { ...view, onOpenChange }
}

describe('ToggleUserStatusDialog', () => {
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
    mockUpdateUser()
    await i18n.changeLanguage('en')
  })

  it('shows the disable title, consequence, and destructive confirm for an active account without mutating', () => {
    const mutate = mockUpdateUser()
    renderDialog(ACTIVE)

    const dialog = screen.getByRole('alertdialog')
    expect(
      within(dialog).getByRole('heading', { name: 'Disable account?' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'Disabling Viewer One blocks sign-in immediately and revokes all of their current sessions.',
      ),
    ).toBeInTheDocument()

    const confirm = within(dialog).getByRole('button', {
      name: 'Disable account',
    })
    expect(confirm).toHaveAttribute('data-variant', 'destructive')
    expect(confirm).toBeEnabled()
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeEnabled()
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeEnabled()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('shows the Arabic disable title, body, and confirm labels', async () => {
    await i18n.changeLanguage('ar')
    mockUpdateUser()
    renderDialog(ACTIVE)

    const dialog = screen.getByRole('alertdialog')
    expect(
      within(dialog).getByRole('heading', { name: 'تعطيل الحساب؟' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'تعطيل Viewer One يمنعه من تسجيل الدخول فورًا وينهي جميع جلساته الحالية.',
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'تعطيل الحساب' }),
    ).toHaveAttribute('data-variant', 'destructive')
    expect(
      within(dialog).getByRole('button', { name: 'إلغاء' }),
    ).toBeInTheDocument()
  })

  it('confirms disabling with an inactive status, shows the success toast, and closes', async () => {
    const user = userEvent.setup()
    const mutate = mockUpdateUser()
    const { onOpenChange } = renderDialog(ACTIVE)

    await user.click(screen.getByRole('button', { name: 'Disable account' }))

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1)
    })
    expect(mutate.mock.calls[0][0]).toEqual({
      id: ACTIVE.id,
      status: 'inactive',
    })
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Account updated.')
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('closes without mutating from cancel, close, or Escape', async () => {
    const user = userEvent.setup()
    const mutate = mockUpdateUser()
    const first = renderDialog(ACTIVE)
    const cancel = screen.getByRole('button', { name: 'Cancel' })

    await user.click(cancel)
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(first.onOpenChange).toHaveBeenCalledWith(false)
    expect(mutate).not.toHaveBeenCalled()
    first.unmount()

    const second = renderDialog(ACTIVE)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(second.onOpenChange).toHaveBeenCalledWith(false)
    expect(mutate).not.toHaveBeenCalled()
    second.unmount()

    const third = renderDialog(ACTIVE)
    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(third.onOpenChange).toHaveBeenCalledWith(false)
    expect(mutate).not.toHaveBeenCalled()
  })

  it('shows the enable title, consequence, and primary confirm for an inactive account', async () => {
    const user = userEvent.setup()
    const mutate = mockUpdateUser()
    renderDialog(INACTIVE)

    const dialog = screen.getByRole('alertdialog')
    expect(
      within(dialog).getByRole('heading', { name: 'Enable account?' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'Enabling Viewer Two allows them to sign in again.',
      ),
    ).toBeInTheDocument()

    const confirm = within(dialog).getByRole('button', {
      name: 'Enable account',
    })
    expect(confirm).toHaveAttribute('data-variant', 'default')
    expect(confirm).not.toHaveAttribute('data-variant', 'destructive')

    await user.click(confirm)

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1)
    })
    expect(mutate.mock.calls[0][0]).toEqual({
      id: INACTIVE.id,
      status: 'active',
    })
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Account updated.')
    })
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('disables cancel, close, and confirm with a spinner while pending', async () => {
    const user = userEvent.setup()
    const mutate = mockUpdateUser({ isPending: true })
    renderDialog(ACTIVE)

    const dialog = screen.getByRole('alertdialog')
    const confirm = within(dialog).getByRole('button', {
      name: 'Disable account',
    })
    expect(confirm).toBeDisabled()
    expect(confirm).toHaveAttribute('aria-busy', 'true')
    expect(confirm.querySelector('.animate-spin')).not.toBeNull()
    expect(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    ).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeDisabled()

    await user.click(confirm)
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await user.click(within(dialog).getByRole('button', { name: 'Close' }))
    await user.keyboard('{Escape}')

    expect(mutate).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('shows the mapped localized error toast and keeps the dialog open on failure', async () => {
    const user = userEvent.setup()
    const error = new ApiError(
      'LAST_ACTIVE_ADMIN',
      'At least one active System Admin must remain',
      undefined,
      409,
    )
    const mutate = mockUpdateUser({
      error,
      mutate: vi.fn((_variables: unknown, options?: MutationOptions) => {
        options?.onError?.(error)
      }),
    })
    const { onOpenChange } = renderDialog(ACTIVE)

    await user.click(screen.getByRole('button', { name: 'Disable account' }))

    expect(mutate).toHaveBeenCalledTimes(1)
    expect(toast.error).toHaveBeenCalledWith(
      'At least one active System Admin must remain.',
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Disable account?' }),
    ).toBeInTheDocument()
  })
})
