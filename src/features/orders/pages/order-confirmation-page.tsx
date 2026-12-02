import { getRouteApi } from '@tanstack/react-router'
import { PagePlaceholder } from '@/shared/components/page-placeholder'

const route = getRouteApi('/pedido/$orderId')

export function OrderConfirmationPage() {
  const { orderId } = route.useParams()
  return <PagePlaceholder title={`Pedido ${orderId}`} stage="etapa 6" />
}
