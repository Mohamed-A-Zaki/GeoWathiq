import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BidiText } from './BidiText'

describe('BidiText', () => {
  it('isolates a Latin asset number inside Arabic text without changing page direction', () => {
    const { container } = render(
      <div lang="ar" dir="rtl">
        <p>
          رقم الأصل <BidiText>AST-000123</BidiText> مسجل
        </p>
      </div>,
    )

    const token = screen.getByText('AST-000123')
    const wrapper = container.firstElementChild

    expect(token.tagName).toBe('BDI')
    expect(token).toHaveClass('[unicode-bidi:isolate]')
    expect(token).not.toHaveAttribute('dir')
    expect(wrapper).toHaveAttribute('dir', 'rtl')
  })
})
