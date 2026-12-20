/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { PaginationControls, pageItems } from './PaginationControls'

const themeCss = readFileSync('src/styles/theme.css', 'utf8')

function labelsForCurrentLanguage() {
  return {
    label: i18n.t('pagination.label', { ns: 'common' }),
    previous: i18n.t('pagination.previous', { ns: 'common' }),
    next: i18n.t('pagination.next', { ns: 'common' }),
    goToPage: (page: number) =>
      i18n.t('pagination.goToPage', { ns: 'common', page }),
  }
}

const RANGE = { from: 91, to: 100, total: 250 }

describe('PaginationControls', () => {
  afterEach(async () => {
    await i18n.changeLanguage('ar')
  })

  it('builds numbered page items with ellipses for long page sets', () => {
    expect(pageItems(10, 25)).toEqual([
      1,
      'ellipsis',
      9,
      10,
      11,
      'ellipsis',
      25,
    ])
    expect(pageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(pageItems(1, 25)).toEqual([1, 2, 'ellipsis', 25])
    expect(pageItems(25, 25)).toEqual([1, 'ellipsis', 24, 25])
  })

  it('renders page 10 of 25 with range, numbered buttons, ellipses, and LTR order', async () => {
    await i18n.changeLanguage('en')
    const onPageChange = vi.fn()

    render(
      <PaginationControls
        page={10}
        pageCount={25}
        onPageChange={onPageChange}
        range={RANGE}
        labels={labelsForCurrentLanguage()}
      />,
    )

    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.getByText('Showing 91–100 of 250')).toBeInTheDocument()

    const nav = screen.getByRole('navigation', { name: 'Pagination' })
    const buttons = within(nav).getAllByRole('button')

    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Previous page',
      'Go to page 1',
      'Go to page 9',
      'Go to page 10',
      'Go to page 11',
      'Go to page 25',
      'Next page',
    ])
    expect(buttons.slice(1, -1).map((button) => button.textContent)).toEqual([
      '1',
      '9',
      '10',
      '11',
      '25',
    ])
    expect(
      within(nav).getByRole('button', { name: 'Go to page 10' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getAllByText('More pages')).toHaveLength(2)
    expect(
      nav.querySelectorAll('[data-slot="pagination-ellipsis"]'),
    ).toHaveLength(2)

    const previous = within(nav).getByRole('button', {
      name: 'Previous page',
    })
    const next = within(nav).getByRole('button', { name: 'Next page' })
    expect(previous.querySelector('.lucide-chevron-left')).not.toBeNull()
    expect(next.querySelector('.lucide-chevron-right')).not.toBeNull()

    fireEvent.click(next)
    expect(onPageChange).toHaveBeenCalledWith(11)
    fireEvent.click(within(nav).getByRole('button', { name: 'Go to page 1' }))
    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it('mirrors previous/next chevrons and keeps previous at the reading-start side in RTL', async () => {
    await i18n.changeLanguage('ar')
    const onPageChange = vi.fn()

    const { container } = render(
      <PaginationControls
        page={10}
        pageCount={25}
        onPageChange={onPageChange}
        range={RANGE}
        labels={labelsForCurrentLanguage()}
      />,
    )

    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByText('عرض 91–100 من 250')).toBeInTheDocument()

    const nav = screen.getByRole('navigation', { name: 'ترقيم الصفحات' })
    const buttons = within(nav).getAllByRole('button')
    const previous = buttons[0]
    const next = buttons[buttons.length - 1]

    expect(previous).toHaveAccessibleName('الصفحة السابقة')
    expect(next).toHaveAccessibleName('الصفحة التالية')
    expect(previous.querySelector('.lucide-chevron-right')).not.toBeNull()
    expect(next.querySelector('.lucide-chevron-left')).not.toBeNull()
    expect(within(nav).getAllByText('المزيد من الصفحات')).toHaveLength(2)
    expect(within(nav).getByText('10')).toHaveAttribute('aria-current', 'page')

    for (const button of buttons) {
      for (const match of button.className.matchAll(/var\((--[a-z0-9-]+)\)/g)) {
        expect(themeCss).toContain(`${match[1]}:`)
      }
    }
    expect(container.querySelector('nav')).not.toBeNull()
  })

  it('shows the range line for a single page but renders no nav controls', async () => {
    await i18n.changeLanguage('en')

    render(
      <PaginationControls
        page={1}
        pageCount={1}
        onPageChange={vi.fn()}
        range={{ from: 1, to: 1, total: 1 }}
        labels={labelsForCurrentLanguage()}
      />,
    )

    expect(screen.getByText('Showing 1–1 of 1')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('hides the range line when there is no data', async () => {
    await i18n.changeLanguage('en')

    render(
      <PaginationControls
        page={1}
        pageCount={1}
        onPageChange={vi.fn()}
        range={{ from: 0, to: 0, total: 0 }}
        labels={labelsForCurrentLanguage()}
      />,
    )

    expect(screen.queryByText(/Showing/)).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
  })
})
