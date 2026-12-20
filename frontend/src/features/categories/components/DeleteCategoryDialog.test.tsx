import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { useDeleteCategory } from '../api/useDeleteCategory'
import type { Category } from '../types'
import { DeleteCategoryDialog } from './DeleteCategoryDialog'

vi.mock('../api/useDeleteCategory', () => ({
  useDeleteCategory: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const category: Category = {
  id: 'category-1',
  nameAr: 'أعمدة الإنارة',
  nameEn: 'Light poles',
  description: null,
  assetCount: 0,
  createdAt: '2026-12-17T08:00:00.000Z',
  updatedAt: '2026-12-17T08:00:00.000Z',
}

interface MutationOptions {
  onSuccess?: () => void
  onError?: (error: unknown) => void
}

function mockDeleteCategory(
  options: {
    mutate?: ReturnType<typeof vi.fn>
    isPending?: boolean
    error?: unknown
  } = {},
) {
  const mutate =
    options.mutate ??
    vi.fn((_id: string, opts?: MutationOptions) => {
      if (options.error) {
        opts?.onError?.(options.error)
      } else {
        opts?.onSuccess?.()
      }
    })

  vi.mocked(useDeleteCategory).mockReturnValue({
    mutate,
    isPending: options.isPending ?? false,
    error: options.error ?? null,
  } as unknown as ReturnType<typeof useDeleteCategory>)

  return mutate
}

function renderDialog(
  onOpenChange = vi.fn(),
  currentCategory: Category = category,
) {
  render(
    <I18nextProvider i18n={i18n}>
      <DeleteCategoryDialog
        open
        onOpenChange={onOpenChange}
        category={currentCategory}
      />
    </I18nextProvider>,
  )

  return { onOpenChange, dialog: screen.getByRole('alertdialog') }
}

/**
 * The dialog content uses zero inner padding, so the footer must not carry the
 * shared primitive's negative margins that overflow and clip at the content
 * bounds (DS-039, TASK-047).
 */
function expectFooterContained(dialog: HTMLElement): HTMLElement {
  const footer = dialog.querySelector<HTMLElement>(
    '[data-slot="alert-dialog-footer"]',
  )

  expect(footer).not.toBeNull()
  expect(dialog).toHaveClass('p-0')
  expect(footer).toHaveClass(
    'mx-0',
    'mb-0',
    'mt-0',
    'px-[18px]',
    'py-3',
    'rounded-b-[var(--radius-lg)]',
    'border-t',
  )
  expect(footer).not.toHaveClass('-mx-[18px]')
  expect(footer).not.toHaveClass('-mb-3.5')
  expect(footer).not.toHaveClass('mt-2')
  return footer as HTMLElement
}

describe('DeleteCategoryDialog', () => {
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
    mockDeleteCategory()
  })

  it('explains that assets including soft-deleted assets block deletion and no force delete exists', () => {
    renderDialog()

    expect(
      screen.getByRole('heading', { name: 'Delete category?' }),
    ).toBeVisible()
    expect(
      screen.getByText(
        '"Light poles" will be permanently deleted. A category still used by any asset, including a soft-deleted asset, cannot be deleted, and there is no force delete.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  })

  it('shows the active Arabic name when the interface language is Arabic', async () => {
    await i18n.changeLanguage('ar')

    renderDialog()

    expect(
      screen.getByText(/سيتم حذف "أعمدة الإنارة" نهائيًا/),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'حذف' })).toBeInTheDocument()
  })

  it('deletes the category, shows the success toast, and closes', async () => {
    const user = userEvent.setup()
    const mutate = mockDeleteCategory()
    const { onOpenChange } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(mutate).toHaveBeenCalledWith(category.id, expect.any(Object))
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Category deleted.')
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('shows the CATEGORY_IN_USE refusal, keeps the dialog open, and shows no toast', async () => {
    const user = userEvent.setup()
    const inUse = new ApiError(
      'CATEGORY_IN_USE',
      'Category is in use',
      undefined,
      409,
    )
    const deletedIds: string[] = []
    vi.mocked(useDeleteCategory).mockImplementation(() => {
      const [error, setError] = useState<unknown>(null)
      const run = vi.fn(
        (id: string, options?: { onError?: (error: unknown) => void }) => {
          deletedIds.push(id)
          setError(inUse)
          options?.onError?.(inUse)
        },
      )

      return {
        mutate: run,
        isPending: false,
        error,
      } as unknown as ReturnType<typeof useDeleteCategory>
    })
    const { onOpenChange } = renderDialog()

    expect(screen.queryByText(/still used by assets/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(deletedIds).toEqual([category.id])
    expect(
      await screen.findByText(
        'This category is still used by assets, including soft-deleted assets, and cannot be deleted.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Light poles')).toBeInTheDocument()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
    expect(toast.success).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
  })

  it('shows the pre-request blocked warning with the in-use count and no destructive confirm', () => {
    const mutate = mockDeleteCategory()
    renderDialog(vi.fn(), { ...category, assetCount: 4 })

    expect(
      screen.getByText(
        'This category cannot be deleted because 4 asset(s) use it, including soft-deleted assets.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Light poles')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('keeps the footer inside the zero-padding dialog bounds in both blocked and unused states', () => {
    const { dialog } = renderDialog()

    const footer = expectFooterContained(dialog)
    expect(footer).toHaveClass('justify-end')
    expect(
      within(footer).getByRole('button', { name: 'Cancel' }),
    ).toBeInTheDocument()
    expect(
      within(footer).getByRole('button', { name: 'Delete' }),
    ).toBeInTheDocument()
  })

  it('shows only the cancel button aligned to the reading end when blocked', () => {
    const { dialog } = renderDialog(vi.fn(), { ...category, assetCount: 4 })

    const footer = expectFooterContained(dialog)
    expect(footer).toHaveClass('justify-end')
    const buttons = within(footer).getAllByRole('button')
    expect(buttons).toHaveLength(1)
    expect(buttons[0]).toHaveAccessibleName('Cancel')
    expect(buttons[0]).toHaveClass('self-end')
  })

  it('shows the localized not-found message on a 404', async () => {
    mockDeleteCategory({
      error: new ApiError('CATEGORY_NOT_FOUND', 'Not found', undefined, 404),
    })
    renderDialog()

    expect(
      screen.getByText('The category no longer exists.'),
    ).toBeInTheDocument()
  })

  it('shows a busy confirm and disables both buttons while pending', () => {
    mockDeleteCategory({ isPending: true })
    renderDialog()

    const confirm = screen.getByRole('button', { name: 'Delete' })

    expect(confirm).toBeDisabled()
    expect(confirm).toHaveAttribute('aria-busy', 'true')
    expect(confirm.querySelector('svg.animate-spin')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })
})
