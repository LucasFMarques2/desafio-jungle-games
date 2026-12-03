import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { subscribeSessionEvents } from '@/shared/lib/session/session-store'
import { sessionKeys } from '../api/auth-queries'
import { clearPrivateCache } from '../lib/private-cache'

/**
 * Mantém o cache em dia com a sessão:
 * - expirou (401 em qualquer chamada): vira visitante e apaga os dados privados;
 * - outra aba entrou/saiu: busca a sessão de novo e apaga os dados do usuário anterior.
 * Recebe `onExpired` para a camada de rotas levar ao login preservando o contexto (etapa 3.2).
 */
export function useSessionSync(onExpired?: () => void) {
  const queryClient = useQueryClient()

  useEffect(
    () =>
      subscribeSessionEvents((event) => {
        clearPrivateCache(queryClient)
        if (event.type === 'expired') {
          queryClient.setQueryData(sessionKeys.all, null)
          onExpired?.()
        } else {
          void queryClient.invalidateQueries({ queryKey: sessionKeys.all })
        }
      }),
    [queryClient, onExpired],
  )
}
