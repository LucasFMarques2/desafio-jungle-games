import { useRouter, useRouterState } from '@tanstack/react-router'
import { useCallback } from 'react'
import { withAuthParams } from '../lib/auth-href'
import type { AuthDialogMode, AuthReason } from '../model/auth-search'

export function useAuthDialog() {
  const router = useRouter()
  const location = useRouterState({ select: (state) => state.location })

  const hrefFor = useCallback(
    (mode: AuthDialogMode, options: { voltar?: string; motivo?: AuthReason } = {}) =>
      withAuthParams(location, { conta: mode, ...options }),
    [location],
  )

  const open = useCallback(
    (
      mode: AuthDialogMode,
      options: { voltar?: string; motivo?: AuthReason; replace?: boolean } = {},
    ) =>
      router.navigate({
        href: hrefFor(mode, options),
        replace: options.replace,
        resetScroll: false,
      }),
    [router, hrefFor],
  )

  const close = useCallback(
    () =>
      router.navigate({ href: withAuthParams(location, {}), replace: true, resetScroll: false }),
    [router, location],
  )

  return { hrefFor, open, close }
}
