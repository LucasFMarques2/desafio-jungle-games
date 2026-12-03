import { queryOptions } from '@tanstack/react-query'
import { fetchOrder } from './orders-service'

/** Pedido pendente é consultado de novo a cada 1 s até confirmar ou ser recusado. */
export const ORDER_POLL_MS = 1_000

export const ordersKeys = {
  all: ['orders'] as const,
  detail: (userId: string, orderId: string) => [...ordersKeys.all, userId, orderId] as const,
}

export function orderQueryOptions(userId: string, orderId: string) {
  return queryOptions({
    queryKey: ordersKeys.detail(userId, orderId),
    queryFn: ({ signal }) => fetchOrder(orderId, signal),
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? ORDER_POLL_MS : false),
  })
}
