import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Session } from '@/shared/api/contracts/auth'
import { setSessionToken } from '@/shared/lib/session/session-store'
import { sessionKeys, sessionQueryOptions } from '../api/auth-queries'
import { login, logout, register } from '../api/auth-service'
import { clearPrivateCache } from '../lib/private-cache'

/** Sessão atual. `user` null = visitante; `isPending` só no primeiro carregamento. */
export function useSession() {
  const query = useQuery(sessionQueryOptions())
  const user = query.data?.user ?? null
  return { user, isAuthenticated: user !== null, isPending: query.isPending }
}

/** Depois de entrar ou cadastrar: guarda o token e troca os dados privados de dono. */
function useStartSession() {
  const queryClient = useQueryClient()
  return (session: Session) => {
    setSessionToken(session.token)
    clearPrivateCache(queryClient)
    queryClient.setQueryData(sessionKeys.all, session)
  }
}

export function useLogin() {
  const startSession = useStartSession()
  return useMutation({ mutationFn: login, onSuccess: startSession })
}

export function useRegister() {
  const startSession = useStartSession()
  return useMutation({ mutationFn: register, onSuccess: startSession })
}

/** Sair limpa o estado local mesmo se a API falhar (o usuário pediu para sair). */
export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      setSessionToken(null)
      queryClient.setQueryData(sessionKeys.all, null)
      clearPrivateCache(queryClient)
    },
  })
}
