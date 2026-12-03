import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Session } from '@/shared/api/contracts/auth'
import { setSessionToken } from '@/shared/lib/session/session-store'
import { sessionKeys, sessionQueryOptions } from '../api/auth-queries'
import { login, logout, register } from '../api/auth-service'
import { clearPrivateCache } from '../lib/private-cache'

export function useSession() {
  const query = useQuery(sessionQueryOptions())
  const user = query.data?.user ?? null
  return { user, isAuthenticated: user !== null, isPending: query.isPending }
}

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
