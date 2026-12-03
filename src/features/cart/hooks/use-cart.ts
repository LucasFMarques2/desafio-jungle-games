import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Cart } from '@/shared/api/contracts/cart'
import { isApiError } from '@/shared/api/errors'
import { cartKeys, cartQueryOptions } from '../api/cart-queries'
import {
  acknowledgeCart,
  addCartItem,
  applyCoupon,
  removeCartItem,
  removeCoupon,
  updateCartItem,
} from '../api/cart-service'

export function useCart() {
  return useQuery(cartQueryOptions())
}

export function useCartCount() {
  return useQuery({ ...cartQueryOptions(), select: (cart) => cart.itemCount }).data ?? 0
}

export function useQuantityInCart(nftId: string, editionId: string | undefined) {
  return (
    useQuery({
      ...cartQueryOptions(),
      select: (cart) =>
        cart.items.find((item) => item.nftId === nftId && item.editionId === editionId)?.quantity ??
        0,
    }).data ?? 0
  )
}

function useCartMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<Cart>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (cart) => queryClient.setQueryData(cartKeys.all, cart),
    onError: (error) => {
      if (
        isApiError(error) &&
        (error.kind === 'availability_conflict' || error.kind === 'not_found')
      ) {
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
      }
    },
  })
}

export function useAddToCart() {
  return useCartMutation(addCartItem)
}

export function useUpdateCartItem() {
  return useCartMutation(({ itemId, quantity }: { itemId: string; quantity: number }) =>
    updateCartItem(itemId, { quantity }),
  )
}

export function useRemoveCartItem() {
  return useCartMutation(removeCartItem)
}

export function useApplyCoupon() {
  return useCartMutation((code: string) => applyCoupon({ code }))
}

export function useRemoveCoupon() {
  return useCartMutation(() => removeCoupon())
}

export function useAcknowledgeCart() {
  return useCartMutation(() => acknowledgeCart())
}
