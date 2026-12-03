import { useRef, useState, type FormEvent } from 'react'
import { useFocusFirstInvalid, type FieldErrors } from '@/features/auth/lib/form-errors'
import {
  changePasswordBodySchema,
  ENS_SUFFIX,
  updateProfileBodySchema,
  type Profile,
} from '@/shared/api/contracts/profile'
import { isApiError } from '@/shared/api/errors'
import { InputField, PasswordInputField } from '@/shared/components/form-field'
import { showToast } from '@/shared/lib/toast'
import { useChangePassword, useUpdateProfile } from '../hooks/use-profile'
import {
  apiFieldToFormField,
  initialProfileValues,
  type ProfileField,
  type ProfileValues,
} from '../model/profile-form'
import { AvatarEditor } from './avatar-editor'

type Errors = FieldErrors<ProfileField>

function collect(issues: Array<{ path: PropertyKey[]; message: string }>, into: Errors) {
  for (const issue of issues) {
    const field = apiFieldToFormField(String(issue.path[0] ?? ''))
    if (field && !into[field]) into[field] = issue.message
  }
}

/**
 * "Perfil do colecionador" (Figma): dados da conta, ENS, apelido da carteira, avatar e senha.
 * Um único "Salvar": grava os dados e, se a seção de senha foi preenchida, troca a senha.
 */
export function ProfileForm({ profile }: { profile: Profile }) {
  const formRef = useRef<HTMLFormElement>(null)
  const focusFirstInvalid = useFocusFirstInvalid(formRef)
  const updateProfile = useUpdateProfile()
  const changePassword = useChangePassword()
  const [values, setValues] = useState<ProfileValues>(() => initialProfileValues(profile))
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const saving = updateProfile.isPending || changePassword.isPending

  function update(field: ProfileField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function fail(next: Errors, message?: string) {
    setErrors(next)
    setFormError(message ?? null)
    focusFirstInvalid()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setFormError(null)

    const next: Errors = {}
    const ensLabel = values.ensLabel.trim().toLowerCase()
    const profileBody = updateProfileBodySchema.safeParse({
      displayName: values.displayName,
      username: values.username,
      email: values.email,
      ensName: ensLabel ? `${ensLabel}${ENS_SUFFIX}` : null,
      walletNickname: values.walletNickname.trim() || null,
    })
    if (!profileBody.success) collect(profileBody.error.issues, next)

    // A seção de senha é opcional: só vale se algum dos três campos foi preenchido
    const wantsPassword = Boolean(
      values.currentPassword || values.newPassword || values.confirmPassword,
    )
    const passwordBody = changePasswordBodySchema.safeParse({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    })
    if (wantsPassword) {
      if (!passwordBody.success) collect(passwordBody.error.issues, next)
      if (!values.confirmPassword) next.confirmPassword = 'Repita a nova senha.'
      else if (values.confirmPassword !== values.newPassword) {
        next.confirmPassword = 'As senhas não conferem.'
      }
    }

    if (Object.keys(next).length > 0 || !profileBody.success) return fail(next)

    try {
      await updateProfile.mutateAsync(profileBody.data)
    } catch (error) {
      const apiErrors: Errors = {}
      if (isApiError(error))
        collect(
          Object.entries(error.fields).map(([key, message]) => ({ path: [key], message })),
          apiErrors,
        )
      // Com erro de campo, a mensagem fica só no campo
      const hasFieldErrors = Object.keys(apiErrors).length > 0
      return fail(
        apiErrors,
        hasFieldErrors ? undefined : isApiError(error) ? error.message : 'Não foi possível salvar.',
      )
    }

    if (wantsPassword && passwordBody.success) {
      try {
        await changePassword.mutateAsync(passwordBody.data)
      } catch (error) {
        const apiErrors: Errors = {}
        if (isApiError(error))
          collect(
            Object.entries(error.fields).map(([key, message]) => ({ path: [key], message })),
            apiErrors,
          )
        return fail(
          apiErrors,
          `Seus dados foram salvos, mas a senha não foi alterada. ${isApiError(error) ? error.message : ''}`.trim(),
        )
      }
      setValues((current) => ({
        ...current,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }))
    }

    setErrors({})
    showToast(wantsPassword ? 'Perfil e senha atualizados.' : 'Perfil atualizado.')
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      aria-labelledby="perfil-titulo"
      className="flex flex-col gap-8"
    >
      <h1 id="perfil-titulo" className="text-base font-bold text-foreground">
        Perfil do colecionador
      </h1>

      <div className="grid gap-5 md:grid-cols-2 md:gap-x-4 lg:gap-x-6">
        <InputField
          label="Nome de exibição"
          required
          name="displayName"
          autoComplete="nickname"
          value={values.displayName}
          onChange={(event) => update('displayName', event.target.value)}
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
          onChange={(event) => update('username', event.target.value)}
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
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
        />
        <InputField
          label="Nome ENS (opcional)"
          name="ensLabel"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="colecionador"
          value={values.ensLabel}
          onChange={(event) => update('ensLabel', event.target.value)}
          error={errors.ensLabel}
          hint="Só o nome: o sufixo .eth é fixo."
          start={
            <span
              aria-hidden="true"
              className="grid h-[50px] shrink-0 place-items-center rounded-[10px] border border-border px-3 text-sm text-foreground md:h-10 md:rounded-[4px]"
            >
              {ENS_SUFFIX}
            </span>
          }
        />
        <InputField
          label="Apelido da carteira (opcional)"
          name="walletNickname"
          autoComplete="off"
          value={values.walletNickname}
          onChange={(event) => update('walletNickname', event.target.value)}
          error={errors.walletNickname}
        />
        <AvatarEditor profile={profile} />
      </div>

      <fieldset className="grid gap-5 md:grid-cols-2 md:gap-x-4 lg:gap-x-6">
        <legend className="mb-5 text-base font-bold text-foreground">Alterar senha</legend>
        <div className="flex flex-col gap-5">
          <PasswordInputField
            label="Senha atual"
            name="currentPassword"
            autoComplete="current-password"
            value={values.currentPassword}
            onChange={(event) => update('currentPassword', event.target.value)}
            error={errors.currentPassword}
          />
          <PasswordInputField
            label="Nova senha"
            name="newPassword"
            autoComplete="new-password"
            value={values.newPassword}
            onChange={(event) => update('newPassword', event.target.value)}
            error={errors.newPassword}
            hint="Pelo menos 8 caracteres, com letra e número."
          />
          <PasswordInputField
            label="Confirmar nova senha"
            name="confirmPassword"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={(event) => update('confirmPassword', event.target.value)}
            error={errors.confirmPassword}
          />
        </div>
      </fieldset>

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
        disabled={saving}
        className="h-[50px] self-stretch rounded-[10px] bg-primary px-8 text-sm font-bold text-ink transition-colors hover:bg-primary/85 disabled:cursor-wait disabled:opacity-70 md:h-10 md:self-start md:rounded-[4px]"
      >
        {saving ? 'Salvando…' : 'Salvar'}
      </button>
    </form>
  )
}
