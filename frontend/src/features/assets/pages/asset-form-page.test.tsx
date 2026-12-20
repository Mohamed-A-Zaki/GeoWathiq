import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { useAsset } from '../api/useAsset'
import type { Asset } from '../types'
import { AssetFormPage } from './asset-form-page'

vi.mock('../api/useAsset', () => ({
  useAsset: vi.fn(),
}))

vi.mock('../components/form/AssetForm', () => ({
  AssetForm: ({ mode, asset }: { mode: string; asset?: Asset }) => (
    <div data-testid="asset-form">
      {mode}:{asset?.id ?? 'new'}
    </div>
  ),
}))

const asset: Asset = {
  id: 'asset-1',
  assetNumber: 'AST-000001',
  name: 'Street light 12',
  categoryId: 'cat-light',
  status: 'good',
  location: { lat: 24.7136, lng: 46.6753 },
  photoUrl: null,
  notes: null,
  createdByUserId: 'user-1',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

function queryResult(
  overrides: Partial<ReturnType<typeof useAsset>> = {},
): ReturnType<typeof useAsset> {
  return {
    data: undefined,
    isPending: false,
    isLoading: false,
    isError: false,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as ReturnType<typeof useAsset>
}

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}</div>
}

function renderAt(entry: string) {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/assets/new" element={<AssetFormPage />} />
          <Route path="/assets/:id/edit" element={<AssetFormPage />} />
          <Route path="/assets" element={<LocationDisplay />} />
          <Route path="/login" element={<LocationDisplay />} />
          <Route path="/" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  )
}

function errorResult(error: unknown, refetch = vi.fn()) {
  return queryResult({
    isError: true,
    isPending: false,
    error: error as NonNullable<ReturnType<typeof useAsset>['error']>,
    refetch,
  })
}

describe('AssetFormPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
  })

  it('renders the create form without loading an asset', () => {
    vi.mocked(useAsset).mockReturnValue(queryResult())

    renderAt('/assets/new')

    expect(screen.getByTestId('asset-form')).toHaveTextContent('create:new')
    expect(useAsset).not.toHaveBeenCalled()
  })

  it('shows a loading state while the edited asset loads', () => {
    vi.mocked(useAsset).mockReturnValue(
      queryResult({ isPending: true, isLoading: true, isFetching: true }),
    )

    renderAt('/assets/asset-1/edit')

    expect(useAsset).toHaveBeenCalledWith('asset-1')
    expect(screen.getByRole('status')).toHaveTextContent('Loading asset')
  })

  it('renders the edit form with the loaded asset', () => {
    vi.mocked(useAsset).mockReturnValue(queryResult({ data: asset }))

    renderAt('/assets/asset-1/edit')

    expect(screen.getByTestId('asset-form')).toHaveTextContent('edit:asset-1')
  })

  it('redirects an unauthorized edit load to /login', async () => {
    vi.mocked(useAsset).mockReturnValue(
      errorResult(new ApiError('UNAUTHORIZED', 'Unauthorized', undefined, 401)),
    )

    renderAt('/assets/asset-1/edit')

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/login')
    })
  })

  it('shows the localized not-authorized view for a forbidden edit load', () => {
    vi.mocked(useAsset).mockReturnValue(
      errorResult(new ApiError('FORBIDDEN', 'Forbidden', undefined, 403)),
    )

    renderAt('/assets/asset-1/edit')

    expect(
      screen.getByRole('heading', { name: 'Not authorized' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/You do not have permission to access this page/),
    ).toBeInTheDocument()
  })

  it('shows the not-found state and returns to /assets', async () => {
    const user = userEvent.setup()
    vi.mocked(useAsset).mockReturnValue(
      errorResult(
        new ApiError('ASSET_NOT_FOUND', 'Asset not found', undefined, 404),
      ),
    )

    renderAt('/assets/asset-1/edit')
    expect(screen.getByText('Asset not found')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Back to assets' }))

    expect(screen.getByTestId('location')).toHaveTextContent('/assets')
  })

  it('shows a load error with retry for non-auth failures', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useAsset).mockReturnValue(
      errorResult(
        new ApiError('INTERNAL_SERVER_ERROR', 'Server error', undefined, 500),
        refetch,
      ),
    )

    renderAt('/assets/asset-1/edit')
    expect(screen.getByText('Could not load the asset')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
