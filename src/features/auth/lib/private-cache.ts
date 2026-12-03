import type { QueryClient } from '@tanstack/react-query'

const PRIVATE_ROOTS = new Set(['favorites', 'profile', 'wallets', 'orders', 'checkout'])

const OWNER_SCOPED_ROOTS = new Set(['cart'])

export function clearPrivateCache(queryClient: QueryClient) {
  queryClient.removeQueries({
    predicate: (query) => PRIVATE_ROOTS.has(String(query.queryKey[0])),
  })
  void queryClient.invalidateQueries({
    predicate: (query) => OWNER_SCOPED_ROOTS.has(String(query.queryKey[0])),
  })
}
