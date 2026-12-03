import { useRef, useState, type FormEvent } from 'react'
import { loginBodySchema } from '@/shared/api/contracts/auth'
import { isApiError } from '@/shared/api/errors'
import { ComingSoon } from '@/shared/components/coming-soon'
import { useLogin } from '../hooks/use-auth'
import { useFocusFirstInvalid, zodFieldErrors, type FieldErrors } from '../lib/form-errors'
import { PasswordField } from './password-field'
import { TextField } from './text-field'

type Field = 'email' | 'password'

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const focusFirstInvalid = useFocusFirstInvalid(formRef)
  const login = useLogin()
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState<FieldErrors<Field>>({})
  const [formError, setFormError] = useState<string | null>(null)

  function update(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const parsed = loginBodySchema.safeParse(values)
    if (!parsed.success) {
      setErrors(zodFieldErrors<Field>(parsed.error))
      focusFirstInvalid()
      return
    }
    setErrors({})
    login.mutate(parsed.data, {
      onSuccess,
      onError: (error) => {
        // Erro de campo fica só no campo; o aviso geral é para o resto (senha errada, rede)
        if (isApiError(error) && Object.keys(error.fields).length > 0) {
          setErrors(error.fields as FieldErrors<Field>)
          focusFirstInvalid()
          return
        }
        setFormError(isApiError(error) ? error.message : 'Não foi possível entrar. Tente de novo.')
      },
    })
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
      <TextField
        label="E-mail"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        placeholder="contato@email.com"
        value={values.email}
        onChange={(event) => update('email', event.target.value)}
        error={errors.email}
      />
      <PasswordField
        label="Senha"
        name="password"
        autoComplete="current-password"
        placeholder="Senha"
        value={values.password}
        onChange={(event) => update('password', event.target.value)}
        error={errors.password}
      />
      <div className="flex justify-end">
        <ComingSoon label="Esqueceu a senha?" className="text-xs text-text-accent">
          Esqueceu a senha?
        </ComingSoon>
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-[6px] border border-destructive/40 px-3 py-2 text-sm text-destructive"
        >
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={login.isPending}
        className="mt-5 h-[60px] rounded-[10px] bg-primary text-base font-bold text-ink transition-colors hover:bg-primary/85 disabled:cursor-wait disabled:opacity-70 md:mt-3 md:h-[45px] md:rounded-[6px] md:text-sm"
      >
        {login.isPending ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  )
}
