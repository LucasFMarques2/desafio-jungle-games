import type { FormEvent, Ref } from 'react'
import type { FieldErrors } from '@/features/auth/lib/form-errors'
import { InputField, TextareaField } from '@/shared/components/form-field'
import { NOTE_MAX_LENGTH, type CollectorField, type CollectorValues } from '../model/collector-form'

interface CollectorFormProps {
  ref?: Ref<HTMLFormElement>
  id: string
  values: CollectorValues
  errors: FieldErrors<CollectorField>
  onChange: (field: CollectorField, value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  disabled?: boolean
}

/**
 * "Perfil do colecionador" do pagamento. Vem preenchido com a conta; os dados da carteira
 * (rede, endereço, tipo, ENS) saem da carteira cadastrada escolhida ao lado.
 */
export function CollectorForm({
  ref,
  id,
  values,
  errors,
  onChange,
  onSubmit,
  disabled = false,
}: CollectorFormProps) {
  return (
    <form
      ref={ref}
      id={id}
      noValidate
      onSubmit={onSubmit}
      aria-labelledby={`${id}-titulo`}
      className="flex flex-col gap-5"
    >
      <h2 id={`${id}-titulo`} className="text-base font-bold text-foreground">
        Perfil do colecionador
      </h2>

      <fieldset disabled={disabled} className="grid gap-5 md:grid-cols-2 md:gap-x-6">
        <InputField
          label="Nome de exibição"
          required
          name="displayName"
          autoComplete="nickname"
          value={values.displayName}
          onChange={(event) => onChange('displayName', event.target.value)}
          error={errors.displayName}
        />
        <InputField
          label="Nome de usuário"
          required
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={values.username}
          onChange={(event) => onChange('username', event.target.value)}
          error={errors.username}
        />
        <InputField
          label="E-mail"
          required
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          value={values.email}
          onChange={(event) => onChange('email', event.target.value)}
          error={errors.email}
          hint="O recibo da compra vai para este e-mail."
        />
        <InputField
          label="Código de indicação (opcional)"
          name="referralCode"
          autoComplete="off"
          autoCapitalize="characters"
          value={values.referralCode}
          onChange={(event) => onChange('referralCode', event.target.value)}
          error={errors.referralCode}
        />
        <TextareaField
          label="Observação do colecionador (opcional)"
          name="note"
          wrapperClassName="md:col-span-2"
          maxLength={NOTE_MAX_LENGTH}
          value={values.note}
          onChange={(event) => onChange('note', event.target.value)}
          error={errors.note}
          hint={`${values.note.length}/${NOTE_MAX_LENGTH} caracteres`}
        />
      </fieldset>
    </form>
  )
}
