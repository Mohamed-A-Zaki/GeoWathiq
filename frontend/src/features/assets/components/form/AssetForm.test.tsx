import { readFileSync } from 'node:fs'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from 'vitest'
import { useCategories } from '@/features/categories'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { ASSET_PHOTO_MAX_BYTES } from '@/shared/validation'
import {
  useCreateAsset,
  useRemoveAssetPhoto,
  useUpdateAsset,
  useUpdateAssetPhoto,
} from '../../api/asset-mutations'
import type { Asset } from '../../types'
import { AssetForm, type AssetFormProps } from './AssetForm'

vi.mock('@/features/categories', () => ({
  useCategories: vi.fn(),
}))

vi.mock('../../api/asset-mutations', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../api/asset-mutations')>()
  return {
    ...actual,
    useCreateAsset: vi.fn(),
    useUpdateAsset: vi.fn(),
    useUpdateAssetPhoto: vi.fn(),
    useRemoveAssetPhoto: vi.fn(),
  }
})

vi.mock('../location', () => ({
  LocationPicker: ({
    value,
    onChange,
    error,
  }: {
    value: { lat: number; lng: number } | null
    onChange: (value: { lat: number; lng: number }) => void
    error?: string
  }) => (
    <div data-testid="location-picker">
      <input
        aria-label="Location input"
        readOnly
        value={value ? `${value.lat},${value.lng}` : ''}
      />
      <button
        type="button"
        onClick={() => onChange({ lat: 24.7136, lng: 46.6753 })}
      >
        Set test location
      </button>
      {error ? <p role="alert">{error}</p> : null}
    </div>
  ),
  NearbyWarning: ({
    location,
    categoryId,
    excludeAssetId,
  }: {
    location: { lat: number; lng: number } | null
    categoryId?: string | null
    excludeAssetId?: string
  }) => (
    <div data-testid="nearby-warning">
      nearby:{categoryId || 'none'}:{excludeAssetId || 'none'}:
      {location ? 'set' : 'unset'}
    </div>
  ),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const CATEGORIES = [
  { id: 'cat-light', name: 'Light poles' },
  { id: 'cat-sign', name: 'Signs' },
]

const assetFormCss = readFileSync(
  'src/features/assets/components/form/asset-form.css',
  'utf8',
)

function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = assetFormCss.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))

  if (!match) {
    throw new Error(`Missing CSS rule: ${selector}`)
  }

  return match[1]
}

const asset: Asset = {
  id: 'asset-1',
  assetNumber: 'AST-000123',
  name: 'Street light 12',
  categoryId: 'cat-light',
  status: 'good',
  location: { lat: 24.7136, lng: 46.6753 },
  photoUrl: '/api/v1/photos/asset-1.jpg',
  notes: 'Near the gate',
  createdByUserId: 'user-1',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

const createMutate = vi.fn()
const updateMutate = vi.fn()
const updatePhotoMutate = vi.fn()
const removePhotoMutate = vi.fn()
const refetchCategories = vi.fn()
const createObjectURLMock = vi.fn(() => 'blob:preview-1')
const revokeObjectURLMock = vi.fn()

function mockCategories(
  overrides: Partial<{
    data: typeof CATEGORIES
    isPending: boolean
    isError: boolean
    refetch: typeof refetchCategories
  }> = {},
) {
  vi.mocked(useCategories).mockReturnValue({
    data: CATEGORIES,
    isPending: false,
    isError: false,
    refetch: refetchCategories,
    ...overrides,
  } as unknown as ReturnType<typeof useCategories>)
}

function setupMutationMocks() {
  vi.mocked(useCreateAsset).mockReturnValue({
    mutateAsync: createMutate,
  } as unknown as ReturnType<typeof useCreateAsset>)
  vi.mocked(useUpdateAsset).mockReturnValue({
    mutateAsync: updateMutate,
  } as unknown as ReturnType<typeof useUpdateAsset>)
  vi.mocked(useUpdateAssetPhoto).mockReturnValue({
    mutateAsync: updatePhotoMutate,
  } as unknown as ReturnType<typeof useUpdateAssetPhoto>)
  vi.mocked(useRemoveAssetPhoto).mockReturnValue({
    mutateAsync: removePhotoMutate,
  } as unknown as ReturnType<typeof useRemoveAssetPhoto>)
  createMutate.mockResolvedValue(asset)
  updateMutate.mockResolvedValue(asset)
  updatePhotoMutate.mockResolvedValue(asset)
  removePhotoMutate.mockResolvedValue(undefined)
}

function renderForm(
  props: AssetFormProps,
  entry = props.mode === 'edit' ? '/assets/asset-1/edit' : '/assets/new',
) {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/assets/new" element={<AssetForm {...props} />} />
          <Route path="/assets/:id/edit" element={<AssetForm {...props} />} />
          <Route path="/assets" element={<div>Assets page</div>} />
          <Route path="/login" element={<div>Login page</div>} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  )
}

