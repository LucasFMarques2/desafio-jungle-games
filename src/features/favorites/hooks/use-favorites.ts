import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/features/auth/hooks/use-auth'
import type { Favorites } from '@/shared/api/contracts/auth'
import { isApiError } from '@/shared/api/errors'
import { showToast } from '@/shared/lib/toast'
import { favoritesKeys, favoritesQueryOptions } from '../api/favorites-queries'
import { addFavorite, removeFavorite } from '../api/favorites-service'

/** Ids favoritados do usuário logado (vazio para visitante, sem chamar a API). */
export function useFavoriteIds() {
  const { user } = useSession()
  const query = useQuery({
    ...favoritesQueryOptions(user?.id ?? 'anonimo'),
    enabled: user !== null,
    select: (data) => new Set(data.nftIds),
  })
  return query.data ?? new Set<string>()
}

/**
 * Favoritar/desfavoritar com atualização otimista: o coração muda na hora.
 * Se a API falhar, volta ao estado anterior e o erro fica disponível para a interface avisar.
 */
export function useToggleFavorite() {
  const queryClient = useQueryClient()
  const { user } = useSession()

  return useMutation({
    mutationFn: ({ nftId, favorite }: { nftId: string; favorite: boolean }) =>
      favorite ? addFavorite(nftId) : removeFavorite(nftId),
    onMutate: async ({ nftId, favorite }) => {
      if (!user) return { previous: undefined }
      const key = favoritesKeys.forUser(user.id)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Favorites>(key)
      const ids = (previous?.nftIds ?? []).filter((id) => id !== nftId)
      queryClient.setQueryData<Favorites>(key, { nftIds: favorite ? [nftId, ...ids] : ids })
      return { previous }
    },
    onError: (error, _variables, context) => {
      if (user && context?.previous) {
        queryClient.setQueryData(favoritesKeys.forUser(user.id), context.previous)
      }
      // Sessão expirada já abre o login com aviso; os outros erros avisam aqui
      if (!(isApiError(error) && error.kind === 'session_invalid')) {
        showToast('Não foi possível atualizar seus favoritos. Tente de novo.', 'error')
      }
    },
    onSuccess: (favorites) => {
      if (user) queryClient.setQueryData(favoritesKeys.forUser(user.id), favorites)
    },
  })
}
