import { queryOptions } from '@tanstack/react-query'
import { fetchCart } from './cart-service'

export const cartKeys = {
  all: ['cart'] as const,
}

export function cartQueryOptions() {
  return queryOptions({
    queryKey: cartKeys.all,
    queryFn: ({ signal }) => fetchCart(signal),
  })
}