function nameInput(): HTMLInputElement {
  return screen.getByLabelText(/^Asset name/) as HTMLInputElement
}

function notesInput(): HTMLTextAreaElement {
  return screen.getByLabelText(/^Notes/) as HTMLTextAreaElement
}

function photoInput(): HTMLInputElement {
  return screen.getByLabelText(/^Asset photo/) as HTMLInputElement
}

function categoryCombobox(): HTMLElement {
  return screen.getByRole('combobox', { name: /^Category/ })
}

function statusCombobox(): HTMLElement {
  return screen.getByRole('combobox', { name: /^Status/ })
}

async function selectCategory(
  user: ReturnType<typeof userEvent.setup>,
  option = 'Light poles',
) {
  await user.click(categoryCombobox())
  await user.click(await screen.findByRole('option', { name: option }))
}

async function fillValidCreateFields(
  user: ReturnType<typeof userEvent.setup>,
  values: { name?: string; notes?: string } = {},
) {
  if (values.name !== undefined) {
    fireEvent.change(nameInput(), { target: { value: values.name } })
  } else {
    await user.type(nameInput(), 'Street light 12')
  }

  if (values.notes !== undefined) {
    fireEvent.change(notesInput(), { target: { value: values.notes } })
  }

  await selectCategory(user)
  await user.click(screen.getByRole('button', { name: 'Set test location' }))
}

function selectFile(file: File) {
  fireEvent.change(photoInput(), { target: { files: [file] } })
}

