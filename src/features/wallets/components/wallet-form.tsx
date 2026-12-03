import { useId, useRef, useState, type FormEvent } from 'react'
import { useFocusFirstInvalid, type FieldErrors } from '@/features/auth/lib/form-errors'
import { networkLabels, networkSlugs, type NetworkSlug } from '@/shared/api/contracts/nft'
import {
  walletBodySchema,
  walletProviderLabels,
  walletProviders,
  type Wallet,
  type WalletProvider,
  type WalletRole,
} from '@/shared/api/contracts/wallets'
import { isApiError } from '@/shared/api/errors'
import { InputField, SelectField } from '@/shared/components/form-field'
import { showToast } from '@/shared/lib/toast'
import { useSaveWallet } from '../hooks/use-wallets'
import {
  addressPlaceholder,
  initialWalletValues,
  toWalletField,
  type WalletField,
  type WalletValues,
} from '../model/wallet-form'

interface WalletFormProps {
  role: WalletRole
  wallet: Wallet | null
  /** Para a secundária: permite copiar rede e tipo da principal ("Igual à carteira principal") */
  primary: Wallet | null
  onDone: () => void
}

type Errors = FieldErrors<WalletField>

/** Cadastro e edição de carteira com as mesmas regras do servidor (endereço conforme a rede). */
export function WalletForm({ role, wallet, primary, onDone }: WalletFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const focusFirstInvalid = useFocusFirstInvalid(formRef)
  const sameAsPrimaryId = useId()
  const save = useSaveWallet()
  const [values, setValues] = useState<WalletValues>(() => initialWalletValues(wallet))
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sameAsPrimary, setSameAsPrimary] = useState(false)

  function update<K extends WalletField>(field: K, value: WalletValues[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function toggleSameAsPrimary(checked: boolean) {
    setSameAsPrimary(checked)
    if (checked && primary) {
      setValues((current) => ({
        ...current,
        network: primary.network,
        provider: primary.provider,
      }))
      setErrors((current) => ({ ...current, network: undefined, provider: undefined }))
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending) return
    setFormError(null)

    const ensLabel = values.ensLabel.trim().toLowerCase()
    const parsed = walletBodySchema.safeParse({
      role,
      provider: values.provider || undefined,
      network: values.network || undefined,
      address: values.address,
      // ENS só existe na Ethereum: em outra rede o campo nem aparece
      ensName: values.network === 'ethereum' && ensLabel ? `${ensLabel}.eth` : undefined,
      nickname: values.nickname,
    })
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const field = toWalletField(String(issue.path[0] ?? ''))
        if (field && !next[field]) next[field] = issue.message
      }
      setErrors(next)
      focusFirstInvalid()
      return
    }

    save.mutate(
      { walletId: wallet?.id ?? null, body: parsed.data },
      {
        onSuccess: () => {
          showToast(wallet ? 'Carteira atualizada.' : 'Carteira adicionada.')
          onDone()
        },
        onError: (error) => {
          const next: Errors = {}
          if (isApiError(error)) {
            for (const [key, message] of Object.entries(error.fields)) {
              const field = toWalletField(key)
              if (field) next[field] = message
            }
          }
          if (Object.keys(next).length > 0) {
            setErrors(next)
            focusFirstInvalid()
          } else {
            setFormError(isApiError(error) ? error.message : 'Não foi possível salvar a carteira.')
          }
        },
      },
    )
  }

  const locked = sameAsPrimary && primary !== null

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      aria-label={role === 'primary' ? 'Carteira principal' : 'Carteira secundária'}
      className="flex flex-col gap-6"
    >
      {role === 'secondary' && primary && !wallet && (
        <label
          htmlFor={sameAsPrimaryId}
          className="flex w-fit cursor-pointer items-center gap-2 text-sm text-foreground"
        >
          <input
            id={sameAsPrimaryId}
            type="checkbox"
            checked={sameAsPrimary}
            onChange={(event) => toggleSameAsPrimary(event.target.checked)}
            className="size-4 accent-primary"
          />
          Igual à carteira principal
          <span className="text-xs text-text-secondary">(mesma rede e tipo)</span>
        </label>
      )}

      <fieldset
        disabled={save.isPending}
        className="grid gap-5 md:grid-cols-2 md:gap-x-4 lg:gap-x-6"
      >
        <InputField
          label="Apelido da carteira (opcional)"
          name="nickname"
          autoComplete="off"
          placeholder={role === 'primary' ? 'Cofre principal' : 'Reserva'}
          value={values.nickname}
          onChange={(event) => update('nickname', event.target.value)}
          error={errors.nickname}
        />
        <SelectField
          label="Rede"
          required
          name="network"
          value={values.network}
          onChange={(event) => update('network', event.target.value as NetworkSlug)}
          error={errors.network}
          disabled={locked}
        >
          <option value="" disabled>
            Selecione uma rede
          </option>
          {networkSlugs.map((network) => (
            <option key={network} value={network}>
              {networkLabels[network]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Tipo de carteira"
          required
          name="provider"
          value={values.provider}
          onChange={(event) => update('provider', event.target.value as WalletProvider)}
          error={errors.provider}
          disabled={locked}
        >
          <option value="" disabled>
            Selecione uma carteira
          </option>
          {walletProviders.map((provider) => (
            <option key={provider} value={provider}>
              {walletProviderLabels[provider]}
            </option>
          ))}
        </SelectField>
        <InputField
          label="Endereço da carteira"
          required
          name="address"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={
            values.network ? addressPlaceholder[values.network] : 'Escolha a rede primeiro'
          }
          value={values.address}
          onChange={(event) => update('address', event.target.value.trim())}
          error={errors.address}
          className="font-mono text-xs md:text-sm"
        />
        {values.network === 'ethereum' && (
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
                .eth
              </span>
            }
          />
        )}
      </fieldset>

      {formError && (
        <p
          role="alert"
          className="rounded-[6px] border border-destructive/40 px-3 py-2 text-sm text-destructive"
        >
          {formError}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={save.isPending}
          className="h-[50px] rounded-[10px] bg-primary px-6 text-sm font-bold text-ink transition-colors hover:bg-primary/85 disabled:cursor-wait disabled:opacity-70 md:h-10 md:rounded-[4px]"
        >
          {save.isPending ? 'Salvando…' : 'Salvar carteira'}
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={save.isPending}
          className="h-[50px] rounded-[10px] border border-border px-6 text-sm font-bold text-foreground transition-colors hover:border-primary disabled:opacity-50 md:h-10 md:rounded-[4px]"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
