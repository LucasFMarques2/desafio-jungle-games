import { queryOptions } from '@tanstack/react-query'
import type { Session } from '@/shared/api/contracts/auth'
import { isApiError } from '@/shared/api/errors'
import { getSessionToken } from '@/shared/lib/session/session-store'
import { fetchSession } from './auth-service'

export const sessionKeys = {
  all: ['session'] as const,
}

/**
 * Sessão atual (null = visitante). Recuperada no refresh a partir do token salvo.
 * Sem token, nem chama a API. Token recusado vira visitante (o interceptor já limpou).
 */
export function sessionQueryOptions() {
  return queryOptions({
    queryKey: sessionKeys.all,
    queryFn: async ({ signal }): Promise<Session | null> => {
      if (!getSessionToken()) return null
      try {
        return await fetchSession(signal)
      } catch (error) {
        if (isApiError(error) && error.kind === 'session_invalid') return null
        throw error
      }
    },
    staleTime: 5 * 60 * 1000,
  })
}
