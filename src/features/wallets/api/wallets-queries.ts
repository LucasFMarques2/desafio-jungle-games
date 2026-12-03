import { queryOptions } from '@tanstack/react-query'
import { fetchWallets } from './wallets-service'

/** Chave inclui o usuário: carteiras de uma conta nunca aparecem para outra. */
export const walletsKeys = {
  all: ['wallets'] as const,
  forUser: (userId: string) => [...walletsKeys.all, userId] as const,
}

export function walletsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: walletsKeys.forUser(userId),
    queryFn: ({ signal }) => fetchWallets(signal),
  })
}
