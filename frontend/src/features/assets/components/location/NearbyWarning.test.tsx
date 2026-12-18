import { render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useNearbyAssets, type NearbyAssetItem } from '../../api/nearby-assets'
import type { AssetLocation } from '../../types'
import { NearbyWarning, type NearbyWarningProps } from './NearbyWarning'

vi.mock('../../api/nearby-assets', () => ({
  useNearbyAssets: vi.fn(),
}))

const CATEGORY_ID = '0192f3a4-2222-7000-8000-000000000002'
const EDIT_ASSET_ID = '0192f3a4-1111-7000-8000-000000000001'
const LOCATION: AssetLocation = { lat: 24.7136, lng: 46.6753 }
const PARAMS = {
  latitude: LOCATION.lat,
  longitude: LOCATION.lng,
  categoryId: CATEGORY_ID,
  excludeAssetId: EDIT_ASSET_ID,
}

const MATCHES: NearbyAssetItem[] = [
  {
    id: '0192f3a4-4444-7000-8000-000000000004',
    assetNumber: 'AST-000010',
    name: 'Street light 10',
    distanceMeters: 6.4,
  },
  {
    id: '0192f3a4-5555-7000-8000-000000000005',
    assetNumber: 'AST-000011',
    name: 'Street light 11',
    distanceMeters: 9.5,
  },
]

function setNearby(overrides: Record<string, unknown> = {}) {
  vi.mocked(useNearbyAssets).mockReturnValue({
    rawReady: true,
    params: PARAMS,
    isDebouncing: false,
    isPending: false,
    isError: false,
    data: [],
    ...overrides,
  } as unknown as ReturnType<typeof useNearbyAssets>)
}

function renderWarning(props: Partial<NearbyWarningProps> = {}) {
  return render(
    <I18nextProvider i18n={i18n}>
      <NearbyWarning
        location={LOCATION}
        categoryId={CATEGORY_ID}
        excludeAssetId={EDIT_ASSET_ID}
        {...props}
      />
      <button type="button">Save</button>
    </I18nextProvider>,
  )
}

describe('NearbyWarning', () => {
  beforeEach(async () => {
    vi.mocked(useNearbyAssets).mockReset()
    setNearby()
    await i18n.changeLanguage('en')
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('shows an idle notice before location and category are ready', () => {
    setNearby({
      rawReady: false,
      params: null,
      data: undefined,
    })

    renderWarning({ location: null, categoryId: null })

    expect(useNearbyAssets).toHaveBeenCalledWith({
      location: null,
      categoryId: null,
      excludeAssetId: EDIT_ASSET_ID,
      debounceMs: undefined,
    })
    expect(screen.getByRole('status')).toHaveTextContent(
      'Select a category and place the location on the map to check for nearby assets.',
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('shows a non-blocking checking notice while debouncing or loading', () => {
    setNearby({
      isDebouncing: true,
      isPending: true,
      data: undefined,
    })
    const { rerender } = renderWarning()

    expect(screen.getByRole('status')).toHaveTextContent(
      'Checking for nearby same-category assets…',
    )

    setNearby({
      isDebouncing: false,
      isPending: true,
      data: undefined,
    })
    rerender(
      <I18nextProvider i18n={i18n}>
        <NearbyWarning
          location={LOCATION}
          categoryId={CATEGORY_ID}
          excludeAssetId={EDIT_ASSET_ID}
        />
        <button type="button">Save</button>
      </I18nextProvider>,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Checking for nearby same-category assets…',
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('shows the clear empty state when no same-category asset is within 10 metres', () => {
    setNearby({ data: [] })

    renderWarning()

    expect(screen.getByRole('status')).toHaveTextContent(
      'No same-category assets within 10 metres',
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('shows a non-blocking notice when the nearby request fails', () => {
    setNearby({
      isError: true,
      isPending: false,
      data: undefined,
    })

    renderWarning()

    expect(screen.getByRole('status')).toHaveTextContent(
      'Could not check nearby assets. You can still save.',
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('lists matching assets with number, name, distance, and save remains enabled', () => {
    setNearby({ data: MATCHES })

    renderWarning()

    const warning = screen.getByRole('status')
    expect(warning).toHaveTextContent(
      'Warning: nearby asset in the same category',
    )
    expect(warning).toHaveTextContent(
      '2 asset(s) in the same category are within 6.4 m. You can still save.',
    )
    expect(warning).toHaveTextContent('AST-000010')
    expect(warning).toHaveTextContent('Street light 10')
    expect(warning).toHaveTextContent('6.4 m')
    expect(warning).toHaveTextContent('AST-000011')
    expect(warning).toHaveTextContent('Street light 11')
    expect(warning).toHaveTextContent('9.5 m')
    expect(screen.getByText('AST-000010')).not.toHaveAttribute('dir')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
    expect(useNearbyAssets).toHaveBeenCalledWith({
      location: LOCATION,
      categoryId: CATEGORY_ID,
      excludeAssetId: EDIT_ASSET_ID,
      debounceMs: undefined,
    })
  })

  it('forwards a custom debounce delay to the nearby hook', () => {
    renderWarning({ debounceMs: 450 })

    expect(useNearbyAssets).toHaveBeenCalledWith(
      expect.objectContaining({ debounceMs: 450 }),
    )
  })

  it('renders the localized Arabic warning in RTL mode', async () => {
    await i18n.changeLanguage('ar')
    setNearby({ data: [MATCHES[0]] })

    renderWarning()

    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByRole('status')).toHaveTextContent(
      'تنبيه: أصل قريب من نفس التصنيف',
    )
    expect(screen.getByText('AST-000010')).toBeInTheDocument()
    expect(screen.getByText('AST-000010')).not.toHaveAttribute('dir')
    expect(screen.getByText('Street light 10')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })
})
