import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/features/auth/lib/require-auth'
import { CheckoutPage } from '@/features/checkout/pages/checkout-page'

export const Route = createFileRoute('/pagamento')({
  // Rota privada: sem sessão, abre o login e volta para cá depois de entrar
  beforeLoad: requireAuth,
  component: CheckoutPage,
})
