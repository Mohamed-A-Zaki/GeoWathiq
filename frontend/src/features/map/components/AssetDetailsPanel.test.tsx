import { fireEvent, render, screen, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAsset, type Asset } from '@/features/assets'
import { resolveAssetPhotoUrl } from '@/features/assets/lib/photo-url'
import { useCategories } from '@/features/categories'
import { i18n } from '@/shared/i18n'
import { formatDate } from '@/shared/i18n/formatters'
import { ApiError } from '@/shared/types/api'
import { AssetDetailsPanel } from './AssetDetailsPanel'

const ASSET: Asset = {
  id: 'asset-2',
  assetNumber: 'AST-002',
  name: 'Pump two',
  categoryId: 'cat-1',
  status: 'needs_maintenance',
  location: { lat: 24.72, lng: 46.68 },
  photoPath: 'asset-2.jpg',
  photoUrl: '/assets/asset-2/photo',
  notes: 'Check the valve before inspection.',
  createdByUserId: 'user-1',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-16T10:00:00.000Z',
}

const CATEGORIES = [
  { id: 'cat-1', name: 'Pumps', description: null },
  { id: 'cat-2', name: 'Signs', description: null },
]

vi.mock('@/features/assets', () => ({ useAsset: vi.fn() }))
vi.mock('@/features/categories', () => ({ useCategories: vi.fn() }))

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
  vi.mocked(useAsset).mockReturnValue({
    data,
    isLoading,
    isError,
    error,
  } as unknown as ReturnType<typeof useAsset>)
}

function renderPanel(onClose = vi.fn()) {
  return render(
    <I18nextProvider i18n={i18n}>
      <AssetDetailsPanel assetId={ASSET.id} onClose={onClose} />
    </I18nextProvider>,
  )
}

describe('AssetDetailsPanel', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
    vi.clearAllMocks()
    mockAssetQuery()
    vi.mocked(useCategories).mockReturnValue({
      data: CATEGORIES,
    } as unknown as ReturnType<typeof useCategories>)
  })

  it('shows the read-only asset fields, photo, status, date, and notes', () => {
    renderPanel()

    const dialog = screen.getByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { name: 'Asset details' }),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('AST-002')).toBeInTheDocument()
    expect(within(dialog).getByText('Pump two')).toBeInTheDocument()
    expect(within(dialog).getByText('Pumps')).toBeInTheDocument()
    expect(within(dialog).getByText('Needs maintenance')).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        formatDate(ASSET.createdAt, undefined, i18n.language),
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('img', {
        name: 'Photo of AST-002 — Pump two',
      }),
    ).toHaveAttribute(
      'src',
      resolveAssetPhotoUrl(ASSET.photoUrl, ASSET.updatedAt),
    )
    expect(
      within(dialog).getByText('Check the valve before inspection.'),
    ).toBeInTheDocument()
  })

  it('omits the notes area when the asset has no notes', () => {
    mockAssetQuery({ data: { ...ASSET, notes: null } })
    renderPanel()

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).queryByText('Notes')).not.toBeInTheDocument()
    expect(
      within(dialog).queryByText('Check the valve before inspection.'),
    ).not.toBeInTheDocument()
  })

  it('offers no edit or delete controls for either role', () => {
    renderPanel()

    expect(
      screen.queryByRole('button', { name: /edit|delete/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /edit|delete/i }),
    ).not.toBeInTheDocument()
  })

  it('shows a loading state while the asset loads', () => {
    mockAssetQuery({ data: undefined, isLoading: true })
    renderPanel()

    expect(screen.getByText('Loading asset details')).toBeInTheDocument()
  })

  it('shows a not-found message for a deleted or missing asset and closes', () => {
    const onClose = vi.fn()
    mockAssetQuery({
      data: undefined,
      isError: true,
      error: new ApiError('ASSET_NOT_FOUND', 'Asset not found', undefined, 404),
    })
    renderPanel(onClose)

    expect(screen.getByText('Asset not found')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('shows a localized fallback when the category is unavailable', () => {
    vi.mocked(useCategories).mockReturnValue({
      data: [],
    } as unknown as ReturnType<typeof useCategories>)
    renderPanel()

    expect(screen.getByText('Not available')).toBeInTheDocument()
  })

  it('renders the sheet content in Arabic with logical fields', async () => {
    await i18n.changeLanguage('ar')
    renderPanel()

    expect(
      screen.getByRole('heading', { name: 'تفاصيل الأصل' }),
    ).toBeInTheDocument()
    expect(screen.getByText('رقم الأصل')).toBeInTheDocument()
    expect(screen.getByText('يحتاج إلى صيانة')).toBeInTheDocument()
  })
})
