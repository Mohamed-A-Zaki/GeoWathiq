import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { useDeleteAsset } from '../../api/useDeleteAsset'
import type { AssetRegistryItem } from '../../api/asset-queries'
import { DeleteAssetDialog } from './delete-asset-dialog'

vi.mock('../../api/useDeleteAsset', () => ({
  useDeleteAsset: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const asset: AssetRegistryItem = {
  id: 'asset-1',
  assetNumber: 'AST-000001',
  name: 'Pump one',
  category: { id: 'category-1', nameAr: 'مضخات', nameEn: 'Pumps' },
  status: 'good',
  location: { latitude: 24.7136, longitude: 46.6753 },
  photoUrl: null,
  notes: null,
  createdByUserId: 'user-1',
  createdAt: '2026-12-17T08:00:00.000Z',
  updatedAt: '2026-12-17T08:00:00.000Z',
}

interface MutationOptions {
  onSuccess?: () => void
  onError?: (error: unknown) => void
}

function mockDeleteAsset(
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

  vi.mocked(useDeleteAsset).mockReturnValue({
    mutate,
    isPending: options.isPending ?? false,
    error: options.error ?? null,
  } as unknown as ReturnType<typeof useDeleteAsset>)

  return mutate
}

function renderDialog(
  onOpenChange = vi.fn(),
  currentAsset: AssetRegistryItem = asset,
) {
  render(
    <I18nextProvider i18n={i18n}>
      <DeleteAssetDialog
        open
        onOpenChange={onOpenChange}
        asset={currentAsset}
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

describe('DeleteAssetDialog', () => {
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
    mockDeleteAsset()
  })

  it('names the asset and explains the soft delete with cancel and destructive confirm inside the footer bounds', () => {
    const { dialog } = renderDialog()

    expect(
      screen.getByRole('heading', { name: 'Delete asset?' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Pump one (AST-000001)')).toBeInTheDocument()
    expect(
      screen.getByText(
        'The asset will disappear from the registry, search, map, and dashboard. It is retained in the database with its photo and is not auto-purged; no restore function exists.',
      ),
    ).toBeInTheDocument()

    const footer = expectFooterContained(dialog)
    expect(footer).toHaveClass('justify-end')
    expect(
      within(footer).getByRole('button', { name: 'Cancel' }),
    ).toBeInTheDocument()
    expect(
      within(footer).getByRole('button', { name: 'Delete asset' }),
    ).toBeInTheDocument()
    expect(
      within(footer)
        .getByRole('button', { name: 'Delete asset' })
        .querySelector('svg.lucide-trash2, svg'),
    ).not.toBeNull()
  })

  it('shows the Arabic title, body, and buttons when the interface language is Arabic', async () => {
    await i18n.changeLanguage('ar')
    const { dialog } = renderDialog()

    expect(
      screen.getByRole('heading', { name: 'حذف الأصل؟' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/سيختفي الأصل من السجل والبحث والخريطة ولوحة المؤشرات/),
    ).toBeInTheDocument()
    expectFooterContained(dialog)
    expect(screen.getByRole('button', { name: 'إلغاء' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'تأكيد الحذف' }),
    ).toBeInTheDocument()
  })

  it('deletes the asset, shows the success toast, and closes', async () => {
    const user = userEvent.setup()
    const mutate = mockDeleteAsset()
    const { onOpenChange } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Delete asset' }))

    expect(mutate).toHaveBeenCalledWith(asset.id, expect.any(Object))
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        'Asset deleted (retained, no restore)',
      )
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('cancels without calling the mutation', async () => {
    const user = userEvent.setup()
    const mutate = mockDeleteAsset()
    const { onOpenChange } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(mutate).not.toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('shows the localized not-found message when the asset is already gone', () => {
    mockDeleteAsset({
      error: new ApiError('ASSET_NOT_FOUND', 'Not found', undefined, 404),
    })
    renderDialog()

    expect(screen.getByText('Could not delete the asset')).toBeInTheDocument()
    expect(screen.getByText('The asset no longer exists.')).toBeInTheDocument()
  })

  it('shows a busy confirm and disables both buttons while pending', () => {
    mockDeleteAsset({ isPending: true })
    renderDialog()

    const confirm = screen.getByRole('button', { name: 'Delete asset' })

    expect(confirm).toBeDisabled()
    expect(confirm).toHaveAttribute('aria-busy', 'true')
    expect(confirm.querySelector('svg.animate-spin')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })
})
