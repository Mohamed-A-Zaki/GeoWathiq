import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { FileUpload } from './file-upload'

function Harness() {
  const [file, setFile] = useState<File | null>(null)

  return (
    <I18nextProvider i18n={i18n}>
      <FileUpload
        value={file}
        onChange={setFile}
        label="Photo"
        chooseText="Choose photo"
        replaceText="Replace photo"
        clearText="Clear photo"
        previewAlt="Selected photo"
      />
    </I18nextProvider>
  )
}

describe('FileUpload', () => {
  beforeEach(async () => {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:preview'),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    })
    await i18n.changeLanguage('en')
  })

  it('keeps the selected filename LTR-isolated', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.upload(
      screen.getByLabelText('Photo'),
      new File(['photo'], 'light-new.jpg', { type: 'image/jpeg' }),
    )

    expect(await screen.findByText('light-new.jpg')).toHaveAttribute(
      'dir',
      'ltr',
    )
  })
})
