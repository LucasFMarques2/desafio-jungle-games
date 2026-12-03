import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/features/auth/lib/require-auth'
import { CheckoutPage } from '@/features/checkout/pages/checkout-page'

export const Route = createFileRoute('/pagamento')({
  beforeLoad: requireAuth,
  component: CheckoutPage,
})
