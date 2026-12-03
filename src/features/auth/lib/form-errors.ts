import { useEffect, useState, type RefObject } from 'react'
import type { z } from 'zod'

export type FieldErrors<K extends string> = Partial<Record<K, string>>

export function zodFieldErrors<K extends string>(error: z.ZodError): FieldErrors<K> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '')
    if (key && !(key in errors)) errors[key] = issue.message
  }
  return errors as FieldErrors<K>
}

export function useFocusFirstInvalid(formRef: RefObject<HTMLFormElement | null>) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (tick === 0) return
    formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  }, [tick, formRef])
  return () => setTick((value) => value + 1)
}
