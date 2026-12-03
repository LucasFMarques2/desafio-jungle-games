import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { subscribeSessionEvents } from '@/shared/lib/session/session-store'
import { sessionKeys } from '../api/auth-queries'
import { clearPrivateCache } from '../lib/private-cache'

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
