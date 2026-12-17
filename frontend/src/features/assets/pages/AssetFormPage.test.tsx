import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { ReactNode } from 'react'
import { toast } from '@/shared/ui/toast'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCategories } from '@/features/categories'
import { i18n } from '@/shared/i18n'
import { formatDate } from '@/shared/i18n/formatters'
import { ApiError } from '@/shared/types/api'
import { useAsset } from '../api/useAsset'
import { useCreateAsset } from '../api/useCreateAsset'
import { useUpdateAsset } from '../api/useUpdateAsset'
import type { Asset, CreateAssetPayload } from '../types'
import { AssetFormPage } from './AssetFormPage'

// Leaflet needs a real DOM; the picker is exercised through its
// coordinate inputs here, so replace the map with inert elements.
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children?: ReactNode }) => (
    <div data-testid="map">{children}</div>
  ),
  TileLayer: () => null,
  Marker: () => null,
  useMapEvents: () => null,
  useMap: () => ({ getContainer: () => document.createElement('div') }),
}))

vi.mock('../api/useNearbyAssets', () => ({
  useNearbyAssets: () => ({ data: [] }),
}))

vi.mock('../api/useAsset', () => ({ useAsset: vi.fn() }))
vi.mock('../api/useCreateAsset', () => ({ useCreateAsset: vi.fn() }))
vi.mock('../api/useUpdateAsset', () => ({ useUpdateAsset: vi.fn() }))

vi.mock('@/features/categories', () => ({ useCategories: vi.fn() }))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const CATEGORIES = [{ id: 'cat-light', name: 'Light poles' }]

const ASSET: Asset = {
  id: '0192f3a4-1111-7000-8000-000000000001',
  assetNumber: 'AST-000001',
  name: 'Street light 12',
  categoryId: 'cat-light',
  status: 'good',
  location: { lat: 24.7136, lng: 46.6753 },
  photoPath: 'assets/0192f3a4-1111-7000-8000-000000000001/photo.jpg',
  photoUrl: '/assets/0192f3a4-1111-7000-8000-000000000001/photo',
  notes: null,
  createdByUserId: '0192f3a4-3333-7000-8000-000000000003',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

interface MutationOptions {
  onSuccess?: () => void
  onError?: (error: unknown) => void
}

const createMutate = vi.fn(
  (_payload: CreateAssetPayload, options?: MutationOptions) => {
    options?.onSuccess?.()
  },
)

const updateMutate = vi.fn((_variables: unknown, options?: MutationOptions) => {
  options?.onSuccess?.()
})

function mockHooks() {
  vi.mocked(useCategories).mockReturnValue({
    data: CATEGORIES,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCategories>)

  vi.mocked(useCreateAsset).mockReturnValue({
    mutate: createMutate,
    isPending: false,
  } as unknown as ReturnType<typeof useCreateAsset>)

  vi.mocked(useUpdateAsset).mockReturnValue({
    mutate: updateMutate,
    isPending: false,
  } as unknown as ReturnType<typeof useUpdateAsset>)

  vi.mocked(useAsset).mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useAsset>)
}

function renderForm(path = '/assets/new') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/assets" element={<div>Asset list</div>} />
            <Route path="/assets/new" element={<AssetFormPage />} />
            <Route path="/assets/:id/edit" element={<AssetFormPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Name/), 'Street light 12')
  await user.click(screen.getByRole('combobox', { name: 'Category' }))
  await user.click(await screen.findByRole('option', { name: 'Light poles' }))
  await user.type(screen.getByLabelText('Latitude'), '24.7136')
  await user.type(screen.getByLabelText('Longitude'), '46.6753')

  const file = new File(['photo'], 'light.jpg', { type: 'image/jpeg' })
  await user.upload(screen.getByLabelText(/^Photo/), file)

  return file
}

