import { useRouter } from '@tanstack/react-router'
import { useCallback } from 'react'
import { useSessionSync } from '@/features/auth/hooks/use-session-sync'
import { withAuthParams } from '@/features/auth/lib/auth-href'

/**
 * Liga os eventos de sessão ao app. Quando a sessão expira no meio da navegação
 * (ou do checkout), abre o login na mesma página com aviso e volta para ela depois de entrar.
 */
export function SessionSync() {
  const router = useRouter()

  const handleExpired = useCallback(() => {
    const location = router.state.location
    void router.navigate({
      href: withAuthParams(location, {
        conta: 'entrar',
        motivo: 'sessao-expirada',
        voltar: withAuthParams(location, {}),
      }),
      replace: true,
      resetScroll: false,
    })
  }, [router])

  useSessionSync(handleExpired)
  return null
}
