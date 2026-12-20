import { useState } from 'react'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { useCreateUser } from '../api/useCreateUser'
import type { CreateUserPayload } from '../types'
import { CreateUserDialog } from './CreateUserDialog'

vi.mock('../api/useCreateUser', () => ({
  useCreateUser: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

interface MutationOptions {
  onSuccess?: () => void
  onError?: (error: unknown) => void
}

function mockCreateUser(
  overrides: {
    mutate?: ReturnType<typeof vi.fn>
    isPending?: boolean
    error?: unknown
  } = {},
) {
  const mutate =
    overrides.mutate ??
    vi.fn((_payload: CreateUserPayload, options?: MutationOptions) => {
      options?.onSuccess?.()
    })

  vi.mocked(useCreateUser).mockReturnValue({
    mutate,
    isPending: overrides.isPending ?? false,
    error: overrides.error ?? null,
  } as unknown as ReturnType<typeof useCreateUser>)

  return mutate
}

function Harness({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(true)

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Reopen
      </button>
      <CreateUserDialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next)
          setOpen(next)
        }}
      />
    </>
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

async function fillValidFields(
  user: ReturnType<typeof userEvent.setup>,
  overrides: {
    name?: string
    username?: string
    password?: string
  } = {},
) {
  const name = overrides.name ?? 'Field Inspector'
  const username = overrides.username ?? 'field.inspector'
  const password = overrides.password ?? 'ExamplePass1'

  if (name) {
    await user.type(field(/^Full name/), name)
  }
  if (username) {
    await user.type(field(/^Username/), username)
  }
  if (password) {
    await user.type(field(/^Initial password/), password)
  }
}

describe('CreateUserDialog', () => {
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
    mockCreateUser()
    await i18n.changeLanguage('en')
  })

  it('starts with empty fields, role viewer, prototype help text and counters, and no prefilled password', () => {
    renderDialog()

    const dialog = screen.getByRole('dialog')

    expect(dialog).toHaveClass('max-w-[var(--dialog-max-width)]')
    expect(within(dialog).getByLabelText(/^Full name/)).toHaveValue('')
    expect(within(dialog).getByLabelText(/^Username/)).toHaveValue('')
    expect(within(dialog).getByLabelText(/^Initial password/)).toHaveValue('')
    expect(within(dialog).getByLabelText(/^Initial password/)).toHaveAttribute(
      'type',
      'password',
    )
    expect(
      within(dialog).getByRole('combobox', { name: /^Role/ }),
    ).toHaveTextContent('Viewer')
    expect(
      within(dialog).queryByRole('combobox', { name: /^Status/ }),
    ).not.toBeInTheDocument()
    expect(within(dialog).getByText('1–100 characters')).toBeInTheDocument()
    expect(
      within(dialog).getByText('3–50 characters: A-Z a-z 0-9 . _ -'),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('8–128 characters, case-sensitive'),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('0/100')).toBeInTheDocument()
    expect(within(dialog).getByText('0/50')).toBeInTheDocument()
    expect(within(dialog).getByText('0/128')).toBeInTheDocument()
    expect(
      within(dialog).queryByText(/active by default/i),
    ).not.toBeInTheDocument()
    expect(
      within(dialog)
        .getByRole('button', { name: 'Create account' })
        .querySelector('svg'),
    ).not.toBeNull()
    expect(
      dialog.querySelector('input[dir], textarea[dir], select[dir]'),
    ).toBeNull()
    expect(
      Array.from(dialog.querySelectorAll('input')).every(
        (input) => !input.hasAttribute('dir'),
      ),
    ).toBe(true)
  })

  it('updates the live code-point counters and marks an over-limit value', () => {
    renderDialog()

    const nameInput = field(/^Full name/)
    fireEvent.change(nameInput, { target: { value: 'أحمد' } })
    expect(screen.getByText('4/100')).toBeInTheDocument()

    fireEvent.change(nameInput, { target: { value: 'a'.repeat(101) } })
    const overCounter = screen.getByText('101/100')

    expect(overCounter).toHaveClass(
      'font-semibold',
      'text-[var(--field-counter-over-fg)]',
    )
  })

  it('blocks an empty submit with localized messages and focuses the first invalid field', async () => {
    const user = userEvent.setup()
    const mutate = mockCreateUser()
    renderDialog()

    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(
      await screen.findByText('Full name is required.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Username is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(field(/^Full name/)).toHaveFocus()
    })
  })

  it.each([
    ['ab', 'Username must be 3–50 characters.'],
    ['   ', 'Username is required.'],
    [
      'مستخدم',
      'Username may contain only ASCII letters, numbers, dots, underscores, and hyphens, with no spaces.',
    ],
    [
      'ab cd',
      'Username may contain only ASCII letters, numbers, dots, underscores, and hyphens, with no spaces.',
    ],
  ])(
    'rejects the invalid username %j with the matching message',
    async (username, message) => {
      const user = userEvent.setup()
      const mutate = mockCreateUser()
      renderDialog()

      await fillValidFields(user, { username })
      await user.click(screen.getByRole('button', { name: 'Create account' }))

      expect(await screen.findByText(message)).toBeInTheDocument()
      expect(field(/^Username/)).toHaveAttribute('aria-invalid', 'true')
      expect(mutate).not.toHaveBeenCalled()
      await waitFor(() => {
        expect(field(/^Username/)).toHaveFocus()
      })
    },
  )

  it.each([
    ['   ', 'Full name is required.'],
    ['a'.repeat(101), 'Full name must be at most 100 characters.'],
  ])('rejects an invalid full name %#', async (name, message) => {
    const user = userEvent.setup()
    const mutate = mockCreateUser()
    renderDialog()

    fireEvent.change(field(/^Full name/), { target: { value: name } })
    await user.type(field(/^Username/), 'field.inspector')
    await user.type(field(/^Initial password/), 'ExamplePass1')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(field(/^Full name/)).toHaveFocus()
    })
  })

  it.each([
    ['1234567', 'Password must be 8–128 characters.'],
    ['a'.repeat(129), 'Password must be 8–128 characters.'],
    ['Passw0rd\u0007', 'Password may contain only printable characters.'],
    ['        ', 'Password is required.'],
  ])('rejects an invalid password %#', async (password, message) => {
    const user = userEvent.setup()
    const mutate = mockCreateUser()
    renderDialog()

    await fillValidFields(user, { password: '' })
    fireEvent.change(field(/^Initial password/), {
      target: { value: password },
    })
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(field(/^Initial password/)).toHaveFocus()
    })
  })

  it('submits trimmed values, defaults status to active, and removes the password after success', async () => {
    const user = userEvent.setup()
    const mutate = mockCreateUser()
    const { onOpenChange } = renderDialog()

    await fillValidFields(user, {
      name: '  Field Inspector  ',
      username: 'field.inspector',
      password: 'ExamplePass1',
    })
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1)
    })
    const payload = mutate.mock.calls[0][0] as CreateUserPayload
    expect(payload).toEqual({
      name: 'Field Inspector',
      username: 'field.inspector',
      role: 'viewer',
      password: 'ExamplePass1',
    })
    expect(payload).not.toHaveProperty('status')
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Account created.')
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(document.body.textContent).not.toContain('ExamplePass1')
    expect(document.querySelector('input[type="password"]')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Reopen' }))
    expect(screen.getByLabelText(/^Initial password/)).toHaveValue('')
    expect(screen.getByLabelText(/^Full name/)).toHaveValue('')
    expect(screen.getByLabelText(/^Username/)).toHaveValue('')
  })

  it('accepts the maximum boundaries and the System Admin role', async () => {
    const user = userEvent.setup()
    const mutate = mockCreateUser()
    renderDialog()

    const longName = 'ا'.repeat(100)
    const longUsername = 'u'.repeat(50)
    const longPassword = 'a'.repeat(128)

    fireEvent.change(field(/^Full name/), { target: { value: longName } })
    fireEvent.change(field(/^Username/), { target: { value: longUsername } })
    fireEvent.change(field(/^Initial password/), {
      target: { value: longPassword },
    })
    await user.click(screen.getByRole('combobox', { name: /^Role/ }))
    await user.click(
      await screen.findByRole('option', { name: 'System Admin' }),
    )
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1)
    })
    expect(mutate.mock.calls[0][0]).toEqual({
      name: longName,
      username: longUsername,
      role: 'system_admin',
      password: longPassword,
    })
  })

  it('maps USERNAME_TAKEN to the username field and clears the password', async () => {
    const user = userEvent.setup()
    const error = new ApiError(
      'USERNAME_TAKEN',
      'Username is already in use',
      undefined,
      409,
    )
    const mutate = mockCreateUser({
      error,
      mutate: vi.fn(
        (_payload: CreateUserPayload, options?: MutationOptions) => {
          options?.onError?.(error)
        },
      ),
    })
    renderDialog()

    await fillValidFields(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(
      await screen.findByText('This username is already in use.'),
    ).toBeInTheDocument()
    expect(
      screen.getAllByText('This username is already in use.'),
    ).toHaveLength(1)
    expect(field(/^Username/)).toHaveAttribute('aria-invalid', 'true')
    expect(field(/^Initial password/)).toHaveValue('')
    expect(mutate).toHaveBeenCalledTimes(1)
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shows a localized alert for an unexpected failure and clears the password', async () => {
    const user = userEvent.setup()
    const error = new Error('boom')
    const mutate = mockCreateUser({
      error,
      mutate: vi.fn(
        (_payload: CreateUserPayload, options?: MutationOptions) => {
          options?.onError?.(error)
        },
      ),
    })
    renderDialog()

    await fillValidFields(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(
      await screen.findByText('Something went wrong. Try again.'),
    ).toBeInTheDocument()
    expect(field(/^Initial password/)).toHaveValue('')
    expect(mutate).toHaveBeenCalledTimes(1)
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('disables the submit action while pending', () => {
    mockCreateUser({ isPending: true })
    renderDialog()

    const submit = screen.getByRole('button', { name: 'Create account' })

    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('aria-busy', 'true')
  })
})
