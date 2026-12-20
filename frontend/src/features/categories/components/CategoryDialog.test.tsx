import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { useCreateCategory } from '../api/useCreateCategory'
import { useUpdateCategory } from '../api/useUpdateCategory'
import type {
  Category,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from '../types'
import { CategoryDialog } from './CategoryDialog'

vi.mock('../api/useCreateCategory', () => ({
  useCreateCategory: vi.fn(),
}))

vi.mock('../api/useUpdateCategory', () => ({
  useUpdateCategory: vi.fn(),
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

const category: Category = {
  id: 'category-1',
  nameAr: 'أعمدة الإنارة',
  nameEn: 'Light poles',
  description: 'Lighting poles across the city',
  assetCount: 0,
  createdAt: '2026-12-17T08:00:00.000Z',
  updatedAt: '2026-12-17T08:00:00.000Z',
}

function mockMutations(
  options: {
    createError?: unknown
    updateError?: unknown
    createPending?: boolean
    updatePending?: boolean
    createMutate?: ReturnType<typeof vi.fn>
    updateMutate?: ReturnType<typeof vi.fn>
  } = {},
) {
  const createMutate =
    options.createMutate ??
    vi.fn((_payload: CreateCategoryPayload, opts?: MutationOptions) => {
      if (options.createError) {
        opts?.onError?.(options.createError)
      } else {
        opts?.onSuccess?.()
      }
    })
  const updateMutate =
    options.updateMutate ??
    vi.fn((_variables: unknown, opts?: MutationOptions) => {
      if (options.updateError) {
        opts?.onError?.(options.updateError)
      } else {
        opts?.onSuccess?.()
      }
    })

  vi.mocked(useCreateCategory).mockReturnValue({
    mutate: createMutate,
    isPending: options.createPending ?? false,
    error: options.createError ?? null,
  } as unknown as ReturnType<typeof useCreateCategory>)
  vi.mocked(useUpdateCategory).mockReturnValue({
    mutate: updateMutate,
    isPending: options.updatePending ?? false,
    error: options.updateError ?? null,
  } as unknown as ReturnType<typeof useUpdateCategory>)

  return { createMutate, updateMutate }
}

function renderDialog(categoryValue?: Category) {
  const onOpenChange = vi.fn()

  render(
    <I18nextProvider i18n={i18n}>
      <CategoryDialog
        open
        onOpenChange={onOpenChange}
        category={categoryValue}
      />
    </I18nextProvider>,
  )

  return { onOpenChange, dialog: screen.getByRole('dialog') }
}

function nameArField(): HTMLInputElement {
  return screen.getByLabelText(/^Arabic name/)
}

function nameEnField(): HTMLInputElement {
  return screen.getByLabelText(/^English name/)
}

function descriptionField(): HTMLTextAreaElement {
  return screen.getByLabelText(/^Description/)
}

function fillNames(
  values: { nameAr?: string; nameEn?: string; description?: string } = {},
): void {
  fireEvent.change(nameArField(), {
    target: { value: values.nameAr ?? 'أعمدة الإنارة' },
  })
  fireEvent.change(nameEnField(), {
    target: { value: values.nameEn ?? 'Light poles' },
  })
  if (values.description !== undefined) {
    fireEvent.change(descriptionField(), {
      target: { value: values.description },
    })
  }
}

describe('CategoryDialog', () => {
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
    mockMutations()
  })

  it('opens the create dialog with empty bilingual fields and optional description', () => {
    renderDialog()

    expect(screen.getByRole('heading', { name: 'Add category' })).toBeVisible()
    expect(nameArField()).toHaveValue('')
    expect(nameArField()).not.toHaveAttribute('dir')
    expect(nameEnField()).toHaveValue('')
    expect(nameEnField()).not.toHaveAttribute('dir')
    expect(descriptionField()).toHaveValue('')
    expect(descriptionField()).not.toHaveAttribute('dir')
    expect(screen.getByTestId('name-ar-counter')).toHaveTextContent('0/100')
    expect(screen.getByTestId('name-en-counter')).toHaveTextContent('0/100')
    expect(screen.getByTestId('description-counter')).toHaveTextContent('0/500')
    expect(screen.getAllByText('Required, up to 100 characters.')).toHaveLength(
      2,
    )
    expect(
      screen.getByText('Optional, up to 500 characters.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Create category' }),
    ).toBeInTheDocument()
  })

  it('keeps both names independent with no auto-translation', async () => {
    const user = userEvent.setup()
    const { createMutate, onOpenChange } = {
      ...mockMutations(),
      ...renderDialog(),
    }

    await user.type(nameArField(), 'أعمدة الإنارة')
    expect(nameEnField()).toHaveValue('')

    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(
      await screen.findByText('English category name is required.'),
    ).toBeInTheDocument()
    expect(createMutate).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()

    await user.type(nameEnField(), 'Light poles')
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledWith(
        {
          nameAr: 'أعمدة الإنارة',
          nameEn: 'Light poles',
          description: null,
        },
        expect.any(Object),
      )
    })
  })

  it('blocks an empty submit with localized messages and focuses the Arabic name', async () => {
    const user = userEvent.setup()
    const { createMutate, onOpenChange } = {
      ...mockMutations(),
      ...renderDialog(),
    }

    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(
      await screen.findByText('Arabic category name is required.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('English category name is required.'),
    ).toBeInTheDocument()
    expect(createMutate).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(nameArField()).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => {
      expect(nameArField()).toHaveFocus()
    })
  })

  it('rejects whitespace-only names on both fields', async () => {
    const user = userEvent.setup()
    const { createMutate } = { ...mockMutations(), ...renderDialog() }

    fillNames({ nameAr: '   ', nameEn: '   ' })
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(
      await screen.findByText('Arabic category name is required.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('English category name is required.'),
    ).toBeInTheDocument()
    expect(createMutate).not.toHaveBeenCalled()
  })

  it('accepts 100-code-point names and trims surrounding spaces', async () => {
    const user = userEvent.setup()
    const { createMutate, onOpenChange } = {
      ...mockMutations(),
      ...renderDialog(),
    }
    const arabicName = 'ف'.repeat(100)
    const englishName = 'b'.repeat(100)

    fillNames({
      nameAr: `  ${arabicName}  `,
      nameEn: `  ${englishName}  `,
    })
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledWith(
        {
          nameAr: arabicName,
          nameEn: englishName,
          description: null,
        },
        expect.any(Object),
      )
    })
    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
    expect(toast.success).toHaveBeenCalledWith('Category created.')
  })

  it.each([
    {
      language: 'Arabic',
      nameAr: 'ف'.repeat(101),
      nameEn: 'Light poles',
      message: 'Arabic category name must be at most 100 characters.',
    },
    {
      language: 'English',
      nameAr: 'أعمدة',
      nameEn: 'b'.repeat(101),
      message: 'English category name must be at most 100 characters.',
    },
  ])(
    'rejects a 101-code-point $language name with the localized length message',
    async ({ nameAr, nameEn, message }) => {
      const user = userEvent.setup()
      const { createMutate } = { ...mockMutations(), ...renderDialog() }

      fillNames({ nameAr, nameEn })
      await user.click(screen.getByRole('button', { name: 'Create category' }))

      expect(await screen.findByText(message)).toBeInTheDocument()
      expect(createMutate).not.toHaveBeenCalled()
    },
  )

  it('accepts a 500-code-point description and trims it', async () => {
    const user = userEvent.setup()
    const { createMutate, onOpenChange } = {
      ...mockMutations(),
      ...renderDialog(),
    }
    const description = 'a'.repeat(500)

    fillNames({ description: `  ${description}  ` })
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledWith(
        {
          nameAr: 'أعمدة الإنارة',
          nameEn: 'Light poles',
          description,
        },
        expect.any(Object),
      )
    })
    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('rejects a 501-code-point description with the localized length message', async () => {
    const user = userEvent.setup()
    const { createMutate } = { ...mockMutations(), ...renderDialog() }

    fillNames({ description: 'a'.repeat(501) })
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(
      await screen.findByText(
        'Category description must be at most 500 characters.',
      ),
    ).toBeInTheDocument()
    expect(createMutate).not.toHaveBeenCalled()
  })

  it('submits a whitespace-only description as null', async () => {
    const user = userEvent.setup()
    const { createMutate } = { ...mockMutations(), ...renderDialog() }

    fillNames({ description: '   ' })
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledWith(
        {
          nameAr: 'أعمدة الإنارة',
          nameEn: 'Light poles',
          description: null,
        },
        expect.any(Object),
      )
    })
  })

  it('maps CATEGORY_NAME_AR_TAKEN to the Arabic name field', async () => {
    const user = userEvent.setup()
    const error = new ApiError(
      'CATEGORY_NAME_AR_TAKEN',
      'Arabic category name is already in use',
      undefined,
      409,
    )
    const { createMutate } = {
      ...mockMutations({ createError: error }),
      ...renderDialog(),
    }

    fillNames()
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(createMutate).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByText(
        'A category with this Arabic name already exists.',
      ),
    ).toBeInTheDocument()
    expect(nameArField()).toHaveAttribute('aria-invalid', 'true')
    expect(nameEnField()).not.toHaveAttribute('aria-invalid', 'true')
    expect(
      screen.queryByText('Something went wrong. Try again.'),
    ).not.toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('maps CATEGORY_NAME_EN_TAKEN to the English name field on edit', async () => {
    const user = userEvent.setup()
    const error = new ApiError(
      'CATEGORY_NAME_EN_TAKEN',
      'English category name is already in use',
      undefined,
      409,
    )
    const { updateMutate } = {
      ...mockMutations({ updateError: error }),
      ...renderDialog(category),
    }

    fireEvent.change(nameEnField(), { target: { value: 'Street lights' } })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(updateMutate).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByText(
        'A category with this English name already exists. English names are compared ignoring case and surrounding spaces.',
      ),
    ).toBeInTheDocument()
    expect(nameEnField()).toHaveAttribute('aria-invalid', 'true')
    expect(nameArField()).not.toHaveAttribute('aria-invalid', 'true')
    expect(nameEnField()).toHaveValue('Street lights')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('localizes per-language duplicate errors in Arabic', async () => {
    const user = userEvent.setup()
    await i18n.changeLanguage('ar')
    const error = new ApiError(
      'CATEGORY_NAME_EN_TAKEN',
      'English category name is already in use',
      undefined,
      409,
    )
    mockMutations({ createError: error })
    renderDialog()

    fireEvent.change(screen.getByPlaceholderText('مثال: أعمدة الإنارة'), {
      target: { value: 'أعمدة' },
    })
    fireEvent.change(screen.getByPlaceholderText('مثال: Light poles'), {
      target: { value: 'Light poles' },
    })
    await user.click(screen.getByRole('button', { name: 'إنشاء تصنيف' }))

    expect(
      await screen.findByText(
        'يوجد تصنيف بهذا الاسم الإنجليزي بالفعل. تتم مقارنة الأسماء الإنجليزية دون مراعاة حالة الأحرف والمسافات المحيطة.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByPlaceholderText('مثال: Light poles')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('maps validation error details to their matching field', async () => {
    const user = userEvent.setup()
    const error = new ApiError(
      'VALIDATION_FAILED',
      'Validation failed',
      [
        {
          field: 'nameEn',
          code: 'CATEGORY_NAME_EN_LENGTH',
          message: 'nameEn too long',
        },
      ],
      400,
    )
    const { createMutate } = {
      ...mockMutations({ createError: error }),
      ...renderDialog(),
    }

    fillNames()
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(createMutate).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByText(
        'English category name must be at most 100 characters.',
      ),
    ).toBeInTheDocument()
    expect(nameEnField()).toHaveAttribute('aria-invalid', 'true')
  })

  it('prefills the edit dialog and sends only the edited category', async () => {
    const user = userEvent.setup()
    const { updateMutate, onOpenChange } = {
      ...mockMutations(),
      ...renderDialog(category),
    }

    expect(screen.getByRole('heading', { name: 'Edit category' })).toBeVisible()
    expect(nameArField()).toHaveValue('أعمدة الإنارة')
    expect(nameEnField()).toHaveValue('Light poles')
    expect(descriptionField()).toHaveValue('Lighting poles across the city')

    fireEvent.change(descriptionField(), { target: { value: '  ' } })
    fireEvent.change(nameEnField(), { target: { value: 'Street lights' } })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    const expected: UpdateCategoryPayload = {
      nameAr: 'أعمدة الإنارة',
      nameEn: 'Street lights',
      description: null,
    }
    await waitFor(() => {
      expect(updateMutate).toHaveBeenCalledWith(
        { id: category.id, ...expected },
        expect.any(Object),
      )
    })
    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
    expect(toast.success).toHaveBeenCalledWith('Category updated.')
  })

  it('shows an unexpected error, keeps entered values, and shows no toast', async () => {
    const user = userEvent.setup()
    const error = new Error('boom')
    const { createMutate, onOpenChange } = {
      ...mockMutations({ createError: error }),
      ...renderDialog(),
    }

    fillNames({
      nameAr: 'أعمدة جديدة',
      nameEn: 'New poles',
      description: 'Keep me',
    })
    await user.click(screen.getByRole('button', { name: 'Create category' }))

    expect(createMutate).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByText('Something went wrong. Try again.'),
    ).toBeInTheDocument()
    expect(nameArField()).toHaveValue('أعمدة جديدة')
    expect(nameEnField()).toHaveValue('New poles')
    expect(descriptionField()).toHaveValue('Keep me')
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shows a busy submit and disabled controls while pending', () => {
    mockMutations({ createPending: true })
    renderDialog()

    const submit = screen.getByRole('button', { name: 'Create category' })

    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('aria-busy', 'true')
    expect(submit.querySelector('svg.animate-spin')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(nameArField()).toBeDisabled()
    expect(nameEnField()).toBeDisabled()
    expect(descriptionField()).toBeDisabled()
  })
})
