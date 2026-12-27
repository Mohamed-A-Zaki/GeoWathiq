import type { ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n'
import { MessageBubble } from './MessageBubble'

function renderWithI18n(ui: ReactElement) {
  return render(<I18nextProvider i18n={i18n}>{ui}</I18nextProvider>)
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('MessageBubble', () => {
  it('aligns assistant bubbles inline-start with avatar and user bubbles inline-end with their surface tokens', () => {
    const { container } = renderWithI18n(
      <>
        <MessageBubble role="assistant" content="Assistant reply" />
        <MessageBubble role="user" content="User question" />
      </>,
    )

    const bubbles = container.querySelectorAll('[data-slot="message-bubble"]')
    const assistant = bubbles[0] as HTMLElement
    const user = bubbles[1] as HTMLElement

    expect(assistant).toHaveAttribute('data-role', 'assistant')
    expect(assistant.className).toContain('justify-start')
    expect(assistant.className).toContain('items-start')
    expect(user).toHaveAttribute('data-role', 'user')
    expect(user.className).toContain('justify-end')

    expect(
      assistant.querySelector('[data-slot="assistant-avatar"]'),
    ).not.toBeNull()
    expect(
      assistant.querySelector('[data-slot="assistant-avatar"] svg'),
    ).not.toBeNull()
    expect(user.querySelector('[data-slot="assistant-avatar"]')).toBeNull()

    const assistantColumn = assistant.querySelector(
      '[data-slot="message-column"]',
    ) as HTMLElement
    const userColumn = user.querySelector(
      '[data-slot="message-column"]',
    ) as HTMLElement
    for (const column of [assistantColumn, userColumn]) {
      expect(column.className).toContain(
        'max-w-[var(--assistant-bubble-max-width)]',
      )
      expect(column.className).toContain(
        'max-[640px]:max-w-[var(--assistant-bubble-max-width-mobile)]',
      )
      expect(column.className).toContain('min-w-0')
    }

    const assistantSurface = assistant.querySelector(
      '[data-slot="bubble-surface"]',
    ) as HTMLElement
    const userSurface = user.querySelector(
      '[data-slot="bubble-surface"]',
    ) as HTMLElement
    expect(assistantSurface.className).toContain(
      'bg-[var(--assistant-bubble-assistant-bg)]',
    )
    expect(assistantSurface.className).toContain(
      'border-[var(--assistant-bubble-assistant-border)]',
    )
    expect(assistantSurface.className).toContain(
      'p-[var(--assistant-bubble-padding)]',
    )
    expect(assistantSurface.className).toContain(
      'rounded-[var(--assistant-bubble-radius)]',
    )
    expect(userSurface.className).toContain(
      'bg-[var(--assistant-bubble-user-bg)]',
    )
    expect(userSurface.className).toContain(
      'border-[var(--assistant-bubble-user-border)]',
    )

    expect(screen.getByText('AI assistant')).toBeInTheDocument()
    expect(screen.getByText('You')).toBeInTheDocument()
    expect(screen.getByText('Assistant reply')).toBeInTheDocument()
    expect(screen.getByText('User question')).toBeInTheDocument()
  })

  it('renders the timestamp through the shared Riyadh formatter with a time element', () => {
    const { container, rerender } = renderWithI18n(
      <MessageBubble
        role="assistant"
        content="Dated reply"
        createdAt="2026-12-17T08:00:00.000Z"
      />,
    )

    const time = container.querySelector('time')
    expect(time).not.toBeNull()
    expect(time).toHaveAttribute('dateTime', '2026-12-17T08:00:00.000Z')
    expect(time?.textContent).toBe('17/12/2026 11:00')

    rerender(
      <I18nextProvider i18n={i18n}>
        <MessageBubble
          role="assistant"
          content="Dated reply"
          createdAt="not-a-date"
        />
      </I18nextProvider>,
    )
    expect(container.querySelector('time')).toBeNull()
  })

  it('escapes HTML-like content, preserves line breaks, and only links safe http/https URLs', () => {
    const content = [
      '<img src=x onerror="alert(1)">',
      '<b>bold</b> javascript:alert(1)',
      'See https://example.com/a?b=1.',
      'Second line',
    ].join('\n')

    const { container } = renderWithI18n(
      <MessageBubble role="assistant" content={content} />,
    )

    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('b')).toBeNull()
    expect(container.textContent).toContain('<img src=x onerror="alert(1)">')
    expect(container.textContent).toContain('<b>bold</b>')

    const text = container.querySelector('[data-slot="message-text"]')
    expect(text?.className).toContain('whitespace-pre-wrap')
    expect(text?.textContent).toContain('\nSecond line')

    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(1)
    const link = links[0] as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('https://example.com/a?b=1')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.getAttribute('rel')).toContain('noopener')
    expect(link.getAttribute('rel')).toContain('noreferrer')
    expect(link.textContent).toBe('https://example.com/a?b=1')
    expect(container.textContent).toContain('javascript:alert(1)')
  })

  it('shows three typing dots before any text and an inline streaming cursor only with streamed text', () => {
    const { container, rerender } = renderWithI18n(
      <MessageBubble role="assistant" content="" typing />,
    )

    expect(
      container.querySelectorAll('[data-slot="assistant-typing-dot"]'),
    ).toHaveLength(3)
    const dots = container.querySelectorAll(
      '[data-slot="assistant-typing-dot"]',
    )
    for (const dot of dots) {
      expect((dot as HTMLElement).className).toContain(
        'motion-reduce:animate-none',
      )
    }
    expect(container.querySelector('[data-slot="streaming-cursor"]')).toBeNull()

    rerender(
      <I18nextProvider i18n={i18n}>
        <MessageBubble role="assistant" content="Streaming text" streaming />
      </I18nextProvider>,
    )
    expect(
      container.querySelectorAll('[data-slot="assistant-typing-dot"]'),
    ).toHaveLength(0)
    const messageText = container.querySelector(
      '[data-slot="message-text"]',
    ) as HTMLElement
    expect(messageText.textContent).toContain('Streaming text')
    const cursor = messageText.querySelector(
      '[data-slot="streaming-cursor"]',
    ) as HTMLElement
    expect(cursor).not.toBeNull()
    expect(cursor.className).toContain('h-[var(--assistant-cursor-height)]')
    expect(cursor.className).toContain('w-[var(--assistant-cursor-width)]')
    expect(cursor.className).toContain('motion-reduce:animate-none')

    rerender(
      <I18nextProvider i18n={i18n}>
        <MessageBubble role="assistant" content="Finished text" />
      </I18nextProvider>,
    )
    expect(container.querySelector('[data-slot="streaming-cursor"]')).toBeNull()
    expect(
      container.querySelector('[data-slot="assistant-typing-indicator"]'),
    ).toBeNull()
  })
})
