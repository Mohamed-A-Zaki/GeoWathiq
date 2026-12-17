import { beforeEach, describe, expect, it, vi } from 'vitest'

const sonnerMocks = vi.hoisted(() => ({
  base: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
  loading: vi.fn(),
  dismiss: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: Object.assign(sonnerMocks.base, {
    success: sonnerMocks.success,
    error: sonnerMocks.error,
    info: sonnerMocks.info,
    warning: sonnerMocks.warning,
    loading: sonnerMocks.loading,
    dismiss: sonnerMocks.dismiss,
  }),
}))

import {
  TOAST_ERROR_DURATION,
  TOAST_INFO_DURATION,
  TOAST_SUCCESS_DURATION,
  toast,
} from './toast'

describe('shared toast facade', () => {
  beforeEach(() => {
    for (const mock of [
      sonnerMocks.base,
      sonnerMocks.success,
      sonnerMocks.error,
      sonnerMocks.info,
      sonnerMocks.warning,
      sonnerMocks.loading,
      sonnerMocks.dismiss,
    ]) {
      mock.mockClear()
    }
  })

  it('keeps success visible for 5s and errors until dismissed', () => {
    toast.success('Saved')
    expect(sonnerMocks.success).toHaveBeenCalledWith('Saved', {
      duration: 5_000,
    })

    toast.error('Failed')
    expect(sonnerMocks.error).toHaveBeenCalledWith('Failed', {
      duration: Number.POSITIVE_INFINITY,
    })

    expect(TOAST_SUCCESS_DURATION).toBe(5_000)
    expect(TOAST_ERROR_DURATION).toBe(Number.POSITIVE_INFINITY)
  })

  it('applies minimum durations to info and warning and respects overrides', () => {
    toast.info('Info', { duration: 9_000, id: 'info-id' })
    expect(sonnerMocks.info).toHaveBeenCalledWith('Info', {
      duration: 9_000,
      id: 'info-id',
    })

    toast.warning('Warning')
    expect(sonnerMocks.warning).toHaveBeenCalledWith('Warning', {
      duration: 5_000,
    })

    expect(TOAST_INFO_DURATION).toBe(5_000)
  })

  it('passes through message, loading, and dismiss calls', () => {
    toast.message('Hello', { id: 'message-id' })
    expect(sonnerMocks.base).toHaveBeenCalledWith('Hello', {
      id: 'message-id',
    })

    toast.loading('Working')
    expect(sonnerMocks.loading).toHaveBeenCalledWith('Working', undefined)

    toast.dismiss('message-id')
    expect(sonnerMocks.dismiss).toHaveBeenCalledWith('message-id')
  })
})
