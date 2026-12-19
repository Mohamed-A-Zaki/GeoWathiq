import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { useResetPassword } from '../api/useResetPassword'
import type { User } from '../types'
import { ResetPasswordDialog } from './ResetPasswordDialog'

vi.mock('../api/useResetPassword', () => ({
  useResetPassword: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const TARGET: User = {
  id: '22222222-2222-2222-2222-222222222222',
  name: 'Viewer One',
  username: 'viewer.one',
  role: 'viewer',
  status: 'active',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

interface MutationOptions {
  onSuccess?: () => void
  onError?: (error: unknown) => void
}

function mockResetPassword(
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

  vi.mocked(useResetPassword).mockReturnValue({
    mutate,
    isPending: overrides.isPending ?? false,
    error: overrides.error ?? null,
  } as unknown as ReturnType<typeof useResetPassword>)

  return mutate
}

function Harness({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(true)

  return (
    <ResetPasswordDialog
      open={open}
      user={TARGET}
      onOpenChange={(next) => {
        onOpenChange?.(next)
        setOpen(next)
      }}
    />
  )
}

function renderDialog(onOpenChange = vi.fn()) {
  const view = render(
    <I18nextProvider i18n={i18n}>
      <Harness onOpenChange={onOpenChange} />
    </I18nextProvider>,
  )

  return { ...view, onOpenChange }
}

function field(name: RegExp): HTMLElement {
  return screen.getByLabelText(name)
}

async function fillPasswords(
  user: ReturnType<typeof userEvent.setup>,
  newPassword: string,
  confirmPassword: string,
) {
  if (newPassword) {
    await user.type(field(/^New password/), newPassword)
  }
  if (confirmPassword) {
    await user.type(field(/^Confirm password/), confirmPassword)
  }
}

describe('ResetPasswordDialog', () => {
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
    mockResetPassword()
    await i18n.changeLanguage('en')
  })

  it('is separate from profile editing, shows the info note and context line, and never prefills the passwords', () => {
    renderDialog()

    const dialog = screen.getByRole('dialog')
    const inputs = Array.from(dialog.querySelectorAll('input'))

    expect(dialog).toHaveClass('max-w-[var(--dialog-max-width)]')
    expect(inputs).toHaveLength(2)
    expect(inputs.every((input) => input.type === 'password')).toBe(true)
    expect(inputs.every((input) => input.value === '')).toBe(true)
    expect(inputs.every((input) => !input.hasAttribute('dir'))).toBe(true)
    expect(screen.queryByLabelText(/^Full name/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/^Username/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/^Role/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/^Status/)).not.toBeInTheDocument()
    expect(
      screen.getByText(/Set a new password for Viewer One/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Separate from editing account data. The new password is stored as an Argon2id hash and never shown again.',
      ),
    ).toBeInTheDocument()
    const contextUsername = screen.getByText('viewer.one')
    expect(contextUsername.tagName).toBe('BDI')
    expect(contextUsername.parentElement).toHaveTextContent(
      'Viewer One · viewer.one',
    )
    expect(
      screen.getByText('8–128 characters, case-sensitive'),
    ).toBeInTheDocument()
    expect(screen.getByText('0/128')).toBeInTheDocument()
    const submit = screen.getByRole('button', { name: 'Reset password' })
    expect(submit.querySelector('.lucide-key-round')).not.toBeNull()
  })

  it('updates the new-password counter while typing', async () => {
    const user = userEvent.setup()
    renderDialog()

    await fillPasswords(user, 'NewPass123', 'NewPass123')

    expect(screen.getByText('10/128')).toBeInTheDocument()
    expect(screen.getAllByText('10/128')).toHaveLength(1)
  })

  it('blocks an empty submit and focuses the new password field', async () => {
    const user = userEvent.setup()
    const mutate = mockResetPassword()
    renderDialog()

    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(await screen.findByText('Password is required.')).toBeInTheDocument()
    expect(screen.getByText('Confirm the new password.')).toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(field(/^New password/)).toHaveFocus()
    })
  })

  it('rejects mismatched confirmation with the shared mismatch message', async () => {
    const user = userEvent.setup()
    const mutate = mockResetPassword()
    renderDialog()

    await fillPasswords(user, 'NewPass123', 'Different1')
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(
      await screen.findByText('The passwords do not match.'),
    ).toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(field(/^Confirm password/)).toHaveFocus()
    })
  })

  it.each([
    ['1234567', 'Password must be 8–128 characters.'],
    ['a'.repeat(129), 'Password must be 8–128 characters.'],
    ['Passw0rd\u0007', 'Password may contain only printable characters.'],
  ])(
    'rejects an invalid new password %# with the matching message',
    async (password, message) => {
      const user = userEvent.setup()
      const mutate = mockResetPassword()
      renderDialog()

      fireEvent.change(field(/^New password/), {
        target: { value: password },
      })
      fireEvent.change(field(/^Confirm password/), {
        target: { value: password },
      })
      await user.click(screen.getByRole('button', { name: 'Reset password' }))

      expect(await screen.findByText(message)).toBeInTheDocument()
      expect(mutate).not.toHaveBeenCalled()
      await waitFor(() => {
        expect(field(/^New password/)).toHaveFocus()
      })
    },
  )

  it('sends only the new password to the reset endpoint, shows a toast, and hides the secret', async () => {
    const user = userEvent.setup()
    const mutate = mockResetPassword()
    const { onOpenChange } = renderDialog()

    await fillPasswords(user, 'NewPass123', 'NewPass123')
    expect(screen.queryByText('NewPass123')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1)
    })
    const payload = mutate.mock.calls[0][0] as Record<string, unknown>
    expect(payload).toEqual({ id: TARGET.id, newPassword: 'NewPass123' })
    expect(Object.keys(payload).sort()).toEqual(['id', 'newPassword'])
    expect(payload).not.toHaveProperty('name')
    expect(payload).not.toHaveProperty('username')
    expect(payload).not.toHaveProperty('role')
    expect(payload).not.toHaveProperty('status')
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Password reset.')
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(document.body.textContent).not.toContain('NewPass123')
    expect(document.querySelector('input[type="password"]')).toBeNull()
  })

  it('maps USER_NOT_FOUND to a localized alert and clears the passwords', async () => {
    const user = userEvent.setup()
    const error = new ApiError(
      'USER_NOT_FOUND',
      'Account not found',
      undefined,
      404,
    )
    const mutate = mockResetPassword({
      error,
      mutate: vi.fn((_variables: unknown, options?: MutationOptions) => {
        options?.onError?.(error)
      }),
    })
    renderDialog()

    await fillPasswords(user, 'NewPass123', 'NewPass123')
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(
      await screen.findByText('The account no longer exists.'),
    ).toBeInTheDocument()
    expect(field(/^New password/)).toHaveValue('')
    expect(field(/^Confirm password/)).toHaveValue('')
    expect(mutate).toHaveBeenCalledTimes(1)
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shows a generic localized error when the reset fails unexpectedly', async () => {
    const user = userEvent.setup()
    const error = new Error('boom')
    mockResetPassword({
      error,
      mutate: vi.fn((_variables: unknown, options?: MutationOptions) => {
        options?.onError?.(error)
      }),
    })
    renderDialog()

    await fillPasswords(user, 'NewPass123', 'NewPass123')
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(
      await screen.findByText('Something went wrong. Try again.'),
    ).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })
})
