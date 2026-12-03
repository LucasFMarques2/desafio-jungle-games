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

/** Leva o foco ao primeiro campo com erro (depois do React aplicar aria-invalid). */
export function focusFirstInvalid(form: HTMLFormElement | null) {
  requestAnimationFrame(() => {
    form?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  })
}
