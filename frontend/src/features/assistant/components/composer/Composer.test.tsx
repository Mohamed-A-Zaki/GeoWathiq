import type { ReactElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { Composer, type ComposerProps } from './Composer'

function renderComposer(props: Partial<ComposerProps> = {}) {
  const onSend = props.onSend ?? vi.fn()
  const utils = render(
    <I18nextProvider i18n={i18n}>
      <Composer {...props} onSend={onSend} />
    </I18nextProvider>,
  )
  return { ...utils, onSend }
}

function rerenderComposer(
  rerender: (ui: ReactElement) => void,
  props: Partial<ComposerProps> = {},
) {
  const onSend = props.onSend ?? vi.fn()
  rerender(
    <I18nextProvider i18n={i18n}>
      <Composer {...props} onSend={onSend} />
    </I18nextProvider>,
  )
  return onSend
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('Composer', () => {
  it('sends the trimmed message once on Enter, clears the input, and keeps focus', async () => {
    const user = userEvent.setup()
    const { onSend } = renderComposer()
    const textarea = screen.getByLabelText('Message the assistant')

    expect(textarea).toHaveAttribute(
      'placeholder',
      'Ask about assets, categories, or indicators...',
    )
    expect(textarea).not.toHaveAttribute('maxlength')
    expect(
      screen.getByText('Enter to send, Shift+Enter for a new line'),
    ).toBeInTheDocument()

    await user.type(textarea, '  Hello assistant  ')
    await user.keyboard('{Enter}')

    expect(onSend).toHaveBeenCalledTimes(1)
    expect(onSend).toHaveBeenCalledWith('Hello assistant')
    expect(textarea).toHaveValue('')
    expect(textarea).toHaveFocus()

    await user.type(textarea, 'Second message')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(onSend).toHaveBeenCalledTimes(2)
    expect(onSend).toHaveBeenLastCalledWith('Second message')
    expect(textarea).toHaveValue('')
  })

  it('inserts a newline on Shift+Enter without sending', async () => {
    const user = userEvent.setup()
    const { onSend } = renderComposer()
    const textarea = screen.getByLabelText('Message the assistant')

    await user.type(textarea, 'Line one')
    await user.keyboard('{Shift>}{Enter}{/Shift}')
    await user.type(textarea, 'Line two')

    expect(onSend).not.toHaveBeenCalled()
    expect(textarea).toHaveValue('Line one\nLine two')
  })

  it('disables send and shows localized validation for blank or whitespace input', async () => {
    const user = userEvent.setup()
    const { onSend } = renderComposer()
    const textarea = screen.getByLabelText('Message the assistant')
    const send = screen.getByRole('button', { name: 'Send' })

    expect(send).toBeDisabled()
    expect(screen.queryByRole('alert')).toBeNull()

    await user.type(textarea, '   ')
    expect(send).toBeDisabled()
    await user.keyboard('{Enter}')

    expect(onSend).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a message before sending.',
    )
    expect(textarea).toHaveAttribute('aria-invalid', 'true')

    await user.type(textarea, 'Hi')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(send).toBeEnabled()
  })

  it('does not send Enter during IME composition and sends after composition ends', async () => {
    const user = userEvent.setup()
    const { onSend } = renderComposer()
    const textarea = screen.getByLabelText('Message the assistant')

    await user.type(textarea, 'سلام')
    fireEvent.compositionStart(textarea)
    fireEvent.keyDown(textarea, { key: 'Enter' })
    expect(onSend).not.toHaveBeenCalled()

    fireEvent.compositionEnd(textarea)
    fireEvent.keyDown(textarea, { key: 'Enter' })
    expect(onSend).toHaveBeenCalledTimes(1)
    expect(onSend).toHaveBeenCalledWith('سلام')
  })

  it('disables the composer and announces the streaming status while replying', async () => {
    const user = userEvent.setup()
    const { onSend, rerender } = renderComposer()
    const textarea = screen.getByLabelText('Message the assistant')

    await user.type(textarea, 'Draft message')
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()

    rerenderComposer(rerender, { isStreaming: true, onSend })

    expect(textarea).toBeDisabled()
    expect(textarea).toHaveValue('Draft message')
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Assistant is replying...')
    expect(status).toHaveTextContent(
      'Wait for the assistant to finish replying.',
    )
    expect(onSend).not.toHaveBeenCalled()
  })

  it('disables the textarea and send button when disabled is set without streaming', () => {
    renderComposer({ disabled: true })

    expect(screen.getByLabelText('Message the assistant')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('auto-focuses the textarea when enabled', async () => {
    const { rerender } = renderComposer({ autoFocus: true, disabled: true })

    const textarea = screen.getByLabelText('Message the assistant')
    expect(textarea).not.toHaveFocus()

    rerender(
      <I18nextProvider i18n={i18n}>
        <Composer onSend={vi.fn()} autoFocus />
      </I18nextProvider>,
    )

    expect(textarea).toHaveFocus()
  })

  it('auto-grows up to the max height and scrolls internally beyond it', async () => {
    const user = userEvent.setup()
    renderComposer()
    const textarea = screen.getByLabelText(
      'Message the assistant',
    ) as HTMLTextAreaElement
    let scrollHeight = 80
    Object.defineProperty(textarea, 'scrollHeight', {
      configurable: true,
      get: () => scrollHeight,
    })

    await user.type(textarea, 'a')
    expect(textarea.style.height).toBe('80px')

    scrollHeight = 300
    await user.type(textarea, 'b')
    expect(textarea.style.height).toBe('160px')
    expect(textarea.style.overflowY).toBe('auto')
    expect(textarea.className).toContain(
      'max-h-[var(--assistant-composer-textarea-max-height)]',
    )
    expect(textarea.className).toContain(
      'min-h-[var(--assistant-composer-textarea-min-height)]',
    )
  })

  it('renders Arabic labels and mirrors the send icon in RTL', async () => {
    await i18n.changeLanguage('ar')
    const user = userEvent.setup()
    const { container, onSend } = renderComposer()
    const textarea = screen.getByLabelText('راسل المساعد')
    const send = screen.getByRole('button', { name: 'إرسال' })

    expect(textarea).toHaveAttribute(
      'placeholder',
      'اسأل عن الأصول أو التصنيفات أو المؤشرات...',
    )
    expect(
      screen.getByText('Enter للإرسال، وShift+Enter لسطر جديد'),
    ).toBeInTheDocument()
    const icon = send.querySelector('svg')
    expect(icon?.getAttribute('class')).toContain('rtl:-scale-x-100')

    await user.type(textarea, 'مرحبا')
    await user.keyboard('{Enter}')
    expect(onSend).toHaveBeenCalledWith('مرحبا')
    expect(container.textContent).not.toMatch(/composer\./)

    expect(
      container.querySelector('[data-slot="assistant-composer"]'),
    ).toHaveClass('min-w-0')
  })
})
