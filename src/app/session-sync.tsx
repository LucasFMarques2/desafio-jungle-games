import { useSessionSync } from '@/features/auth/hooks/use-session-sync'

/** Liga os eventos de sessão (expiração, outra aba) ao cache. Não renderiza nada. */
export function SessionSync() {
  useSessionSync()
  return null
}
