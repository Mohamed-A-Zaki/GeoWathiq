import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { DiscardChangesDialog } from './DiscardChangesDialog'

function Harness({
  onDiscard,
  onOpenChange,
}: {
  onDiscard: () => void
  onOpenChange?: (open: boolean) => void
}) {
  const [open, setOpen] = useState(true)

  return (
    <DiscardChangesDialog
      open={open}
      onDiscard={onDiscard}
      onOpenChange={(next) => {
        onOpenChange?.(next)
        setOpen(next)
      }}
    />
  )
}

function renderDialog(onDiscard = vi.fn(), onOpenChange = vi.fn()) {
  const view = render(
    <I18nextProvider i18n={i18n}>
      <Harness onDiscard={onDiscard} onOpenChange={onOpenChange} />
    </I18nextProvider>,
  )

  return { ...view, onDiscard, onOpenChange }
}

describe('DiscardChangesDialog', () => {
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
  })

  it('shows the English title, body, destructive discard button, keep editing, and close', () => {
    renderDialog()

    const dialog = screen.getByRole('alertdialog')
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

    const discard = within(dialog).getByRole('button', {
      name: 'Discard changes',
    })
    expect(discard).toHaveAttribute('data-variant', 'destructive')
    expect(
      within(dialog).getByRole('button', { name: 'Keep editing' }),
    ).toBeEnabled()
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeEnabled()
  })

  it('shows the Arabic title, body, and actions', async () => {
    await i18n.changeLanguage('ar')
    renderDialog()

    const dialog = screen.getByRole('alertdialog')
    expect(
      within(dialog).getByRole('heading', {
        name: 'هل تريد تجاهل التغييرات غير المحفوظة؟',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'ستفقد القيم التي أدخلتها في هذا النموذج، ولا يمكن التراجع عن ذلك.',
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'تجاهل التغييرات' }),
    ).toHaveAttribute('data-variant', 'destructive')
    expect(
      within(dialog).getByRole('button', { name: 'متابعة التعديل' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'إغلاق' }),
    ).toBeInTheDocument()
  })

  it('calls onDiscard once from the confirm button and closes', async () => {
    const user = userEvent.setup()
    const { onDiscard, onOpenChange } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Discard changes' }))

    expect(onDiscard).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('closes without discarding from keep editing, close, or Escape', async () => {
    const user = userEvent.setup()
    const first = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(first.onDiscard).not.toHaveBeenCalled()
    expect(first.onOpenChange).toHaveBeenCalledWith(false)
    first.unmount()

    const second = renderDialog()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(second.onDiscard).not.toHaveBeenCalled()
    second.unmount()

    const third = renderDialog()
    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(third.onDiscard).not.toHaveBeenCalled()
  })
})
