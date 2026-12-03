import { useRef, useState, type FormEvent } from 'react'
import { z } from 'zod'
import { registerBodySchema } from '@/shared/api/contracts/auth'
import { isApiError } from '@/shared/api/errors'
import { useRegister } from '../hooks/use-auth'
import { useFocusFirstInvalid, zodFieldErrors, type FieldErrors } from '../lib/form-errors'
import { PasswordField } from './password-field'
import { TextField } from './text-field'

type Field = 'username' | 'email' | 'password' | 'confirmPassword'

/** Mesmas regras do servidor + confirmação de senha (só existe no formulário). */
const registerFormSchema = registerBodySchema
  .extend({ confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não coincidem.',
  })

export function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const focusFirstInvalid = useFocusFirstInvalid(formRef)
  const register = useRegister()
  const [values, setValues] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState<FieldErrors<Field>>({})
  const [formError, setFormError] = useState<string | null>(null)

  function update(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const parsed = registerFormSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(zodFieldErrors<Field>(parsed.error))
      focusFirstInvalid()
      return
    }
    setErrors({})
    const { username, email, password } = parsed.data
    register.mutate(
      { username, email, password },
      {
        onSuccess,
        onError: (error) => {
          // 409 (e-mail ou usuário em uso) e 422 chegam com a mensagem de cada campo:
          // o erro fica só no campo (sem aviso geral repetindo a mesma coisa)
          if (isApiError(error) && Object.keys(error.fields).length > 0) {
            setErrors(error.fields as FieldErrors<Field>)
            focusFirstInvalid()
            return
          }
          setFormError(
            isApiError(error) ? error.message : 'Não foi possível criar a conta. Tente de novo.',
          )
        },
      },
    )
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
      <TextField
        label="Nome de usuário"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        placeholder="Nome de usuário"
        value={values.username}
        onChange={(event) => update('username', event.target.value)}
        error={errors.username}
      />
      <TextField
        label="E-mail"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        placeholder="Digite seu e-mail"
        value={values.email}
        onChange={(event) => update('email', event.target.value)}
        error={errors.email}
      />
      <PasswordField
        label="Senha"
        name="password"
        autoComplete="new-password"
        placeholder="Senha"
        value={values.password}
        onChange={(event) => update('password', event.target.value)}
        error={errors.password}
        hint="Pelo menos 8 caracteres, com letras e números."
      />
      <PasswordField
        label="Confirmar senha"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Confirmar senha"
        value={values.confirmPassword}
        onChange={(event) => update('confirmPassword', event.target.value)}
        error={errors.confirmPassword}
      />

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
        disabled={register.isPending}
        className="mt-5 h-[60px] rounded-[10px] bg-primary text-base font-bold text-ink transition-colors hover:bg-primary/85 disabled:cursor-wait disabled:opacity-70 md:mt-3 md:h-[45px] md:rounded-[6px] md:text-sm"
      >
        {register.isPending ? 'Criando conta…' : 'Criar conta'}
      </button>
    </form>
  )
}