describe('AssetFormPage', () => {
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

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:preview'),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
  })

  beforeEach(async () => {
    vi.clearAllMocks()
    createMutate.mockReset()
    createMutate.mockImplementation((_payload, options) => {
      options?.onSuccess?.()
    })
    updateMutate.mockReset()
    updateMutate.mockImplementation((_variables, options) => {
      options?.onSuccess?.()
    })
    mockHooks()
    await i18n.changeLanguage('en')
  })

  it('shows the page header with an icon-only back control on create', () => {
    renderForm()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Add asset',
    )
    expect(
      screen.getByText('Register a new asset with its photo and location.'),
    ).toBeInTheDocument()

    const back = screen.getByRole('link', { name: 'Back to assets' })

    expect(back).toHaveAttribute('href', '/assets')
    expect(back.querySelector('svg')).not.toBeNull()
    expect(back.textContent).toBe('')
    expect(screen.queryByText('Back to assets')).not.toBeInTheDocument()
  })

  it('creates an asset with the required fields and returns to the list', async () => {
    const user = userEvent.setup()
    renderForm()

    expect(
      screen
        .getByRole('button', { name: 'Save asset' })
        .querySelector('svg.lucide-check'),
    ).not.toBeNull()

    const file = await fillRequiredFields(user)

    await user.click(screen.getByRole('button', { name: 'Save asset' }))

    expect(createMutate).toHaveBeenCalledTimes(1)
    expect(createMutate.mock.calls[0][0]).toMatchObject({
      name: 'Street light 12',
      categoryId: 'cat-light',
      status: 'good',
      location: { lat: 24.7136, lng: 46.6753 },
      photo: file,
      notes: null,
    })
    expect(toast.success).toHaveBeenCalledWith('Asset created.')
    expect(await screen.findByText('Asset list')).toBeInTheDocument()
  })

  it('marks the required fields and sends nothing when they are missing', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Save asset' }))

    expect(createMutate).not.toHaveBeenCalled()
    expect(screen.getAllByText('This field is required.')).toHaveLength(2)
    expect(screen.getByText('Location is required.')).toBeInTheDocument()
    expect(screen.getByText('A photo is required.')).toBeInTheDocument()
  })

  it('rejects a wrong photo type or a file over 5 MiB before upload', async () => {
    const user = userEvent.setup({ applyAccept: false })
    renderForm()

    const input = screen.getByLabelText(/^Photo/)

    await user.upload(
      input,
      new File(['gif'], 'photo.gif', { type: 'image/gif' }),
    )
    expect(
      await screen.findByText('The photo must be a JPEG, PNG, or WebP image.'),
    ).toBeInTheDocument()

    await user.upload(
      input,
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.jpg', {
        type: 'image/jpeg',
      }),
    )
    expect(
      await screen.findByText('The photo must be 5 MiB or smaller.'),
    ).toBeInTheDocument()

    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('edits an asset, keeping the number and registration date unchanged', async () => {
    vi.mocked(useAsset).mockReturnValue({
      data: ASSET,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAsset>)
    const user = userEvent.setup()
    renderForm(`/assets/${ASSET.id}/edit`)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Edit asset',
    )
    expect(
      screen.getByText('Update the asset details, location, or photo.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Street light 12')
    expect(screen.getByText('AST-000001')).not.toHaveAttribute('dir')
    expect(
      screen.getByText(formatDate(ASSET.createdAt, undefined, 'en')),
    ).toBeInTheDocument()
    expect(
      screen
        .getByRole('button', { name: 'Save changes' })
        .querySelector('svg.lucide-check'),
    ).not.toBeNull()

    const name = screen.getByLabelText(/^Name/)
    await user.clear(name)
    await user.type(name, 'Street light 13')

    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(
      await screen.findByRole('option', { name: 'Out of service' }),
    )

    const latitude = screen.getByLabelText('Latitude')
    await user.clear(latitude)
    await user.type(latitude, '24.8')
    const longitude = screen.getByLabelText('Longitude')
    await user.clear(longitude)
    await user.type(longitude, '46.8')

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(updateMutate).toHaveBeenCalledTimes(1)
    const variables = updateMutate.mock.calls[0][0] as Record<string, unknown>

    expect(variables).toMatchObject({
      id: ASSET.id,
      name: 'Street light 13',
      status: 'out_of_service',
      location: { lat: 24.8, lng: 46.8 },
    })
    expect(variables).not.toHaveProperty('assetNumber')
    expect(variables).not.toHaveProperty('createdAt')
    expect(variables).not.toHaveProperty('photo')
    expect(toast.success).toHaveBeenCalledWith('Asset updated.')
    expect(await screen.findByText('Asset list')).toBeInTheDocument()
  })

  it('keeps the icon-only back control on the edit load error', () => {
    vi.mocked(useAsset).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAsset>)
    renderForm(`/assets/${ASSET.id}/edit`)

    const back = screen.getByRole('link', { name: 'Back to assets' })

    expect(back).toHaveAttribute('href', '/assets')
    expect(back.querySelector('svg')).not.toBeNull()
    expect(screen.queryAllByRole('heading', { level: 1 })).toHaveLength(0)
  })

  it('sends a replaced photo when editing an asset', async () => {
    vi.mocked(useAsset).mockReturnValue({
      data: ASSET,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAsset>)
    const user = userEvent.setup()
    renderForm(`/assets/${ASSET.id}/edit`)

    const file = new File(['new photo'], 'light-new.jpg', {
      type: 'image/jpeg',
    })
    await user.upload(screen.getByLabelText(/^Photo/), file)

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(updateMutate).toHaveBeenCalledTimes(1)
    const variables = updateMutate.mock.calls[0][0] as Record<string, unknown>
    expect(variables).toMatchObject({ id: ASSET.id, photo: file })
  })

  it('replaces the save check with the spinner while pending', () => {
    vi.mocked(useCreateAsset).mockReturnValue({
      mutate: createMutate,
      isPending: true,
    } as unknown as ReturnType<typeof useCreateAsset>)
    renderForm()

    const submit = screen.getByRole('button', { name: 'Save asset' })

    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('aria-busy', 'true')
    expect(submit).toHaveTextContent('Save asset')
    expect(submit.querySelector('svg.lucide-check')).toBeNull()
    expect(submit.querySelector('svg.animate-spin')).not.toBeNull()
  })

  it('maps a server validation error to the matching field', async () => {
    createMutate.mockImplementationOnce((_payload, options) => {
      options?.onError?.(
        new ApiError(
          'VALIDATION_ERROR',
          'Validation failed',
          ['name should not be empty'],
          400,
        ),
      )
    })
    const user = userEvent.setup()
    renderForm()

    await fillRequiredFields(user)
    await user.click(screen.getByRole('button', { name: 'Save asset' }))

    expect(
      await screen.findByText('This value is not valid.'),
    ).toBeInTheDocument()
  })
})
