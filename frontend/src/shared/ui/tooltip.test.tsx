import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Direction } from 'radix-ui'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers'
import {
  RowActionTooltip,
  TOOLTIP_DELAY_DURATION,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './tooltip'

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

function renderTooltip(dir: 'ltr' | 'rtl' = 'ltr') {
  return render(
    <Direction.DirectionProvider dir={dir}>
      <TooltipProvider delayDuration={0}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" aria-label="Edit asset">
              Edit
            </button>
          </TooltipTrigger>
          <TooltipContent>Edit asset</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </Direction.DirectionProvider>,
  )
}

describe('shared Tooltip', () => {
  it('exposes no tooltip content while closed', () => {
    renderTooltip()

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('opens styled content above the trigger on hover and closes on pointer leave', async () => {
    const user = userEvent.setup()
    renderTooltip()

    const trigger = screen.getByRole('button', { name: 'Edit asset' })
    expect(trigger).not.toHaveAttribute('title')

    await user.hover(trigger)
    const tooltip = await screen.findByRole('tooltip')

    expect(tooltip).toHaveTextContent('Edit asset')
    expect(tooltip).toHaveAttribute('data-side', 'top')
    expect(tooltip).toHaveClass(
      'bg-[var(--color-neutral-900)]',
      'text-[var(--color-neutral-0)]',
      'rounded-[var(--radius-md)]',
      'shadow-[var(--shadow-md)]',
    )
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id)

    await user.unhover(trigger)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  it('opens on keyboard focus and closes on Escape', async () => {
    const user = userEvent.setup()
    renderTooltip()

    await user.tab()

    expect(screen.getByRole('button', { name: 'Edit asset' })).toHaveFocus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Edit asset')

    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  it('closes when the trigger loses focus', async () => {
    const user = userEvent.setup()
    renderTooltip()

    await user.tab()
    expect(await screen.findByRole('tooltip')).toBeInTheDocument()

    await user.click(document.body)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  it('renders in the right-to-left direction for Arabic and left-to-right for English', async () => {
    const user = userEvent.setup()
    const { unmount } = renderTooltip('rtl')

    await user.hover(screen.getByRole('button', { name: 'Edit asset' }))
    expect(await screen.findByRole('tooltip')).toHaveAttribute('dir', 'rtl')

    unmount()
    renderTooltip('ltr')
    await user.hover(screen.getByRole('button', { name: 'Edit asset' }))
    expect(await screen.findByRole('tooltip')).toHaveAttribute('dir', 'ltr')
  })

  it('RowActionTooltip reveals the disabled action reason from a focusable wrapper', async () => {
    const user = userEvent.setup()
    const reason =
      'You cannot disable your own account or change your own role.'

    render(
      <TooltipProvider delayDuration={0}>
        <RowActionTooltip label={reason}>
          <span tabIndex={0}>
            <button type="button" aria-label="Disable User 1" disabled>
              Disable
            </button>
          </span>
        </RowActionTooltip>
      </TooltipProvider>,
    )

    const button = screen.getByRole('button', { name: 'Disable User 1' })
    expect(button).toBeDisabled()
    expect(button).not.toHaveAttribute('title')
    const wrapper = button.parentElement as HTMLElement

    await user.hover(wrapper)
    const tooltip = await screen.findByRole('tooltip')
    expect(tooltip).toHaveTextContent(reason)
    expect(tooltip).toHaveAttribute('data-side', 'top')

    await user.unhover(wrapper)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    await user.tab()
    expect(wrapper).toHaveFocus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent(reason)
  })

  it('is mounted by AppProviders so every screen shares the provider', async () => {
    const user = userEvent.setup()

    render(
      <AppProviders>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" aria-label="Reset password">
              Reset
            </button>
          </TooltipTrigger>
          <TooltipContent>Reset password</TooltipContent>
        </Tooltip>
      </AppProviders>,
    )

    expect(TOOLTIP_DELAY_DURATION).toBeGreaterThan(0)
    await user.hover(screen.getByRole('button', { name: 'Reset password' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Reset password',
    )
  })
})
