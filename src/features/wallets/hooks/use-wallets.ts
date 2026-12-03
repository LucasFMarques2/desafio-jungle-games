import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/features/auth/hooks/use-auth'
import type { Wallet, WalletBody } from '@/shared/api/contracts/wallets'
import { walletsKeys, walletsQueryOptions } from '../api/wallets-queries'
import { connectWallet, createWallet, disconnectWallet, updateWallet } from '../api/wallets-service'

export function useWallets() {
  const { user } = useSession()
  return useQuery({ ...walletsQueryOptions(user?.id ?? ''), enabled: user !== null })
}

function upsert(list: Wallet[] | undefined, wallet: Wallet) {
  const others = (list ?? []).filter((item) => item.id !== wallet.id)
  return [...others, wallet].sort((a, b) => (a.role === b.role ? 0 : a.role === 'primary' ? -1 : 1))
}

export function useSaveWallet() {
  const queryClient = useQueryClient()
  const { user } = useSession()
  return useMutation({
    mutationFn: ({ walletId, body }: { walletId: string | null; body: WalletBody }) =>
      walletId ? updateWallet(walletId, body) : createWallet(body),
    onSuccess: (wallet) => {
      if (!user) return
      queryClient.setQueryData<Wallet[]>(walletsKeys.forUser(user.id), (list) =>
        upsert(list, wallet),
      )
    },
  })
}

export function useConnectWallet() {
  return useMutation({ mutationFn: connectWallet })
}

export function useDisconnectWallet() {
  return useMutation({ mutationFn: disconnectWallet })
}
