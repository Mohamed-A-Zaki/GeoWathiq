import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'

function DialogHarness({
  onCloseAutoFocus,
}: {
  onCloseAutoFocus?: React.ComponentProps<
    typeof DialogContent
  >['onCloseAutoFocus']
}) {
  const [open, setOpen] = useState(false)

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open dialog
      </button>
      <button type="button">Outside control</button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
          <DialogHeader>
            <DialogTitle>Controlled dialog</DialogTitle>
            <DialogDescription>Opened from local state.</DialogDescription>
          </DialogHeader>
          <button type="button" onClick={() => setOpen(false)}>
            Close dialog
          </button>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function AlertDialogHarness() {
  const [open, setOpen] = useState(false)

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open alert
      </button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Controlled alert</AlertDialogTitle>
            <AlertDialogDescription>
              Opened from local state.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

describe('shared dialog focus return', () => {
  it('returns focus to the opener after Escape closes a controlled dialog', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)

    const opener = screen.getByRole('button', { name: 'Open dialog' })
    await user.click(opener)

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(opener).not.toHaveFocus()

    await user.keyboard('{Escape}')

    await waitFor(() => expect(opener).toHaveFocus())
  })

  it('returns focus to the opener after the dialog close button unmounts it', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)

    const opener = screen.getByRole('button', { name: 'Open dialog' })
    await user.click(opener)
    await user.click(
      await screen.findByRole('button', { name: 'Close dialog' }),
    )

    await waitFor(() => expect(opener).toHaveFocus())
  })

  it('returns focus to the opener after an alert dialog is cancelled', async () => {
    const user = userEvent.setup()
    render(<AlertDialogHarness />)

    const opener = screen.getByRole('button', { name: 'Open alert' })
    await user.click(opener)

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => expect(opener).toHaveFocus())
  })

  it('lets a caller onCloseAutoFocus handler take over focus', async () => {
    const user = userEvent.setup()
    const onCloseAutoFocus = vi.fn((event: Event) => {
      event.preventDefault()
      screen.getByRole('button', { name: 'Outside control' }).focus()
    })
    render(<DialogHarness onCloseAutoFocus={onCloseAutoFocus} />)

    await user.click(screen.getByRole('button', { name: 'Open dialog' }))
    await user.keyboard('{Escape}')

    await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalled())
    expect(
      screen.getByRole('button', { name: 'Outside control' }),
    ).toHaveFocus()
  })
})
