import { redirect, type ParsedLocation } from '@tanstack/react-router'
import type { RouterContext } from '@/app/router-context'
import { catalogSearchDefaults } from '@/features/catalog/model/catalog-search'
import { sessionQueryOptions } from '../api/auth-queries'

/**
 * beforeLoad das rotas privadas (perfil, carteiras, pagamento, pedido).
 * Sem sessão: vai para a Início com o login aberto e volta para a rota pedida depois de entrar.
 */
export async function requireAuth({
  context,
  location,
}: {
  context: RouterContext
  location: ParsedLocation
}) {
  const session = await context.queryClient.ensureQueryData(sessionQueryOptions())
  if (session) return
  throw redirect({
    to: '/',
    search: {
      ...catalogSearchDefaults,
      conta: 'entrar',
      motivo: 'login-necessario',
      voltar: location.href,
    },
  })
}
