import { queryOptions } from '@tanstack/react-query'
import { fetchFavorites } from './favorites-service'

/** Chave inclui o usuário: dados de uma conta nunca aparecem para outra. */
export const favoritesKeys = {
  all: ['favorites'] as const,
  forUser: (userId: string) => [...favoritesKeys.all, userId] as const,
}

export function favoritesQueryOptions(userId: string) {
  return queryOptions({
    queryKey: favoritesKeys.forUser(userId),
    queryFn: ({ signal }) => fetchFavorites(signal),
  })
}
