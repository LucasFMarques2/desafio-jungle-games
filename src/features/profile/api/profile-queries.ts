import { queryOptions } from '@tanstack/react-query'
import { fetchProfile } from './profile-service'

/** Chave inclui o usuário: o perfil de uma conta nunca aparece para outra. */
export const profileKeys = {
  all: ['profile'] as const,
  forUser: (userId: string) => [...profileKeys.all, userId] as const,
}

export function profileQueryOptions(userId: string) {
  return queryOptions({
    queryKey: profileKeys.forUser(userId),
    queryFn: ({ signal }) => fetchProfile(signal),
  })
}
