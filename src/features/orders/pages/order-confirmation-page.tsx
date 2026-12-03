import { getRouteApi } from '@tanstack/react-router'
import { isApiError } from '@/shared/api/errors'
import { QueryErrorState } from '@/shared/components/query-error-state'
import { OrderReceipt } from '../components/order-receipt'
import {
  OrderNotFound,
  OrderPending,
  OrderRefused,
  OrderSkeleton,
} from '../components/order-status-views'
import { useOrder } from '../hooks/use-order'

const route = getRouteApi('/pedido/$orderId')

/**
 * Pedido: pendente (consulta até terminar), recusado ou confirmado com o recibo.
 * A confirmação só aparece para pedido confirmado; o estado vem sempre da API (refresh seguro).
 */
export function OrderConfirmationPage() {
  const { orderId } = route.useParams()
  const order = useOrder(orderId)

  let content
  if (order.isPending) content = <OrderSkeleton />
  else if (order.isError && isApiError(order.error) && order.error.kind === 'not_found')
    content = <OrderNotFound />
  else if (!order.data)
    content = (
      <QueryErrorState
        title="Não foi possível carregar o pedido"
        error={order.error}
        onRetry={() => void order.refetch()}
        isRetrying={order.isFetching}
        className="mx-auto max-w-[500px]"
      />
    )
  else if (order.data.status === 'confirmed' && order.data.transaction)
    content = <OrderReceipt order={{ ...order.data, transaction: order.data.transaction }} />
  else if (order.data.status === 'refused') content = <OrderRefused order={order.data} />
  else content = <OrderPending order={order.data} />

  return <div className="flex w-full flex-col px-4 py-8 md:px-6 md:py-16">{content}</div>
}
