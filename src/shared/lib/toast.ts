/**
 * Avisos curtos ("toasts") de qualquer parte do app, inclusive fora de componentes
 * (ex.: callbacks de mutation). Some sozinho depois de alguns segundos.
 */
export type ToastTone = 'info' | 'error'

export interface Toast {
  id: number
  message: string
  tone: ToastTone
}

const DURATION_MS = 5000
const MAX_VISIBLE = 3

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export function dismissToast(id: number) {
  toasts = toasts.filter((toast) => toast.id !== id)
  emit()
}

export function showToast(message: string, tone: ToastTone = 'info') {
  const toast = { id: nextId++, message, tone }
  toasts = [...toasts, toast].slice(-MAX_VISIBLE)
  emit()
  window.setTimeout(() => dismissToast(toast.id), DURATION_MS)
}

export function getToasts() {
  return toasts
}

export function subscribeToasts(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
