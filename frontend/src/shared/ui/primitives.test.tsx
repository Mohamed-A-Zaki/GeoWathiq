import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Alert, AlertDescription, AlertTitle } from './alert'
import { Badge } from './badge'
import { Button } from './button'
import { Card, CardContent, CardHeader, CardTitle } from './card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog'
import { Field } from './field'
import { Input } from './input'
import { Skeleton } from './skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './table'
import { Textarea } from './textarea'

describe('DS-040 shared primitives', () => {
  it('renders primary and secondary buttons at 36px/30px with a 44px hit area on coarse pointers', () => {
    const { container } = render(
      <>
        <Button>Save</Button>
        <Button variant="outline" size="sm">
          Cancel
        </Button>
        <Button size="icon-sm" aria-label="Edit">
          E
        </Button>
      </>,
    )

    const buttons = container.querySelectorAll('[data-slot="button"]')
    expect(buttons[0]).toHaveClass(
      'touch-hit-area',
      'relative',
      'h-[var(--button-height-md)]',
      'rounded-[var(--button-radius)]',
    )
    expect(buttons[1]).toHaveClass('h-[var(--button-height-sm)]')
    expect(buttons[2]).toHaveClass(
      'touch-hit-area',
      'size-[var(--button-icon-size)]',
    )
  })

  it('renders badges with radius, border, size, and status variants', () => {
    render(
      <>
        <Badge variant="good">Good</Badge>
        <Badge variant="maintenance">Maintenance</Badge>
        <Badge variant="out">Out</Badge>
        <Badge variant="role">Viewer</Badge>
        <Badge variant="roleAdmin">System Admin</Badge>
      </>,
    )

    for (const variant of ['good', 'maintenance', 'out'] as const) {
      const badge = screen
        .getByText(
          variant === 'good'
            ? 'Good'
            : variant === 'maintenance'
              ? 'Maintenance'
              : 'Out',
        )
        .closest('[data-slot="badge"]')
      expect(badge).toHaveClass(
        'rounded-[var(--badge-radius)]',
        `border-[var(--badge-border-${variant})]`,
        `bg-[var(--badge-bg-${variant})]`,
        `text-[var(--badge-fg-${variant})]`,
      )
    }

    const viewer = screen.getByText('Viewer').closest('[data-slot="badge"]')
    expect(viewer).toHaveAttribute('data-variant', 'role')
    expect(viewer).toHaveClass(
      'rounded-[var(--badge-radius)]',
      'border-[var(--badge-border-role)]',
      'bg-[var(--badge-bg-role)]',
      'text-[var(--badge-fg-role)]',
    )

    const admin = screen
      .getByText('System Admin')
      .closest('[data-slot="badge"]')
    expect(admin).toHaveAttribute('data-variant', 'roleAdmin')
    expect(admin).toHaveClass(
      'rounded-[var(--badge-radius)]',
      'border-[var(--badge-border-role-admin)]',
      'bg-[var(--badge-bg-role-admin)]',
      'text-[var(--badge-fg-role-admin)]',
    )
    expect(admin).not.toHaveClass('bg-[var(--badge-bg-role)]')
  })

  it('renders alerts with DS-040 spacing and status colors', () => {
    render(
      <Alert variant="error">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>Could not save</AlertDescription>
      </Alert>,
    )

    const alert = screen.getByRole('alert')
    expect(alert).toHaveClass(
      'gap-x-[var(--alert-gap)]',
      'rounded-[var(--alert-radius)]',
      'bg-[var(--color-status-out-bg)]',
      'text-[var(--color-status-out-fg)]',
    )
  })

  it('renders DS-040 inputs and textareas with focus shadow and disabled treatment', () => {
    render(
      <>
        <Input aria-label="Name" />
        <Textarea aria-label="Notes" />
      </>,
    )

    const input = screen.getByLabelText('Name')
    expect(input).toHaveClass(
      'h-[var(--input-height-md)]',
      'rounded-[var(--input-radius)]',
      'text-[length:var(--input-font)]',
      'focus-visible:border-[var(--input-border-focus)]',
      'focus-visible:shadow-[var(--color-focus-shadow)]',
    )

    const textarea = screen.getByLabelText('Notes')
    expect(textarea).toHaveClass(
      'min-h-[var(--input-textarea-min-height)]',
      'rounded-[var(--input-radius)]',
      'focus-visible:shadow-[var(--color-focus-shadow)]',
    )
  })

  it('renders fields with label, help, counter, and error treatment', () => {
    render(
      <Field
        label="Name"
        htmlFor="name"
        required
        description="Shown on the asset."
        error="Name is required."
        counter="12 / 10"
        counterOver
      >
        <Input id="name" aria-invalid />
      </Field>,
    )

    expect(screen.getByText('Name').closest('label')).toHaveClass(
      'text-[length:var(--field-label-size)]',
      'text-[var(--field-label-fg)]',
    )
    expect(screen.getByText('Shown on the asset.')).toHaveClass(
      'text-[length:var(--field-help-size)]',
    )
    expect(screen.getByText('12 / 10')).toHaveClass(
      'text-end',
      'font-semibold',
      'text-[var(--field-counter-over-fg)]',
    )
    expect(screen.getByRole('alert')).toHaveClass(
      'text-[length:var(--field-error-size)]',
      'text-[var(--field-error-fg)]',
    )
  })

  it('renders cards with border, radius, padding, and header divider', () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Assets</CardTitle>
        </CardHeader>
        <CardContent>Body</CardContent>
      </Card>,
    )

    expect(container.querySelector('[data-slot="card"]')).toHaveClass(
      'rounded-[var(--card-radius)]',
      'border-[var(--card-border)]',
      'bg-[var(--card-bg)]',
      'shadow-[var(--card-shadow)]',
      'overflow-hidden',
    )
    expect(container.querySelector('[data-slot="card-header"]')).toHaveClass(
      'border-b',
      'px-[var(--card-head-padding-inline)]',
      'py-[var(--card-head-padding-block)]',
    )
    expect(container.querySelector('[data-slot="card-content"]')).toHaveClass(
      'px-[var(--card-pad)]',
    )
  })

  it('renders tables with header background, hairline borders, and compact cell padding', () => {
    const { container } = render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Asset</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>AST-001</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    )

    expect(container.querySelector('[data-slot="table-header"]')).toHaveClass(
      'bg-[var(--table-header-bg)]',
    )
    expect(container.querySelector('[data-slot="table-cell"]')).toHaveClass(
      'px-[var(--table-cell-padding-inline)]',
      'py-[var(--table-cell-padding-block)]',
      'text-[length:var(--table-font)]',
    )
    expect(container.querySelector('[data-slot="table-row"]')).toHaveClass(
      'border-b',
      'border-[var(--table-cell-border)]',
      'hover:bg-[var(--table-row-hover-bg)]',
    )
  })

  it('renders skeletons with the DS-040 shimmer', () => {
    const { container } = render(<Skeleton className="w-20" />)
    expect(container.querySelector('[data-slot="skeleton"]')).toHaveClass(
      'skeleton-shimmer',
      'h-[var(--skeleton-height)]',
      'rounded-[var(--skeleton-radius)]',
    )
  })

  it('renders dialogs with the protected 460px max width, overlay, and footer surface', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete asset</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline">Cancel</Button>
            <Button variant="danger">Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    )

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveClass(
      'max-w-[var(--dialog-max-width)]',
      'max-h-[90vh]',
      'rounded-[var(--dialog-radius)]',
      'shadow-[var(--dialog-shadow)]',
    )
    expect(document.querySelector('[data-slot="dialog-overlay"]')).toHaveClass(
      'z-[var(--z-overlay)]',
      'bg-[var(--color-surface-overlay)]',
    )
    expect(document.querySelector('[data-slot="dialog-footer"]')).toHaveClass(
      'rounded-b-[var(--dialog-radius)]',
      'border-t',
      'bg-[var(--dialog-foot-bg)]',
    )
  })
})
