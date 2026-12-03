import { Link } from '@tanstack/react-router'
import { CheckCircle2Icon, WalletIcon } from 'lucide-react'
import { useId, type Ref } from 'react'
import { walletAccount, walletNetwork } from '@/features/wallets/model/wallet-labels'
import { networkLabels, type NetworkSlug } from '@/shared/api/contracts/nft'
import {
  walletProviderLabels,
  walletProviders,
  walletRoleLabels,
  type Wallet,
} from '@/shared/api/contracts/wallets'
import { SelectField } from '@/shared/components/form-field'
import { cn } from '@/shared/lib/utils'
import { Skeleton } from '@/shared/ui/skeleton'

interface WalletPickerProps {
  wallets: Wallet[] | undefined
  isLoading: boolean
  network: NetworkSlug | null
  onNetworkChange: (network: NetworkSlug) => void
  selectedId: string | null
  onSelect: (walletId: string) => void
  connectedWalletId: string | null
  onDisconnect: () => void
  disabled?: boolean
  error?: string | null
  groupRef?: Ref<HTMLFieldSetElement>
}

/**
 * "Carteira e rede": a rede filtra as carteiras cadastradas e o usuário escolhe uma.
 * A conexão acontece ao confirmar (a carteira aprova ou recusa); conectada, pode desconectar.
 */
export function WalletPicker({
  wallets,
  isLoading,
  network,
  onNetworkChange,
  selectedId,
  onSelect,
  connectedWalletId,
  onDisconnect,
  disabled = false,
  error,
  groupRef,
}: WalletPickerProps) {
  const name = useId()
  const errorId = `${name}-erro`

  if (isLoading) {
    return (
      <div aria-hidden="true" className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-[60px] w-full" />
        <Skeleton className="h-[60px] w-full" />
      </div>
    )
  }

  if (!wallets || wallets.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[8px] border border-dashed border-border-soft px-4 py-6 text-center">
        <WalletIcon aria-hidden="true" className="size-7 text-text-secondary" />
        <p className="text-sm text-foreground">Você ainda não cadastrou uma carteira.</p>
        <Link
          to="/carteiras"
          className="inline-flex h-9 items-center rounded-[6px] bg-primary px-4 text-sm font-bold text-ink transition-colors hover:bg-primary/85"
        >
          Cadastrar carteira
        </Link>
      </div>
    )
  }

  const networks = [...new Set(wallets.map((wallet) => wallet.network))]
  const visible = wallets.filter((wallet) => wallet.network === network)

  return (
    <div className="flex flex-col gap-4">
      <SelectField
        label="Rede"
        required
        value={network ?? ''}
        onChange={(event) => onNetworkChange(event.target.value as NetworkSlug)}
        disabled={disabled}
        hint="Só aparecem as carteiras cadastradas nesta rede."
      >
        {networks.map((item) => (
          <option key={item} value={item}>
            {networkLabels[item]}
          </option>
        ))}
      </SelectField>

      <fieldset
        ref={groupRef}
        tabIndex={-1}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        className="flex flex-col gap-2.5 focus-visible:outline-none"
      >
        <legend className="mb-2.5 text-sm text-foreground">
          Carteira
          <span aria-hidden="true" className="ml-0.5 text-primary">
            *
          </span>
        </legend>

        {visible.map((wallet) => {
          const checked = wallet.id === selectedId
          const connected = wallet.id === connectedWalletId
          return (
            <div
              key={wallet.id}
              className={cn(
                'flex items-center gap-3 rounded-[8px] border bg-surface-card px-4 py-3 transition-colors',
                checked ? 'border-primary' : 'border-border-soft hover:border-border',
              )}
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="radio"
                  name={name}
                  value={wallet.id}
                  checked={checked}
                  onChange={() => onSelect(wallet.id)}
                  disabled={disabled}
                  className="size-4 shrink-0 accent-primary"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-bold text-foreground">
                    {walletProviderLabels[wallet.provider]}
                    <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-2xs font-medium text-text-accent">
                      {walletRoleLabels[wallet.role]}
                    </span>
                  </span>
                  <span className="truncate text-xs text-text-secondary">
                    {walletNetwork(wallet)} · {walletAccount(wallet)}
                  </span>
                </span>
              </label>
              {connected && (
                <span className="flex shrink-0 flex-col items-end gap-0.5">
                  <span className="flex items-center gap-1 text-xs text-text-accent">
                    <CheckCircle2Icon aria-hidden="true" className="size-3.5" />
                    Conectada
                  </span>
                  <button
                    type="button"
                    onClick={onDisconnect}
                    disabled={disabled}
                    className="rounded-sm text-xs text-text-secondary underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
                  >
                    Desconectar
                  </button>
                </span>
              )}
            </div>
          )
        })}
      </fieldset>

      {error && (
        <p id={errorId} role="alert" className="text-xs leading-5 text-destructive">
          {error}
        </p>
      )}

      <p className="flex flex-wrap items-center justify-between gap-2 text-2xs text-text-secondary">
        <span>
          Compatíveis:{' '}
          {walletProviders.map((provider) => walletProviderLabels[provider]).join(' · ')}
        </span>
        <Link to="/carteiras" className="rounded-sm text-text-accent hover:underline">
          Gerenciar carteiras
        </Link>
      </p>
    </div>
  )
}
