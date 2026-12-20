import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { Toaster } from './sonner'
import { toast } from './toast'

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  window.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof window.ResizeObserver
})

afterEach(() => {
  act(() => {
    toast.dismiss()
  })
})

describe('shared Toaster', () => {
  it('renders the always-visible fitted close button with the DS-044 classes and localized label', async () => {
    render(
      <Toaster
        dir="ltr"
        position="bottom-right"
        closeButtonAriaLabel="Dismiss notification"
        containerAriaLabel="Notifications"
      />,
    )

    act(() => {
      toast.success('Account saved')
    })

    const close = await screen.findByRole('button', {
      name: 'Dismiss notification',
    })
    expect(close).toHaveAttribute('data-close-button')
    expect(close.className).toContain('!start-auto')
    expect(close.className).toContain('!end-[var(--toast-close-inset)]')
    expect(close.className).toContain('!top-1/2')
    expect(close.className).toContain('![transform:translateY(-50%)]')
    expect(close.className).toContain('!size-[var(--toast-close-size)]')
    expect(close.className).toContain('!rounded-full')
    expect(close.className).toContain('!border-0')
    expect(close.className).toContain('!bg-[var(--toast-close-bg)]')
    expect(close.className).toContain('!text-[var(--toast-close-fg)]')
    expect(close.className).toContain('hover:!bg-[var(--toast-close-bg-hover)]')
    expect(close.className).toContain(
      'hover:!text-[var(--toast-close-fg-hover)]',
    )
    expect(close.className).toContain(
      'focus-visible:!bg-[var(--toast-close-bg-hover)]',
    )
    expect(close.className).toContain(
      'focus-visible:!shadow-[0_0_0_2px_var(--toast-close-focus-ring)]',
    )

    const toastEl = close.closest('[data-sonner-toast]')
    expect(toastEl).not.toBeNull()
    expect(toastEl?.className).toContain('!ps-[14px]')
    expect(toastEl?.className).toContain('!pe-[var(--toast-close-reserve)]')
    expect(toastEl?.className).toContain('!py-[10px]')
  })

  it('dismisses a toast through the close button and mirrors the logical end edge in RTL', async () => {
    const user = userEvent.setup()
    render(
      <Toaster
        dir="rtl"
        position="bottom-left"
        closeButtonAriaLabel="إغلاق الإشعار"
        containerAriaLabel="الإشعارات"
      />,
    )

    act(() => {
      toast.error('فشل الحفظ')
    })

    const close = await screen.findByRole('button', {
      name: 'إغلاق الإشعار',
    })
    expect(screen.getByText('فشل الحفظ')).toBeInTheDocument()
    // Logical inline-end positioning and the toast reserve keep the control
    // at the mirrored edge in RTL without physical left/right classes.
    expect(close.className).toContain('!end-[var(--toast-close-inset)]')
    expect(close.className).toContain('!start-auto')
    expect(close.className).not.toMatch(/(^|\s)!?(left|right)-/)
    const toaster = close.closest('[data-sonner-toaster]')
    expect(toaster).toHaveAttribute('dir', 'rtl')

    await user.click(close)
    await waitFor(() => {
      expect(screen.queryByText('فشل الحفظ')).not.toBeInTheDocument()
    })
  })
})
