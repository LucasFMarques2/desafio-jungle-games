import { createRootRouteWithContext } from '@tanstack/react-router'
import { RootLayout } from '@/app/root-layout'
import type { RouterContext } from '@/app/router-context'
import { authSearchSchema } from '@/features/auth/model/auth-search'

export const Route = createRootRouteWithContext<RouterContext>()({
  // ?conta=entrar|cadastro abre o login/cadastro por cima de qualquer página
  validateSearch: authSearchSchema,
  component: RootLayout,
})
