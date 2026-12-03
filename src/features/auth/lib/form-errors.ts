import { useEffect, useState, type RefObject } from 'react'
import type { z } from 'zod'

export type FieldErrors<K extends string> = Partial<Record<K, string>>

/** Primeira mensagem de cada campo (um erro por vez é mais fácil de ler). */
export function zodFieldErrors<K extends string>(error: z.ZodError): FieldErrors<K> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '')
    if (key && !(key in errors)) errors[key] = issue.message
  }
  return errors as FieldErrors<K>
}

/**
 * Leva o foco ao primeiro campo com erro depois que o React aplicou aria-invalid.
 * Cada chamada de `request()` agenda um novo foco (efeito roda após o commit da renderização).
 */
export function useFocusFirstInvalid(formRef: RefObject<HTMLFormElement | null>) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (tick === 0) return
    formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  }, [tick, formRef])
  return () => setTick((value) => value + 1)
}
