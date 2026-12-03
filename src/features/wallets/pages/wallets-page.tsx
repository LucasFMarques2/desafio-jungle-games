import { AccountLayout } from '@/features/profile/components/account-layout'
import { QueryErrorState } from '@/shared/components/query-error-state'
import { Skeleton } from '@/shared/ui/skeleton'
import { WalletSection } from '../components/wallet-section'
import { useWallets } from '../hooks/use-wallets'

/** Carteiras: principal e secundária (as que aparecem no pagamento). */
export function WalletsPage() {
  const wallets = useWallets()
  const primary = wallets.data?.find((wallet) => wallet.role === 'primary') ?? null
  const secondary = wallets.data?.find((wallet) => wallet.role === 'secondary') ?? null

  return (
    <AccountLayout>
      <h1 className="sr-only">Carteiras</h1>
      {wallets.isPending ? (
        <div aria-busy="true" className="flex flex-col gap-6">
          <p role="status" className="sr-only">
            Carregando carteiras…
          </p>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-[88px] w-full" />
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-[88px] w-full" />
        </div>
      ) : !wallets.data ? (
        <QueryErrorState
          title="Não foi possível carregar suas carteiras"
          error={wallets.error}
          onRetry={() => void wallets.refetch()}
          isRetrying={wallets.isFetching}
        />
      ) : (
        <div className="flex flex-col gap-10">
          <WalletSection
            role="primary"
            wallet={primary}
            primary={primary}
            description="Estas carteiras ficam disponíveis no pagamento e para receber NFTs comprados."
          />
          <WalletSection role="secondary" wallet={secondary} primary={primary} />
        </div>
      )}
    </AccountLayout>
  )
}
