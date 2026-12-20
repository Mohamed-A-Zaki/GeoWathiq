import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Asset } from '@/features/assets'
import { resolveAssetPhotoUrl } from '@/features/assets'
import { useCategories } from '@/features/categories'
import { i18n } from '@/shared/i18n'
import { formatDate } from '@/shared/i18n/formatters'
import { ApiError } from '@/shared/types/api'
import { useAssetDetail } from '../api/map-queries'
import { AssetDetailsPanel } from './AssetDetailsPanel'

const ASSET: Asset = {
  id: 'asset-2',
  assetNumber: 'AST-002',
  name: 'Pump two',
  categoryId: 'cat-1',
  status: 'needs_maintenance',
  location: { lat: 24.72, lng: 46.68 },
  photoUrl: '/assets/asset-2/photo',
  notes: 'Check the valve before inspection.',
  createdByUserId: 'user-1',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-16T10:00:00.000Z',
}

const CATEGORY_NAMES = {
  ar: 'المضخات',
  en: 'Pumps',
}

vi.mock('../api/map-queries', () => ({
  useAssetDetail: vi.fn(),
}))

vi.mock('@/features/categories', () => ({
  useCategories: vi.fn(),
}))

function mockAssetQuery({
  data = ASSET,
  isLoading = false,
  isError = false,
  error = null,
}: {
  data?: Asset
  isLoading?: boolean
  isError?: boolean
  error?: unknown
} = {}) {
  vi.mocked(useAssetDetail).mockReturnValue({
    data,
    isLoading,
    isError,
    error,
  } as unknown as ReturnType<typeof useAssetDetail>)
}

function mockCategories() {
  vi.mocked(useCategories).mockImplementation(
    () =>
      ({
        data: [
          {
            id: 'cat-1',
            name:
              i18n.language === 'ar' ? CATEGORY_NAMES.ar : CATEGORY_NAMES.en,
          },
        ],
      }) as unknown as ReturnType<typeof useCategories>,
  )
}

function renderPanel(assetId: string | null = ASSET.id, onClose = vi.fn()) {
  return render(
    <I18nextProvider i18n={i18n}>
      <AssetDetailsPanel assetId={assetId} onClose={onClose} />
    </I18nextProvider>,
  )
}

describe('AssetDetailsPanel', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
    vi.clearAllMocks()
    mockAssetQuery()
    mockCategories()
  })

  it('shows the selection prompt when no marker is selected', () => {
    renderPanel(null)

    expect(useAssetDetail).toHaveBeenCalledWith(null)
    const panel = screen.getByRole('complementary', { name: 'Asset details' })
    expect(
      within(panel).getByText('Select an asset on the map'),
    ).toBeInTheDocument()
    expect(
      within(panel).getByText(
        'Read-only asset details appear here for both System Admin and Viewer.',
      ),
    ).toBeInTheDocument()
    expect(within(panel).queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows the read-only asset fields, photo, status badge, date, notes, and category', () => {
    renderPanel()

    const panel = screen.getByRole('complementary', { name: 'Asset details' })
    expect(
      within(panel).getByRole('heading', { name: 'Asset details' }),
    ).toBeInTheDocument()
    expect(within(panel).getByText('AST-002')).toBeInTheDocument()
    expect(within(panel).getByText('Pump two')).toBeInTheDocument()
    expect(within(panel).getByText('Pumps')).toBeInTheDocument()
    expect(within(panel).getByText('Needs maintenance')).toBeInTheDocument()
    const badge = within(panel)
      .getByText('Needs maintenance')
      .closest('[data-status]')
    expect(badge).toHaveAttribute('data-status', 'maintenance')
    expect(badge?.querySelector('svg')).not.toBeNull()
    expect(
      within(panel).getByText(formatDate(ASSET.createdAt, undefined, 'en')),
    ).toHaveTextContent('15/01/2026')
    expect(
      within(panel).getByRole('img', {
        name: 'Photo of AST-002 — Pump two',
      }),
    ).toHaveAttribute(
      'src',
      resolveAssetPhotoUrl(ASSET.photoUrl, ASSET.updatedAt),
    )
    expect(
      within(panel).getByText('Check the valve before inspection.'),
    ).toBeInTheDocument()
    expect(within(panel).getByText('Registered')).toBeInTheDocument()
    expect(
      within(panel).getByText(
        'Read-only mode: adding, editing, and deleting assets is disabled.',
      ),
    ).toBeInTheDocument()
    expect(within(panel).queryByText(/coordinates|إحداثيات/i)).toBeNull()
  })

  it('offers no create, edit, or delete controls and closes the panel', () => {
    const onClose = vi.fn()
    renderPanel(ASSET.id, onClose)

    expect(
      screen.queryByRole('button', { name: /create|add|edit|delete/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /create|add|edit|delete/i }),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('shows the explicit no-photo state when the asset has no photo', () => {
    mockAssetQuery({ data: { ...ASSET, photoUrl: null } })
    renderPanel()

    expect(screen.getByText('No photo')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('falls back to the no-photo state when the photo fails to load', () => {
    renderPanel()

    const image = screen.getByRole('img', {
      name: 'Photo of AST-002 — Pump two',
    })
    fireEvent.error(image)

    expect(screen.getByText('No photo')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows an explicit no-notes state when the asset has no notes', () => {
    mockAssetQuery({ data: { ...ASSET, notes: null } })
    renderPanel()

    expect(screen.getByText('Notes')).toBeInTheDocument()
    expect(screen.getByText('No notes')).toBeInTheDocument()
    expect(
      screen.queryByText('Check the valve before inspection.'),
    ).not.toBeInTheDocument()
  })

  it('switches the localized category and labels when the language changes to Arabic', async () => {
    renderPanel()
    expect(screen.getByText('Pumps')).toBeInTheDocument()

    await act(async () => {
      await i18n.changeLanguage('ar')
    })

    expect(screen.getByText('المضخات')).toBeInTheDocument()
    expect(screen.getByText('تفاصيل الأصل')).toBeInTheDocument()
    expect(screen.getByText('التصنيف')).toBeInTheDocument()
    expect(screen.getByText('تاريخ التسجيل')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'إغلاق' })).toBeInTheDocument()
    await act(async () => {
      await i18n.changeLanguage('en')
    })
  })

  it('shows a loading state while the asset loads', () => {
    mockAssetQuery({ data: undefined, isLoading: true })
    renderPanel()

    expect(screen.getByText('Loading asset details')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /create|add|edit|delete/i }),
    ).not.toBeInTheDocument()
  })

  it('shows a localized fallback when the category is unavailable', () => {
    vi.mocked(useCategories).mockReturnValue({
      data: [],
    } as unknown as ReturnType<typeof useCategories>)
    renderPanel()

    expect(screen.getByText('Not available')).toBeInTheDocument()
  })

  it('shows a not-found message for a deleted or missing asset', () => {
    mockAssetQuery({
      data: undefined,
      isError: true,
      error: new ApiError('ASSET_NOT_FOUND', 'Asset not found', undefined, 404),
    })
    renderPanel()

    expect(screen.getByText('Asset not found')).toBeInTheDocument()
    expect(
      screen.getByText(
        'This asset may have been deleted. Close the panel to return to the map.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  })

  it('shows a retryable-by-reselect error message when details fail', () => {
    mockAssetQuery({
      data: undefined,
      isError: true,
      error: new Error('network down'),
    })
    renderPanel()

    expect(
      screen.getByText('Asset details could not be loaded'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Close the panel and select the marker again.'),
    ).toBeInTheDocument()
  })
})
