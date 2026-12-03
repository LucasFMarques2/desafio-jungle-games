import { queryOptions } from '@tanstack/react-query'
import type { Cart } from '@/shared/api/contracts/cart'
import { createQuote } from './checkout-service'

export function cartSignature(cart: Cart) {
  return [
    cart.items.map((item) => `${item.id}:${item.quantity}:${item.unitPriceEth}`).join(','),
    cart.coupon?.applicable ? cart.coupon.code : '',
    cart.totalEth,
  ].join('|')
}

export const checkoutKeys = {
  all: ['checkout'] as const,
  quote: (userId: string, signature: string) =>
    [...checkoutKeys.all, 'quote', userId, signature] as const,
}

export function quoteQueryOptions(userId: string, signature: string) {
  return queryOptions({
    queryKey: checkoutKeys.quote(userId, signature),
    queryFn: createQuote,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  })
}
