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

/** Carrinho atual (header, detalhe e a tela do carrinho). */
export function useCart() {
  return useQuery(cartQueryOptions())
}

/** Total de unidades para o contador do header. */
export function useCartCount() {
  return useQuery({ ...cartQueryOptions(), select: (cart) => cart.itemCount }).data ?? 0
}

/** Quantas unidades de uma edição já estão no carrinho (para limitar a quantidade no detalhe). */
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

/**
 * Toda alteração devolve o carrinho inteiro já recotado pelo servidor: a resposta vai direto
 * para o cache (sem segunda requisição). Conflito de estoque (409) busca o carrinho de novo,
 * porque o estoque real mudou. Mutations nunca repetem sozinhas.
 */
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

/** "Ok, entendi" depois de uma mudança de preço: os preços atuais viram a referência. */
export function useAcknowledgeCart() {
  return useCartMutation(() => acknowledgeCart())
}
