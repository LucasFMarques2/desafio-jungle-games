import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/features/auth/lib/require-auth'
import { OrderConfirmationPage } from '@/features/orders/pages/order-confirmation-page'

export const Route = createFileRoute('/pedido/$orderId')({
  // Rota privada: sem sessão, abre o login e volta para cá depois de entrar
  beforeLoad: requireAuth,
  component: OrderConfirmationPage,
})
