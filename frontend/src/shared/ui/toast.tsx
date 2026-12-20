/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react'
import { toast as sonnerToast, type ExternalToast } from 'sonner'

/** Success toasts stay visible for at least five seconds (DS-032). */
export const TOAST_SUCCESS_DURATION = 5_000
/** Errors stay until dismissed or corrected (DS-032). */
export const TOAST_ERROR_DURATION = Number.POSITIVE_INFINITY
/** Informational and warning toasts use the minimum readable duration. */
export const TOAST_INFO_DURATION = 5_000

export type ToastOptions = Omit<ExternalToast, 'duration'> & {
  duration?: number
}

type ToastMessage = ReactNode

function withDuration(
  options: ToastOptions | undefined,
  duration: number,
): ExternalToast {
  return { ...options, duration: options?.duration ?? duration }
}

/**
 * Shared toast facade over Sonner (How step 5, DS-032). Every feature goes
 * through this module so placement, z-index, dismissal, and the success/error
 * durations stay consistent. Errors persist until dismissed.
 */
export const toast = {
  success(message: ToastMessage, options?: ToastOptions) {
    return sonnerToast.success(
      message,
      withDuration(options, TOAST_SUCCESS_DURATION),
    )
  },
  error(message: ToastMessage, options?: ToastOptions) {
    return sonnerToast.error(
      message,
      withDuration(options, TOAST_ERROR_DURATION),
    )
  },
  info(message: ToastMessage, options?: ToastOptions) {
    return sonnerToast.info(message, withDuration(options, TOAST_INFO_DURATION))
  },
  warning(message: ToastMessage, options?: ToastOptions) {
    return sonnerToast.warning(
      message,
      withDuration(options, TOAST_INFO_DURATION),
    )
  },
  message(message: ToastMessage, options?: ToastOptions) {
    return sonnerToast(message, options)
  },
  loading(message: ToastMessage, options?: ToastOptions) {
    return sonnerToast.loading(message, options)
  },
  dismiss(id?: string | number) {
    return sonnerToast.dismiss(id)
  },
}
