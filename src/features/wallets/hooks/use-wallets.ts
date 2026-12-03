import { useMutation, useQuery } from '@tanstack/react-query'
import { useSession } from '@/features/auth/hooks/use-auth'
import { walletsQueryOptions } from '../api/wallets-queries'
import { connectWallet, disconnectWallet } from '../api/wallets-service'

/** Carteiras cadastradas do usuário logado (principal primeiro). */
export function useWallets() {
  const { user } = useSession()
  return useQuery({ ...walletsQueryOptions(user?.id ?? ''), enabled: user !== null })
}

export function useConnectWallet() {
  return useMutation({ mutationFn: connectWallet })
}

export function useDisconnectWallet() {
  return useMutation({ mutationFn: disconnectWallet })
}
