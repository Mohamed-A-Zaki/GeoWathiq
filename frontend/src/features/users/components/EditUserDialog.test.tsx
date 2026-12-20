import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { useUpdateUser } from '../api/useUpdateUser'
import type { User } from '../types'
import { EditUserDialog } from './EditUserDialog'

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

const ADMIN = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Admin User',
  username: 'admin',
  role: 'system_admin',
  status: 'active',
} as const

const TARGET: User = {
  id: '22222222-2222-2222-2222-222222222222',
  name: 'Viewer One',
  username: 'viewer.one',
  role: 'viewer',
  status: 'active',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

const SELF: User = {
  ...ADMIN,
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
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
    <EditUserDialog
      open={open}
      user={user}
      onOpenChange={(next) => {
        onOpenChange?.(next)
        setOpen(next)
      }}
    />
  )
}

function renderDialog(user: User = TARGET, onOpenChange = vi.fn()) {
  const view = render(
    <I18nextProvider i18n={i18n}>
      <Harness user={user} onOpenChange={onOpenChange} />
    </I18nextProvider>,
  )

  return { ...view, onOpenChange }
}

describe('EditUserDialog', () => {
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
    useSessionStore.setState({ user: ADMIN, status: 'authenticated' })
    await i18n.changeLanguage('en')
  })

  it('shows no password input and submits a password-free PATCH payload', async () => {
    const user = userEvent.setup()
    const mutate = mockUpdateUser()
    const { container, onOpenChange } = renderDialog()

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveClass(
      'max-w-[var(--dialog-max-width)]',
      'shadow-[var(--dialog-shadow)]',
    )
    expect(container.querySelector('input[type="password"]')).toBeNull()
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument()
    expect(
      screen.getByText(
        'Editing account data never asks for or changes the password.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'You cannot disable your own account or change your own role.',
      ),
    ).not.toBeInTheDocument()
    expect(screen.getByText('1–100 characters')).toBeInTheDocument()
    expect(
      screen.getByText('3–50 characters: A-Z a-z 0-9 . _ -'),
    ).toBeInTheDocument()
    expect(screen.getByText('10/100')).toBeInTheDocument()
    expect(screen.getByText('10/50')).toBeInTheDocument()
    expect(within(dialog).getByText('Role').closest('div')).toHaveClass('mb-0')
    expect(
      dialog.querySelector('input[dir], textarea[dir], select[dir]'),
    ).toBeNull()
    expect(screen.getByLabelText(/^Full name/)).toHaveValue(TARGET.name)
    expect(screen.getByLabelText(/^Username/)).toHaveValue(TARGET.username)

    const nameInput = screen.getByLabelText(/^Full name/)
    await user.clear(nameInput)
    await user.type(nameInput, '  Updated Name  ')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1)
    })
    const payload = mutate.mock.calls[0][0] as Record<string, unknown>
    expect(payload).toEqual({
      id: TARGET.id,
      name: 'Updated Name',
      username: 'viewer.one',
      role: 'viewer',
      status: 'active',
    })
    expect(Object.keys(payload).sort()).toEqual([
      'id',
      'name',
      'role',
      'status',
      'username',
    ])
    expect(payload).not.toHaveProperty('password')
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Account updated.')
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('sends updated role and status values in the PATCH body', async () => {
    const user = userEvent.setup()
    const mutate = mockUpdateUser()
    renderDialog()

    await user.click(screen.getByRole('combobox', { name: /^Role/ }))
    await user.click(
      await screen.findByRole('option', { name: 'System Admin' }),
    )
    await user.click(screen.getByRole('combobox', { name: /^Status/ }))
    await user.click(await screen.findByRole('option', { name: 'Inactive' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1)
    })
    expect(mutate.mock.calls[0][0]).toEqual({
      id: TARGET.id,
      name: TARGET.name,
      username: TARGET.username,
      role: 'system_admin',
      status: 'inactive',
    })
  })

  it('blocks invalid edits with localized messages and focuses the first invalid field', async () => {
    const user = userEvent.setup()
    const mutate = mockUpdateUser()
    renderDialog()

    const nameInput = screen.getByLabelText(/^Full name/)
    const usernameInput = screen.getByLabelText(/^Username/)
    await user.clear(nameInput)
    await user.type(nameInput, '   ')
    await user.clear(usernameInput)
    await user.type(usernameInput, 'ab')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText('Full name is required.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Username must be 3–50 characters.'),
    ).toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(nameInput).toHaveFocus()
    })
  })

  it('disables self role and status controls but still shows server-enforced errors', async () => {
    const user = userEvent.setup()
    useSessionStore.setState({ user: SELF, status: 'authenticated' })
    const error = new ApiError(
      'SELF_ACTION_NOT_ALLOWED',
      'You cannot change your own role or deactivate your own account',
      undefined,
      409,
    )
    const mutate = mockUpdateUser({
      error,
      mutate: vi.fn((_variables: unknown, options?: MutationOptions) => {
        options?.onError?.(error)
      }),
    })
    renderDialog(SELF)

    expect(screen.getByRole('combobox', { name: /^Role/ })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: /^Status/ })).toBeDisabled()
    expect(screen.getByLabelText(/^Full name/)).toBeEnabled()
    expect(screen.getByLabelText(/^Username/)).toBeEnabled()
    expect(
      screen.getByText('You cannot change your own role.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('You cannot deactivate your own account.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Editing account data never asks for or changes the password.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'You cannot disable your own account or change your own role.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText(
        'You cannot change your own role or deactivate your own account.',
      ),
    ).toBeInTheDocument()
    expect(mutate).toHaveBeenCalledTimes(1)
    expect(toast.success).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('maps LAST_ACTIVE_ADMIN to a localized dialog alert', async () => {
    const user = userEvent.setup()
    const error = new ApiError(
      'LAST_ACTIVE_ADMIN',
      'At least one active System Admin must remain',
      undefined,
      409,
    )
    mockUpdateUser({
      error,
      mutate: vi.fn((_variables: unknown, options?: MutationOptions) => {
        options?.onError?.(error)
      }),
    })
    renderDialog()

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText('At least one active System Admin must remain.'),
    ).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('maps USERNAME_TAKEN to the username field', async () => {
    const user = userEvent.setup()
    const error = new ApiError(
      'USERNAME_TAKEN',
      'Username is already in use',
      undefined,
      409,
    )
    mockUpdateUser({
      error,
      mutate: vi.fn((_variables: unknown, options?: MutationOptions) => {
        options?.onError?.(error)
      }),
    })
    renderDialog()

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText('This username is already in use.'),
    ).toBeInTheDocument()
    expect(
      screen.getAllByText('This username is already in use.'),
    ).toHaveLength(1)
    expect(screen.getByLabelText(/^Username/)).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shows no account delete control', () => {
    renderDialog()

    const dialog = screen.getByRole('dialog')

    expect(
      within(dialog).queryByRole('button', { name: /delete/i }),
    ).not.toBeInTheDocument()
    expect(within(dialog).queryByText(/delete/i)).not.toBeInTheDocument()
  })
})
