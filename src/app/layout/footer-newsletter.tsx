import { useId, useState, type FormEvent } from 'react'
import { z } from 'zod'

const emailSchema = z.email('Informe um e-mail válido.')

type Feedback = { kind: 'error' | 'info'; message: string } | null

/**
 * A newsletter não faz parte desta versão: o formulário valida o e-mail,
 * mas avisa que as inscrições ainda não estão abertas em vez de simular sucesso.
 */
export function FooterNewsletter() {
  const inputId = useId()
  const messageId = useId()
  const [feedback, setFeedback] = useState<Feedback>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email')
    const result = emailSchema.safeParse(typeof email === 'string' ? email.trim() : '')

    if (!result.success) {
      setFeedback({ kind: 'error', message: result.error.issues[0]?.message ?? 'E-mail inválido.' })
      return
    }
    setFeedback({ kind: 'info', message: 'As inscrições na newsletter ainda não estão abertas.' })
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg leading-5 font-bold text-foreground">
        Antecipe-se ao próximo lançamento
      </h2>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label htmlFor={inputId} className="sr-only">
          Seu e-mail
        </label>
        <div className="flex h-10 overflow-hidden rounded-[6px] bg-surface-dark shadow-[0_0_10px_rgba(10,6,4,0.45)] focus-within:outline-2 focus-within:outline-ring">
          <input
            id={inputId}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="digite seu e-mail..."
            aria-invalid={feedback?.kind === 'error' || undefined}
            aria-describedby={feedback ? messageId : undefined}
            className="min-w-0 flex-1 bg-transparent pl-3 text-sm text-foreground placeholder:text-brand-secondary focus:outline-none"
          />
          <button
            type="submit"
            className="grid w-[85px] shrink-0 place-items-center bg-primary text-lg leading-none font-bold text-ink transition-colors hover:bg-primary/85"
          >
            Enviar
          </button>
        </div>
        <p
          id={messageId}
          role={feedback?.kind === 'error' ? 'alert' : 'status'}
          className={
            feedback?.kind === 'error' ? 'text-sm text-destructive' : 'text-sm text-text-accent'
          }
        >
          {feedback?.message}
        </p>
      </form>
      <p className="text-[13px] leading-[22px] text-text-secondary">
        Receba lançamentos selecionados, histórias de criadores e novidades do mercado.
      </p>
    </div>
  )
}
