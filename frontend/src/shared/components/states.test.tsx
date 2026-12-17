import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EmptyState } from './empty-state'
import { ErrorState } from './error-state'
import { LoadingState } from './loading-state'

describe('shared list states', () => {
  it('LoadingState announces a status label and renders hidden skeleton rows', () => {
    const { container } = render(<LoadingState label="جارٍ التحميل" rows={3} />)

    expect(screen.getByRole('status')).toHaveTextContent('جارٍ التحميل')

    const hiddenContainer = container.querySelector('[aria-hidden="true"]')
    expect(hiddenContainer).not.toBeNull()
    expect(
      hiddenContainer?.querySelectorAll('[data-slot="skeleton"]'),
    ).toHaveLength(3)
  })

  it('EmptyState renders an icon, message, and optional action', () => {
    const onClear = vi.fn()
    const { container } = render(
      <EmptyState
        message="No assets match the current filters."
        action={
          <button type="button" onClick={onClear}>
            Clear filters
          </button>
        }
      />,
    )

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('No assets match the current filters.')
    expect(status.querySelector('svg.lucide-inbox')).not.toBeNull()
    expect(container.querySelector('svg.lucide-inbox')).toHaveAttribute(
      'aria-hidden',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it('ErrorState shows an inline alert with a retry action', () => {
    const onRetry = vi.fn()

    render(
      <ErrorState
        title="Could not load accounts"
        message="Something went wrong while loading the accounts."
        retryLabel="Try again"
        onRetry={onRetry}
      />,
    )

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Could not load accounts')
    expect(alert).toHaveTextContent(
      'Something went wrong while loading the accounts.',
    )
    expect(alert.querySelector('svg.lucide-circle-alert')).not.toBeNull()
    expect(alert.className).toContain('bg-[var(--color-status-out-bg)]')

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