describe('AssetForm', () => {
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
      value: createObjectURLMock,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURLMock,
      writable: true,
      configurable: true,
    })
  })

  beforeEach(async () => {
    vi.clearAllMocks()
    createObjectURLMock.mockReset()
    createObjectURLMock.mockReturnValue('blob:preview-1')
    revokeObjectURLMock.mockReset()
    refetchCategories.mockReset()
    createMutate.mockReset()
    updateMutate.mockReset()
    updatePhotoMutate.mockReset()
    removePhotoMutate.mockReset()
    setupMutationMocks()
    mockCategories()
    await i18n.changeLanguage('en')
  })

  it('loads create defaults, complete category options, read-only automatic fields, and a non-blocking nearby warning', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'create' })

    expect(screen.getByRole('heading', { name: 'Add new asset' })).toBeVisible()
    expect(nameInput()).toHaveValue('')
    expect(notesInput()).toHaveValue('')
    expect(screen.getByTestId('name-counter')).toHaveTextContent('0/100')
    expect(screen.getByTestId('notes-counter')).toHaveTextContent('0/1000')
    expect(statusCombobox()).toHaveTextContent('Good')
    expect(categoryCombobox()).toHaveTextContent('Select a category')

    expect(screen.getByTestId('asset-number-readonly')).toHaveTextContent('—')
    expect(screen.getByTestId('registration-date-readonly')).toHaveTextContent(
      'Automatic, Gregorian date in Riyadh time',
    )
    expect(
      screen.getByTestId('registration-date-readonly'),
    ).not.toHaveTextContent('—')
    expect(screen.queryByLabelText(/Asset number/i)).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText(/Registration date/i),
    ).not.toBeInTheDocument()
    expect(document.querySelector('input[name="assetNumber"]')).toBeNull()
    expect(document.querySelector('input[name="createdAt"]')).toBeNull()

    expect(screen.getByTestId('nearby-warning')).toHaveTextContent(
      'nearby:none:none:unset',
    )
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()

    await user.click(categoryCombobox())
    expect(
      await screen.findByRole('option', { name: 'Light poles' }),
    ).toBeVisible()
    expect(screen.getByRole('option', { name: 'Signs' })).toBeVisible()

    await user.keyboard('{Escape}')
    await user.click(statusCombobox())
    expect(await screen.findByRole('option', { name: 'Good' })).toBeVisible()
    expect(
      screen.getByRole('option', { name: 'Needs maintenance' }),
    ).toBeVisible()
    expect(screen.getByRole('option', { name: 'Out of service' })).toBeVisible()
  })

  it('requires a category with a localized error and focuses the category control', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'create' })

    await user.type(nameInput(), 'Street light 12')
    await user.click(screen.getByRole('button', { name: 'Set test location' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Category is required')).toBeInTheDocument()
    expect(categoryCombobox()).toHaveFocus()
    expect(createMutate).not.toHaveBeenCalled()
  })

  it('requires an in-Kingdom location and focuses the location input', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'create' })

    await user.type(nameInput(), 'Street light 12')
    await selectCategory(user)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText('Set a location inside Saudi Arabia'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Location input')).toHaveFocus()
    expect(createMutate).not.toHaveBeenCalled()
  })

  it('blocks whitespace-only and 101-code-point names, then accepts 100 code points', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'create' })

    fireEvent.change(nameInput(), { target: { value: '   ' } })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(
      await screen.findByText('Asset name is required (up to 100 characters)'),
    ).toBeInTheDocument()
    expect(nameInput()).toHaveFocus()
    expect(createMutate).not.toHaveBeenCalled()

    const tooLong = '😀'.repeat(101)
    fireEvent.change(nameInput(), { target: { value: tooLong } })
    expect(screen.getByTestId('name-counter')).toHaveTextContent('101/100')
    expect(screen.getByTestId('name-counter')).toHaveClass(
      'asset-form__counter--over',
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(
      await screen.findByText('Asset name must be 100 characters or fewer'),
    ).toBeInTheDocument()
    expect(nameInput()).toHaveFocus()
    expect(createMutate).not.toHaveBeenCalled()

    const maxName = '😀'.repeat(100)
    fireEvent.change(nameInput(), { target: { value: maxName } })
    expect(screen.getByTestId('name-counter')).toHaveTextContent('100/100')
    expect(screen.getByTestId('name-counter')).not.toHaveClass(
      'asset-form__counter--over',
    )

    await selectCategory(user)
    await user.click(screen.getByRole('button', { name: 'Set test location' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledTimes(1)
    })
    expect(createMutate).toHaveBeenCalledWith({
      name: maxName,
      categoryId: 'cat-light',
      status: 'good',
      location: { lat: 24.7136, lng: 46.6753 },
      notes: null,
    })
    expect(toast.success).toHaveBeenCalledWith('Asset saved successfully')
    expect(await screen.findByText('Assets page')).toBeInTheDocument()
  })

  it('shows over-limit notes state, blocks submission, and updates the counter', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'create' })

    await user.type(nameInput(), 'Street light 12')
    await selectCategory(user)
    await user.click(screen.getByRole('button', { name: 'Set test location' }))

    fireEvent.change(notesInput(), { target: { value: 'n'.repeat(1001) } })
    expect(screen.getByTestId('notes-counter')).toHaveTextContent('1001/1000')
    expect(screen.getByTestId('notes-counter')).toHaveClass(
      'asset-form__counter--over',
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(
      await screen.findByText('Notes must be 1,000 characters or fewer'),
    ).toBeInTheDocument()
    expect(notesInput()).toHaveFocus()
    expect(createMutate).not.toHaveBeenCalled()

    fireEvent.change(notesInput(), { target: { value: 'Valid notes' } })
    await waitFor(() => {
      expect(screen.getByTestId('notes-counter')).toHaveTextContent('11/1000')
    })
    expect(screen.getByTestId('notes-counter')).not.toHaveClass(
      'asset-form__counter--over',
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledWith({
        name: 'Street light 12',
        categoryId: 'cat-light',
        status: 'good',
        location: { lat: 24.7136, lng: 46.6753 },
        notes: 'Valid notes',
      })
    })
  })

  it('prefills edit mode with read-only automatic fields and saves a status-only JSON patch', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'edit', asset })

    expect(screen.getByRole('heading', { name: 'Edit asset' })).toBeVisible()
    expect(screen.getAllByText('AST-000123').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('11/12/2026').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByTestId('asset-number-readonly')).toHaveTextContent(
      'AST-000123',
    )
    expect(screen.getByTestId('registration-date-readonly')).toHaveTextContent(
      '11/12/2026',
    )
    expect(
      screen.getByTestId('registration-date-readonly'),
    ).not.toHaveTextContent('Automatic, Gregorian date in Riyadh time')

    expect(nameInput()).toHaveValue('Street light 12')
    expect(notesInput()).toHaveValue('Near the gate')
    expect(categoryCombobox()).toHaveTextContent('Light poles')
    expect(statusCombobox()).toHaveTextContent('Good')
    expect(screen.getByLabelText('Location input')).toHaveValue(
      '24.7136,46.6753',
    )
    expect(screen.getByTestId('nearby-warning')).toHaveTextContent(
      'nearby:cat-light:asset-1:set',
    )
    expect(screen.queryByLabelText(/Asset number/i)).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText(/Registration date/i),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText(
        'Automatic, Gregorian date in Riyadh time · Generated automatically and read-only',
      ),
    ).toBeInTheDocument()

    await user.click(statusCombobox())
    await user.click(
      await screen.findByRole('option', { name: 'Needs maintenance' }),
    )
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(updateMutate).toHaveBeenCalledTimes(1)
    })
    const payload = updateMutate.mock.calls[0][0] as Record<string, unknown>
    expect(payload).toEqual({
      id: 'asset-1',
      status: 'needs_maintenance',
    })
    expect(payload).not.toHaveProperty('assetNumber')
    expect(payload).not.toHaveProperty('createdAt')
    expect(payload).not.toHaveProperty('photo')
    expect(updatePhotoMutate).not.toHaveBeenCalled()
    expect(removePhotoMutate).not.toHaveBeenCalled()
    expect(createMutate).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith('Asset saved successfully')
    expect(await screen.findByText('Assets page')).toBeInTheDocument()
  })

  it('previews and submits a valid photo once at the 5 MiB boundary', async () => {
    const user = userEvent.setup()
    const maxPhoto = new File(
      [new ArrayBuffer(ASSET_PHOTO_MAX_BYTES)],
      'max.jpg',
      { type: 'image/jpeg' },
    )
    renderForm({ mode: 'create' })

    selectFile(maxPhoto)

    expect(createObjectURLMock).toHaveBeenCalledWith(maxPhoto)
    expect(screen.getByAltText('Asset photo preview')).toBeInTheDocument()
    expect(screen.getByText('max.jpg')).toBeInTheDocument()
    expect(createMutate).not.toHaveBeenCalled()

    await fillValidCreateFields(user)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledTimes(1)
    })
    const payload = createMutate.mock.calls[0][0] as Record<string, unknown>
    expect(payload.photo).toBe(maxPhoto)
    expect(Object.keys(payload).filter((key) => key === 'photo')).toHaveLength(
      1,
    )
  })

  it('rejects oversized and wrong-type photos before upload and keeps prior values', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'create' })

    const tooLarge = new File(
      [new ArrayBuffer(ASSET_PHOTO_MAX_BYTES + 1)],
      'too-large.jpg',
      { type: 'image/jpeg' },
    )
    selectFile(tooLarge)

    expect(await screen.findByText('Photo exceeds 5 MB')).toBeInTheDocument()
    expect(createObjectURLMock).not.toHaveBeenCalled()
    expect(screen.queryByAltText('Asset photo preview')).not.toBeInTheDocument()

    const wrongType = new File(['hello'], 'notes.txt', {
      type: 'text/plain',
    })
    selectFile(wrongType)

    expect(
      await screen.findByText('File must be JPG or PNG'),
    ).toBeInTheDocument()
    expect(createObjectURLMock).not.toHaveBeenCalled()

    await fillValidCreateFields(user, { name: 'Street light 12' })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledTimes(1)
    })
    const payload = createMutate.mock.calls[0][0] as Record<string, unknown>
    expect(payload).not.toHaveProperty('photo')
  })

  it('revokes object URLs when replacing a selected photo and on unmount', () => {
    createObjectURLMock
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:second')
    const { unmount } = renderForm({ mode: 'create' })

    const first = new File(['first'], 'first.png', { type: 'image/png' })
    const second = new File(['second'], 'second.png', { type: 'image/png' })

    selectFile(first)
    expect(screen.getByText('first.png')).toBeInTheDocument()

    selectFile(second)
    expect(screen.getByText('second.png')).toBeInTheDocument()
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:first')

    unmount()
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:second')
  })

  it('replaces or removes an existing edit photo only when the selection changed', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'edit', asset })

    const replacement = new File(['replacement'], 'replacement.png', {
      type: 'image/png',
    })
    selectFile(replacement)
    expect(screen.getByText('replacement.png')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(updatePhotoMutate).toHaveBeenCalledTimes(1)
    })
    expect(updatePhotoMutate).toHaveBeenCalledWith({
      id: 'asset-1',
      photo: replacement,
    })
    expect(updateMutate).not.toHaveBeenCalled()
    expect(removePhotoMutate).not.toHaveBeenCalled()
    expect(await screen.findByText('Assets page')).toBeInTheDocument()
  })

  it('removes an existing photo in edit mode without sending a photo upload', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'edit', asset })

    await user.click(screen.getByRole('button', { name: 'Remove photo' }))
    expect(screen.queryByAltText('Asset photo preview')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Choose photo/ }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(removePhotoMutate).toHaveBeenCalledTimes(1)
    })
    expect(removePhotoMutate).toHaveBeenCalledWith('asset-1')
    expect(updateMutate).not.toHaveBeenCalled()
    expect(updatePhotoMutate).not.toHaveBeenCalled()
    expect(await screen.findByText('Assets page')).toBeInTheDocument()
  })

  it('shows localized inline server field errors, focuses the first, and keeps values', async () => {
    const user = userEvent.setup()
    createMutate.mockRejectedValueOnce(
      new ApiError(
        'VALIDATION_ERROR',
        'Validation failed',
        [
          {
            field: 'name',
            code: 'ASSET_NAME_LENGTH',
            message: 'name too long',
          },
          {
            field: 'categoryId',
            code: 'INVALID_CATEGORY',
            message: 'category missing',
          },
          {
            field: 'location.latitude',
            code: 'LOCATION_OUTSIDE_KSA',
            message: 'outside',
          },
          {
            field: 'notes',
            code: 'ASSET_NOTES_LENGTH',
            message: 'notes too long',
          },
        ],
        400,
      ),
    )
    renderForm({ mode: 'create' })

    await fillValidCreateFields(user, {
      name: 'Street light 12',
      notes: 'Valid notes',
    })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText('Asset name must be 100 characters or fewer'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('The selected category no longer exists.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Set a location inside Saudi Arabia'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Notes must be 1,000 characters or fewer'),
    ).toBeInTheDocument()
    expect(nameInput()).toHaveValue('Street light 12')
    expect(notesInput()).toHaveValue('Valid notes')
    expect(nameInput()).toHaveFocus()
    expect(screen.queryByText('Assets page')).not.toBeInTheDocument()
  })

  it('maps top-level photo and category server codes to inline field errors', async () => {
    const user = userEvent.setup()
    createMutate.mockRejectedValueOnce(
      new ApiError('PHOTO_TOO_LARGE', 'Photo is too large', undefined, 413),
    )
    renderForm({ mode: 'create' })

    await fillValidCreateFields(user)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Photo exceeds 5 MB')).toBeInTheDocument()
    expect(screen.queryByText('Assets page')).not.toBeInTheDocument()
    expect(nameInput()).toHaveValue('Street light 12')
  })

  it('shows a localized top error for generic server failures and keeps values', async () => {
    const user = userEvent.setup()
    createMutate.mockRejectedValueOnce(
      new ApiError('INTERNAL_SERVER_ERROR', 'Server error', undefined, 500),
    )
    renderForm({ mode: 'create' })

    await fillValidCreateFields(user, { name: 'Street light 12' })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText('The server encountered an error. Try again.'),
    ).toBeInTheDocument()
    expect(nameInput()).toHaveValue('Street light 12')
    expect(screen.queryByText('Assets page')).not.toBeInTheDocument()
  })

  it('redirects to /login on a 401 save response', async () => {
    const user = userEvent.setup()
    createMutate.mockRejectedValueOnce(
      new ApiError('UNAUTHORIZED', 'Unauthorized', undefined, 401),
    )
    renderForm({ mode: 'create' })

    await fillValidCreateFields(user)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Login page')).toBeInTheDocument()
  })

  it('shows the localized not-authorized view on a 403 save response', async () => {
    const user = userEvent.setup()
    createMutate.mockRejectedValueOnce(
      new ApiError('FORBIDDEN', 'Forbidden', undefined, 403),
    )
    renderForm({ mode: 'create' })

    await fillValidCreateFields(user)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByRole('heading', { name: 'Not authorized' }),
    ).toBeInTheDocument()
  })

  it('leaves immediately from cancel without a dialog when the form is clean', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'create' })

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await screen.findByText('Assets page')).toBeInTheDocument()
  })

  it('opens the styled discard dialog, keeps the form on keep editing and Escape, and leaves on confirm', async () => {
    const user = userEvent.setup()
    renderForm({ mode: 'create' })

    await user.type(nameInput(), 'Unsaved light')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(
      within(dialog).getByRole('heading', {
        name: 'Discard unsaved changes?',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'The values you entered in this form will be lost. This cannot be undone.',
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Discard changes' }),
    ).toHaveAttribute('data-variant', 'destructive')

    await user.click(
      within(dialog).getByRole('button', { name: 'Keep editing' }),
    )
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(nameInput()).toHaveValue('Unsaved light')
    expect(screen.queryByText('Assets page')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(nameInput()).toHaveValue('Unsaved light')
    expect(screen.queryByText('Assets page')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(
      await screen.findByRole('button', { name: 'Discard changes' }),
    )
    expect(await screen.findByText('Assets page')).toBeInTheDocument()
    expect(createMutate).not.toHaveBeenCalled()
  })

  it('opens the discard dialog for dirty back navigation and for the edit form', async () => {
    const user = userEvent.setup()
    const create = renderForm({ mode: 'create' })

    await user.type(nameInput(), 'Unsaved light')
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(nameInput()).toHaveValue('Unsaved light')
    create.unmount()

    renderForm({ mode: 'edit', asset })
    await user.type(nameInput(), ' updated')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
    expect(await screen.findByText('Assets page')).toBeInTheDocument()
    expect(updateMutate).not.toHaveBeenCalled()
  })

  it('shows category loading and error states with retry', async () => {
    const user = userEvent.setup()
    mockCategories({ data: [], isError: true })
    renderForm({ mode: 'create' })

    expect(
      screen.getByText('Could not load the categories.'),
    ).toBeInTheDocument()
    expect(categoryCombobox()).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetchCategories).toHaveBeenCalledTimes(1)
  })

  it('shows the category loading placeholder while options load', () => {
    mockCategories({ data: [], isPending: true })
    renderForm({ mode: 'create' })

    expect(categoryCombobox()).toBeDisabled()
    expect(categoryCombobox()).toHaveTextContent('Loading categories…')
  })

  it('shows the localized automatic hint in the create-mode registration-date field without changing the asset-number fallback', async () => {
    renderForm({ mode: 'create' })

    const englishField = screen.getByTestId('registration-date-readonly')
    expect(englishField).toHaveTextContent(
      'Automatic, Gregorian date in Riyadh time',
    )
    expect(englishField).not.toHaveTextContent('—')
    expect(screen.getByTestId('asset-number-readonly')).toHaveTextContent('—')

    await i18n.changeLanguage('ar')

    const arabicField = screen.getByTestId('registration-date-readonly')
    expect(arabicField).toHaveTextContent('تلقائي، تاريخ ميلادي بتوقيت الرياض')
    expect(arabicField).not.toHaveTextContent('—')
    expect(screen.getByTestId('asset-number-readonly')).toHaveTextContent('—')
  })

  it('renders the Arabic form copy and supports Arabic interaction labels', async () => {
    await i18n.changeLanguage('ar')
    renderForm({ mode: 'create' })

    expect(
      screen.getByRole('heading', { name: 'إضافة أصل جديد' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^اسم الأصل/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'حفظ' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'إلغاء' })).toBeEnabled()
    expect(screen.getByRole('combobox', { name: 'الحالة' })).toHaveTextContent(
      'بحالة جيدة',
    )
    expect(screen.getByRole('combobox', { name: 'التصنيف' })).toHaveTextContent(
      'اختر تصنيفاً',
    )
    expect(screen.getByTestId('name-counter')).toHaveTextContent('0/100')
    expect(screen.getByTestId('notes-counter')).toHaveTextContent('0/1000')
  })

  it('matches the DS-040 asset form layout and responsive CSS contract', () => {
    const layout = cssRule('.asset-form__layout')
    expect(layout).toMatch(/display:\s*grid/)
    expect(layout).toMatch(/grid-template-columns:\s*1\.25fr 0\.85fr/)
    expect(layout).toMatch(/gap:\s*14px/)

    const card = cssRule('.asset-form__card')
    expect(card).toMatch(/padding:\s*16px/)
    expect(card).toMatch(/border:\s*1px solid var\(--color-border-default\)/)
    expect(card).toMatch(/border-radius:\s*var\(--radius-lg\)/)

    const photoDrop = cssRule('.asset-form__photo-drop')
    expect(photoDrop).toMatch(
      /border:\s*1\.5px dashed var\(--color-neutral-300\)/,
    )
    expect(photoDrop).toMatch(/background-color:\s*var\(--color-neutral-50\)/)

    const preview = cssRule('.asset-form__photo-preview')
    expect(preview).toMatch(/display:\s*flex/)
    expect(preview).toMatch(/gap:\s*10px/)

    const thumb = cssRule('.asset-form__photo-thumb')
    expect(thumb).toMatch(/width:\s*52px/)
    expect(thumb).toMatch(/height:\s*52px/)

    expect(assetFormCss).toMatch(
      /@media \(max-width: 980px\)\s*\{\s*\.asset-form__layout\s*\{[^}]*grid-template-columns:\s*1fr/,
    )
    expect(assetFormCss).toMatch(
      /@media \(max-width: 640px\)\s*\{\s*\.asset-form__grid\s*\{[^}]*grid-template-columns:\s*1fr/,
    )
  })
})

// Keep the mock variable typed for strict isolated-module checks.
const _typedMocks: Mock[] = [
  createMutate,
  updateMutate,
  updatePhotoMutate,
  removePhotoMutate,
]
void _typedMocks
