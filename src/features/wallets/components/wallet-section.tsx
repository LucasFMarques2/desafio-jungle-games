import { useId, useState } from 'react'
import { networkLabels } from '@/shared/api/contracts/nft'
import { walletProviderLabels, type Wallet, type WalletRole } from '@/shared/api/contracts/wallets'
import { WalletForm } from './wallet-form'

interface WalletSectionProps {
  role: WalletRole
  wallet: Wallet | null
  primary: Wallet | null
  description?: string
}

const titles: Record<WalletRole, string> = {
  primary: 'Carteira principal',
  secondary: 'Carteira secundária',
}

const linkButton =
  'rounded-sm text-sm font-bold text-text-accent underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-text-secondary disabled:no-underline'

/** Uma carteira (principal ou secundária): resumo com "Editar", vazio com "Adicionar", ou o formulário. */
export function WalletSection({ role, wallet, primary, description }: WalletSectionProps) {
  const headingId = useId()
  const [editing, setEditing] = useState(false)
  // A secundária só faz sentido depois da principal (é a reserva dela)
  const blocked = role === 'secondary' && !primary

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className="text-base font-bold text-foreground">
            {titles[role]}
          </h2>
          {description && <p className="text-xs leading-5 text-text-accent">{description}</p>}
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={blocked}
            aria-label={`${wallet ? 'Editar' : 'Adicionar'} ${titles[role].toLowerCase()}`}
            className={linkButton}
          >
            {wallet ? 'Editar' : 'Adicionar'}
          </button>
        )}
      </div>

      {editing ? (
        <WalletForm
          role={role}
          wallet={wallet}
          primary={primary}
          onDone={() => setEditing(false)}
        />
      ) : wallet ? (
        <dl className="grid gap-4 rounded-[6px] border border-border-soft bg-surface-card p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-xs text-text-secondary">Apelido</dt>
            <dd className="truncate text-foreground">{wallet.nickname ?? '—'}</dd>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-xs text-text-secondary">Rede e tipo</dt>
            <dd className="text-foreground">
              {networkLabels[wallet.network]} · {walletProviderLabels[wallet.provider]}
            </dd>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5 sm:col-span-2 lg:col-span-1">
            <dt className="text-xs text-text-secondary">Endereço</dt>
            <dd className="font-mono text-xs break-all text-foreground">{wallet.address}</dd>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-xs text-text-secondary">Nome ENS</dt>
            <dd className="truncate text-foreground">{wallet.ensName ?? '—'}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-xs text-text-accent">
          {blocked
            ? 'Adicione a carteira principal primeiro.'
            : `Você ainda não adicionou uma ${titles[role].toLowerCase()}.`}
        </p>
      )}
    </section>
  )
}
