import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/features/auth/lib/require-auth'
import { OrderConfirmationPage } from '@/features/orders/pages/order-confirmation-page'

export const Route = createFileRoute('/pedido/$orderId')({
  beforeLoad: requireAuth,
  component: OrderConfirmationPage,
})
